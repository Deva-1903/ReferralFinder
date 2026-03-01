/**
 * LinkedIn Profile Search via Google (Serper.dev API)
 *
 * Searches Google for LinkedIn profiles matching the target company/role.
 * Requires SERPER_API_KEY environment variable.
 *
 * Free tier: 2,500 queries at https://serper.dev
 */

export interface LinkedInSearchResult {
  name: string;
  title: string;
  linkedinUrl: string;
  snippet: string;
}

interface SerperOrganicResult {
  title: string;
  link: string;
  snippet: string;
  position: number;
}

interface SerperResponse {
  organic: SerperOrganicResult[];
}

/**
 * Search Google for LinkedIn profiles via Serper API.
 */
async function googleSearch(query: string): Promise<SerperOrganicResult[]> {
  const apiKey = process.env.SERPER_API_KEY;
  if (!apiKey) {
    throw new Error("SERPER_API_KEY is not configured");
  }

  const res = await fetch("https://google.serper.dev/search", {
    method: "POST",
    headers: {
      "X-API-KEY": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      q: query,
      num: 15,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Serper API error: ${res.status} ${text}`);
  }

  const data: SerperResponse = await res.json();
  return data.organic || [];
}

/**
 * Parse a Google search result into a LinkedIn profile.
 * Extracts name and title from the search result title and snippet.
 */
function parseLinkedInResult(
  result: SerperOrganicResult
): LinkedInSearchResult | null {
  const url = result.link;

  // Only keep linkedin.com/in/ profile URLs
  if (!url.match(/linkedin\.com\/in\//i)) return null;

  // Clean the URL
  const cleanUrl = url.split("?")[0].replace(/\/+$/, "");

  // Parse the title - LinkedIn titles are usually "Name - Title - Company | LinkedIn"
  const titleParts = result.title
    .replace(/\s*\|\s*LinkedIn\s*$/i, "")
    .replace(/\s*-\s*LinkedIn\s*$/i, "")
    .split(/\s*[-–—]\s*/);

  const name = titleParts[0]?.trim() || "";
  const title = titleParts.slice(1).join(" - ").trim() || "";

  if (!name) return null;

  return {
    name,
    title,
    linkedinUrl: cleanUrl,
    snippet: result.snippet || "",
  };
}

/**
 * Search for LinkedIn profiles at a company for a specific role.
 * Makes multiple targeted searches and deduplicates results.
 */
export async function searchLinkedInProfiles(
  company: string,
  role: string,
  teamKeywords: string[] = [],
  location: string = ""
): Promise<LinkedInSearchResult[]> {
  const queries: string[] = [];

  // Query 1: Recruiters at the company
  queries.push(`site:linkedin.com/in "${company}" recruiter`);

  // Query 2: Engineering / hiring managers at the company
  queries.push(`site:linkedin.com/in "${company}" engineering manager`);

  // Query 3: People with the same role at the company
  queries.push(`site:linkedin.com/in "${company}" "${role}"`);

  // Query 4: Team-specific search
  if (teamKeywords.length > 0) {
    const teamKw = teamKeywords.slice(0, 3).join(" ");
    queries.push(`site:linkedin.com/in "${company}" ${teamKw}`);
  }

  // Query 5: Company + role + location
  if (location) {
    queries.push(
      `site:linkedin.com/in "${company}" "${role}" "${location}"`
    );
  }

  // Execute searches in parallel (max 3 at a time to be nice to the API)
  const allResults: LinkedInSearchResult[] = [];
  const seenUrls = new Set<string>();

  // Execute in batches of 3
  for (let i = 0; i < queries.length; i += 3) {
    const batch = queries.slice(i, i + 3);
    const batchResults = await Promise.all(
      batch.map(async (q) => {
        try {
          return await googleSearch(q);
        } catch (err) {
          console.error(`Search failed for query: ${q}`, err);
          return [];
        }
      })
    );

    for (const results of batchResults) {
      for (const result of results) {
        const parsed = parseLinkedInResult(result);
        if (parsed && !seenUrls.has(parsed.linkedinUrl)) {
          seenUrls.add(parsed.linkedinUrl);
          allResults.push(parsed);
        }
      }
    }
  }

  return allResults;
}

/**
 * Check if the Serper API key is configured.
 */
export function isLinkedInSearchConfigured(): boolean {
  return !!process.env.SERPER_API_KEY;
}
