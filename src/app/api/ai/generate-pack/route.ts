import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import {
  generateResumePack,
  validateTailoredBullets,
  generateAnswerDrafts,
} from "@/lib/ai/generate-pack";
import { z } from "zod";

const schema = z.object({
  jobId: z.string(),
  resumeBaseId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  try {
    const body = await req.json();
    const { jobId, resumeBaseId } = schema.parse(body);

    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job || job.userId !== authResult.userId) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    const profile = await prisma.studentProfile.findUnique({
      where: { userId: authResult.userId },
    });

    // Get resume base
    let resumeBase = null;
    if (resumeBaseId) {
      resumeBase = await prisma.resumeBase.findUnique({
        where: { id: resumeBaseId },
      });
    } else {
      resumeBase = await prisma.resumeBase.findFirst({
        where: { userId: authResult.userId },
        orderBy: { updatedAt: "desc" },
      });
    }

    const baseBullets = resumeBase
      ? JSON.parse(resumeBase.bullets || "[]")
      : [];

    // 1. Generate resume pack
    const resumePack = await generateResumePack({
      baseBullets,
      highlights: profile?.highlights || "",
      jdKeywords: JSON.parse(job.keywords || "[]"),
      jdMustHaves: JSON.parse(job.mustHaves || "[]"),
      jdNiceToHaves: JSON.parse(job.niceToHaves || "[]"),
      jdRole: job.role,
      jdCompany: job.companyName,
    });

    // Validate no fabrication
    const warnings = validateTailoredBullets(baseBullets, resumePack.tailoredBullets);

    // 2. Save resume version
    if (resumeBase) {
      await prisma.resumeVersion.upsert({
        where: {
          id: `${resumeBase.id}-${jobId}`,
        },
        create: {
          id: `${resumeBase.id}-${jobId}`,
          resumeBaseId: resumeBase.id,
          jobId,
          tailoredBullets: JSON.stringify(resumePack.tailoredBullets),
          keywords: JSON.stringify(resumePack.keywords),
          missingKeywords: JSON.stringify(resumePack.missingKeywords),
          matchScore: resumePack.matchScore,
        },
        update: {
          tailoredBullets: JSON.stringify(resumePack.tailoredBullets),
          keywords: JSON.stringify(resumePack.keywords),
          missingKeywords: JSON.stringify(resumePack.missingKeywords),
          matchScore: resumePack.matchScore,
        },
      });
    }

    // 3. Generate answer drafts
    const answers = await generateAnswerDrafts({
      userHighlights: profile?.highlights || "",
      school: profile?.school || "",
      sponsorshipRequired: profile?.sponsorshipRequired || "Yes",
      company: job.companyName,
      role: job.role,
      keywords: JSON.parse(job.keywords || "[]"),
    });

    // 4. Update job pack
    await prisma.jobPack.upsert({
      where: { jobId },
      create: {
        jobId,
        resumeReady: baseBullets.length > 0,
        answersReady: true,
        atsKeywords: JSON.stringify(resumePack.keywords),
        atsMissing: JSON.stringify(resumePack.missingKeywords),
        atsNiceToHave: JSON.stringify(resumePack.niceToHaveKeywords),
        atsRiskFlags: JSON.stringify(resumePack.riskFlags),
        atsMatchScore: resumePack.matchScore,
        generatedAt: new Date(),
      },
      update: {
        resumeReady: baseBullets.length > 0,
        answersReady: true,
        atsKeywords: JSON.stringify(resumePack.keywords),
        atsMissing: JSON.stringify(resumePack.missingKeywords),
        atsNiceToHave: JSON.stringify(resumePack.niceToHaveKeywords),
        atsRiskFlags: JSON.stringify(resumePack.riskFlags),
        atsMatchScore: resumePack.matchScore,
        generatedAt: new Date(),
      },
    });

    return NextResponse.json({
      resumePack,
      answers,
      warnings,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error("Pack generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate pack" },
      { status: 500 }
    );
  }
}
