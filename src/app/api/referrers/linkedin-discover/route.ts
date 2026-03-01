import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import {
  searchLinkedInProfiles,
  isLinkedInSearchConfigured,
} from "@/lib/linkedin-search";
import { rankReferralCandidates } from "@/lib/ai/rank-referrals";

export async function POST(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  try {
    const { jobId } = await req.json();

    if (!jobId) {
      return NextResponse.json({ error: "jobId required" }, { status: 400 });
    }

    // Check if search is configured
    if (!isLinkedInSearchConfigured()) {
      return NextResponse.json(
        {
          error: "LinkedIn search is not configured. Add SERPER_API_KEY to your environment variables. Get a free key at https://serper.dev",
          configured: false,
        },
        { status: 400 }
      );
    }

    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job || job.userId !== authResult.userId) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    const teamKeywords = JSON.parse(job.teamKeywords || "[]") as string[];
    const mustHaves = JSON.parse(job.mustHaves || "[]") as string[];

    // Step 1: Search Google for LinkedIn profiles
    const profiles = await searchLinkedInProfiles(
      job.companyName,
      job.role,
      teamKeywords,
      job.location
    );

    if (profiles.length === 0) {
      return NextResponse.json({
        candidates: [],
        totalFound: 0,
        message: "No LinkedIn profiles found. Try adjusting the job details.",
      });
    }

    // Step 2: Use AI to rank and pick top 8
    const ranked = await rankReferralCandidates(profiles, {
      company: job.companyName,
      role: job.role,
      location: job.location,
      teamKeywords,
      mustHaves,
    });

    return NextResponse.json({
      candidates: ranked,
      totalFound: profiles.length,
      configured: true,
    });
  } catch (error) {
    console.error("LinkedIn discover error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to discover referrals";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
