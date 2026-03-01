import { parse } from "csv-parse/sync";
import { normalizeCompanyName } from "./normalize";

/**
 * LinkedIn Connections CSV format:
 * First Name, Last Name, URL, Email Address, Company, Position, Connected On
 */
export interface LinkedInContact {
  firstName: string;
  lastName: string;
  fullName: string;
  linkedinUrl: string;
  email: string;
  company: string;
  normalizedCompany: string;
  title: string;
  source: "linkedin_csv";
}

export function parseLinkedInCSV(csvContent: string): LinkedInContact[] {
  const records = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
  });

  return (records as Record<string, string>[])
    .map((row: Record<string, string>) => {
      const firstName = row["First Name"] || row["first name"] || row["firstName"] || "";
      const lastName = row["Last Name"] || row["last name"] || row["lastName"] || "";
      const url = row["URL"] || row["url"] || row["Profile URL"] || row["linkedin_url"] || "";
      const email = row["Email Address"] || row["email"] || row["Email"] || "";
      const company = row["Company"] || row["company"] || "";
      const title = row["Position"] || row["Title"] || row["position"] || row["title"] || "";

      return {
        firstName,
        lastName,
        fullName: `${firstName} ${lastName}`.trim(),
        linkedinUrl: url,
        email: email || "",
        company,
        normalizedCompany: normalizeCompanyName(company),
        title,
        source: "linkedin_csv" as const,
      };
    })
    .filter((c: LinkedInContact) => c.fullName.length > 0);
}

/**
 * Generic employee list CSV format:
 * Name, Title/Role, Company, Email (optional), LinkedIn URL (optional)
 */
export interface GenericContact {
  firstName: string;
  lastName: string;
  fullName: string;
  title: string;
  company: string;
  normalizedCompany: string;
  email: string;
  linkedinUrl: string;
  source: "company_csv";
}

export function parseGenericCSV(csvContent: string): GenericContact[] {
  const records = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
  });

  return (records as Record<string, string>[])
    .map((row: Record<string, string>) => {
      const name = row["Name"] || row["name"] || row["Full Name"] || row["full_name"] || "";
      const title = row["Title"] || row["Role"] || row["Position"] || row["title"] || row["role"] || "";
      const company = row["Company"] || row["company"] || row["Organization"] || "";
      const email = row["Email"] || row["email"] || "";
      const url = row["LinkedIn"] || row["LinkedIn URL"] || row["linkedin_url"] || row["URL"] || row["url"] || "";

      const parts = name.split(/\s+/);
      const firstName = parts[0] || "";
      const lastName = parts.slice(1).join(" ") || "";

      return {
        firstName,
        lastName,
        fullName: name.trim(),
        title,
        company,
        normalizedCompany: normalizeCompanyName(company),
        email,
        linkedinUrl: url,
        source: "company_csv" as const,
      };
    })
    .filter((c: GenericContact) => c.fullName.length > 0);
}

/**
 * Sponsorship data CSV format:
 * Employer, Year, Num Certified, Job Title
 */
export interface SponsorshipRow {
  employer: string;
  normalizedEmployer: string;
  year: number;
  count: number;
  jobTitle: string;
}

export function parseSponsorshipCSV(csvContent: string): SponsorshipRow[] {
  const records = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
  });

  return (records as Record<string, string>[])
    .map((row: Record<string, string>) => {
      const employer =
        row["Employer"] || row["employer"] || row["EMPLOYER"] ||
        row["Company"] || row["company"] || "";
      const year = parseInt(
        row["Year"] || row["year"] || row["YEAR"] || "0",
        10
      );
      const count = parseInt(
        row["Num Certified"] || row["num_certified"] || row["Count"] || row["count"] || "1",
        10
      );
      const jobTitle =
        row["Job Title"] || row["job_title"] || row["JOB_TITLE"] ||
        row["Title"] || row["title"] || "";

      return {
        employer,
        normalizedEmployer: normalizeCompanyName(employer),
        year: isNaN(year) ? 0 : year,
        count: isNaN(count) ? 1 : count,
        jobTitle,
      };
    })
    .filter((r: SponsorshipRow) => r.employer.length > 0 && r.year > 0);
}

/**
 * Parse bulk-pasted URLs/names into referrer candidates.
 * Handles messy input: one entry per line, mixed names + URLs.
 */
export interface ParsedBulkEntry {
  url: string;
  name: string;
  role: string;
}

export function parseBulkPaste(text: string): ParsedBulkEntry[] {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const entries: ParsedBulkEntry[] = [];
  const urlPattern = /https?:\/\/[^\s]+/gi;

  for (const line of lines) {
    const urls = line.match(urlPattern);
    if (urls) {
      for (const url of urls) {
        // Try to extract name from the rest of the line
        const rest = line.replace(url, "").trim().replace(/^[-–—,|:]+|[-–—,|:]+$/g, "").trim();
        entries.push({
          url,
          name: rest || "",
          role: "",
        });
      }
    } else if (line.includes("linkedin.com")) {
      entries.push({ url: `https://${line}`, name: "", role: "" });
    }
  }

  return entries;
}
