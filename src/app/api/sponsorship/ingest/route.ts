import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { parseSponsorshipCSV } from "@/lib/csv-import";
import { normalizeCompanyName } from "@/lib/normalize";
import { z } from "zod";

const schema = z.object({
  csvContent: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  try {
    const body = await req.json();
    const { csvContent } = schema.parse(body);

    const rows = parseSponsorshipCSV(csvContent);

    let processed = 0;
    let companiesCreated = 0;

    // Group by normalized employer
    const grouped = new Map<
      string,
      { employer: string; rows: typeof rows }
    >();

    for (const row of rows) {
      const key = row.normalizedEmployer;
      if (!grouped.has(key)) {
        grouped.set(key, { employer: row.employer, rows: [] });
      }
      grouped.get(key)!.rows.push(row);
    }

    for (const [normalizedName, group] of grouped) {
      // Find or create company
      let company = await prisma.company.findUnique({
        where: { normalizedName },
      });

      if (!company) {
        company = await prisma.company.create({
          data: {
            name: group.employer,
            normalizedName,
          },
        });
        companiesCreated++;
      }

      // Upsert evidence records
      for (const row of group.rows) {
        const jobFamily = normalizeCompanyName(row.jobTitle);
        await prisma.sponsorshipEvidence.upsert({
          where: {
            companyId_year_jobFamily_source: {
              companyId: company.id,
              year: row.year,
              jobFamily,
              source: "lca_data",
            },
          },
          create: {
            companyId: company.id,
            year: row.year,
            count: row.count,
            jobFamily,
            source: "lca_data",
          },
          update: {
            count: { increment: row.count },
          },
        });
        processed++;
      }

      // Update company sponsorship summary
      const allEvidence = await prisma.sponsorshipEvidence.findMany({
        where: { companyId: company.id },
      });
      const total = allEvidence.reduce((sum, e) => sum + e.count, 0);
      const years = allEvidence.map((e) => e.year);

      await prisma.company.update({
        where: { id: company.id },
        data: {
          sponsorshipSummary: JSON.stringify({
            totalPetitions: total,
            yearRange:
              years.length > 0
                ? `${Math.min(...years)}-${Math.max(...years)}`
                : "",
            likelihood: total >= 100 ? "high" : total >= 10 ? "medium" : "low",
          }),
        },
      });
    }

    return NextResponse.json({
      rowsProcessed: processed,
      companiesCreated,
      totalCompanies: grouped.size,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error("Sponsorship ingest error:", error);
    return NextResponse.json(
      { error: "Failed to ingest sponsorship data" },
      { status: 500 }
    );
  }
}
