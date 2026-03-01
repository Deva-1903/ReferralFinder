import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { parseBulkPaste } from "@/lib/csv-import";
import { classifyReferrer } from "@/lib/ranking";
import { z } from "zod";

const schema = z.object({
  jobId: z.string(),
  input: z.string().default(""),
  referrers: z
    .array(
      z.object({
        profileUrl: z.string(),
        firstName: z.string().optional(),
        lastName: z.string().optional(),
        roleTitle: z.string().optional(),
        company: z.string().optional(),
        contactId: z.string().optional(),
      })
    )
    .optional(),
});

export async function POST(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  try {
    const body = await req.json();
    const data = schema.parse(body);

    const job = await prisma.job.findUnique({ where: { id: data.jobId } });
    if (!job || job.userId !== authResult.userId) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    const teamKeywords = JSON.parse(job.teamKeywords || "[]");
    let entries;

    if (data.referrers && data.referrers.length > 0) {
      entries = data.referrers;
    } else {
      const parsed = parseBulkPaste(data.input);
      entries = parsed.map((p) => ({
        profileUrl: p.url,
        firstName: p.name.split(" ")[0] || "",
        lastName: p.name.split(" ").slice(1).join(" ") || "",
        roleTitle: p.role,
        company: "",
      }));
    }

    const created = [];
    for (const entry of entries) {
      // Skip duplicates
      const existing = await prisma.referrer.findFirst({
        where: { jobId: data.jobId, profileUrl: entry.profileUrl },
      });
      if (existing) continue;

      const ranking = classifyReferrer(
        {
          roleTitle: entry.roleTitle || "",
          company: entry.company || job.companyName,
          profileUrl: entry.profileUrl,
        },
        job.companyName,
        job.role,
        teamKeywords,
        job.location
      );

      const referrer = await prisma.referrer.create({
        data: {
          jobId: data.jobId,
          contactId: ("contactId" in entry ? entry.contactId : null) || null,
          profileUrl: entry.profileUrl,
          firstName: entry.firstName || "",
          lastName: entry.lastName || "",
          roleTitle: entry.roleTitle || "",
          company: entry.company || "",
          category: ranking.category,
          rankScore: ranking.rankScore,
          badges: JSON.stringify(ranking.badges),
        },
      });
      created.push(referrer);
    }

    return NextResponse.json({
      created: created.length,
      referrers: created,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error("Bulk referrer error:", error);
    return NextResponse.json(
      { error: "Failed to add referrers" },
      { status: 500 }
    );
  }
}
