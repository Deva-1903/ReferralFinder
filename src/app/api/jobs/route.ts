import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { normalizeCompanyName } from "@/lib/normalize";
import { inngest } from "@/lib/inngest/client";
import { z } from "zod";

const createSchema = z.object({
  url: z.string().min(1),
  rawText: z.string().min(1),
  companyName: z.string().optional(),
  role: z.string().optional(),
  seniority: z.string().optional(),
  location: z.string().optional(),
  keywords: z.array(z.string()).optional(),
  mustHaves: z.array(z.string()).optional(),
  niceToHaves: z.array(z.string()).optional(),
  teamKeywords: z.array(z.string()).optional(),
  source: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const { searchParams } = new URL(req.url);
  const sort = searchParams.get("sort") || "overallScore";
  const order = searchParams.get("order") || "desc";

  const jobs = await prisma.job.findMany({
    where: { userId: authResult.userId },
    include: {
      application: true,
      _count: { select: { referrers: true } },
    },
    orderBy: { [sort]: order === "asc" ? "asc" : "desc" },
  });

  return NextResponse.json(jobs);
}

export async function POST(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  try {
    const body = await req.json();
    const data = createSchema.parse(body);

    // Find or create company
    let companyId: string | null = null;
    if (data.companyName) {
      const normalized = normalizeCompanyName(data.companyName);
      const existing = await prisma.company.findUnique({
        where: { normalizedName: normalized },
      });
      if (existing) {
        companyId = existing.id;
      } else {
        const company = await prisma.company.create({
          data: {
            name: data.companyName,
            normalizedName: normalized,
          },
        });
        companyId = company.id;
      }
    }

    const job = await prisma.job.create({
      data: {
        userId: authResult.userId,
        companyId,
        source: data.source || "manual",
        url: data.url,
        rawText: data.rawText,
        companyName: data.companyName || "",
        role: data.role || "",
        seniority: data.seniority || "",
        location: data.location || "",
        keywords: JSON.stringify(data.keywords || []),
        mustHaves: JSON.stringify(data.mustHaves || []),
        niceToHaves: JSON.stringify(data.niceToHaves || []),
        teamKeywords: JSON.stringify(data.teamKeywords || []),
      },
    });

    // Trigger async pack generation
    try {
      await inngest.send({
        name: "job/created",
        data: { jobId: job.id, userId: authResult.userId },
      });
    } catch {
      // Inngest may not be running in dev; generate synchronously
      // This is handled by the pack API endpoint instead
    }

    return NextResponse.json(job, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error("Job creation error:", error);
    return NextResponse.json(
      { error: "Failed to create job" },
      { status: 500 }
    );
  }
}
