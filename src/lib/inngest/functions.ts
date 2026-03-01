import { inngest } from "./client";
import { prisma } from "@/lib/prisma";
import { computeSponsorshipScore } from "@/lib/sponsorship";
import { computeJobScore } from "@/lib/job-scoring";
import { normalizeCompanyName, companiesMatch } from "@/lib/normalize";

// ─── GENERATE APPLICATION PACK (on job create) ─────────────────────
export const generatePackJob = inngest.createFunction(
  { id: "generate-application-pack", retries: 2 },
  { event: "job/created" },
  async ({ event }) => {
    const { jobId, userId } = event.data as { jobId: string; userId: string };

    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job) return { status: "job_not_found" };

    // 1. Compute sponsorship score
    let companyHistory = null;
    if (job.companyId) {
      const evidence = await prisma.sponsorshipEvidence.findMany({
        where: { companyId: job.companyId },
      });
      if (evidence.length > 0) {
        const total = evidence.reduce((sum, e) => sum + e.count, 0);
        const years = evidence.map((e) => e.year);
        const recentYear = Math.max(...years);
        const recentCount = evidence
          .filter((e) => e.year === recentYear)
          .reduce((sum, e) => sum + e.count, 0);
        companyHistory = {
          totalPetitions: total,
          recentYearCount: recentCount,
          yearRange: `${Math.min(...years)}-${recentYear}`,
        };
      }
    }

    const sponsorship = computeSponsorshipScore(job.rawText, companyHistory);

    // 2. Compute job score
    const profile = await prisma.studentProfile.findUnique({
      where: { userId },
    });

    const matchedContacts = await prisma.contact.count({
      where: {
        userId,
        normalizedCompany: normalizeCompanyName(job.companyName),
      },
    });

    const jobScoreInput = {
      jdKeywords: JSON.parse(job.keywords || "[]"),
      jdMustHaves: JSON.parse(job.mustHaves || "[]"),
      jdSeniority: job.seniority,
      jdLocation: job.location,
      userSkills: profile ? JSON.parse(profile.skills || "[]") : [],
      userSeniority: profile?.degreeLevel === "PhD" ? "senior" : "junior",
      userPreferredLocations: profile
        ? JSON.parse(profile.preferredLocations || "[]")
        : [],
      userSeekingType: profile?.seekingType || "full_time",
      sponsorshipLikelihood: sponsorship.likelihood,
      sponsorshipConfidence: sponsorship.confidence,
      userNeedsSponsorship: profile?.sponsorshipRequired === "Yes",
      matchedContactsCount: matchedContacts,
      hasRecruiterContact: false,
      hasHiringManagerContact: false,
    };

    const scores = computeJobScore(jobScoreInput);

    // 3. Update job
    await prisma.job.update({
      where: { id: jobId },
      data: {
        sponsorshipLikelihood: sponsorship.likelihood,
        sponsorshipConfidence: sponsorship.confidence,
        sponsorshipReasons: JSON.stringify(sponsorship.reasons),
        sponsorshipEvidence: JSON.stringify(sponsorship.evidence),
        fitScore: scores.fitScore,
        referralScore: scores.referralScore,
        overallScore: scores.overallScore,
        scoreReasons: JSON.stringify(scores.reasons),
      },
    });

    // 4. Create job pack placeholder
    await prisma.jobPack.upsert({
      where: { jobId },
      update: {},
      create: { jobId },
    });

    // 5. Create application record
    await prisma.application.upsert({
      where: { jobId },
      update: {},
      create: { jobId },
    });

    return { status: "completed", scores };
  }
);

// ─── DAILY WATCHLIST CHECK ──────────────────────────────────────────
export const dailyWatchlistCheck = inngest.createFunction(
  { id: "daily-watchlist-check", retries: 1 },
  { cron: "0 8 * * *" }, // daily at 8 AM
  async () => {
    const watchlists = await prisma.companyWatchlist.findMany({
      where: { active: true },
      include: { company: true, user: true },
    });

    const results = [];
    for (const wl of watchlists) {
      const company = wl.company;

      // Check Greenhouse
      if (company.greenhouseId) {
        try {
          const res = await fetch(
            `https://boards-api.greenhouse.io/v1/boards/${company.greenhouseId}/jobs`
          );
          if (res.ok) {
            const data = await res.json();
            results.push({
              company: company.name,
              source: "greenhouse",
              jobCount: data.jobs?.length || 0,
            });
          }
        } catch {
          // Greenhouse check failed, skip
        }
      }

      // Check Lever
      if (company.leverId) {
        try {
          const res = await fetch(
            `https://api.lever.co/v0/postings/${company.leverId}`
          );
          if (res.ok) {
            const data = await res.json();
            results.push({
              company: company.name,
              source: "lever",
              jobCount: Array.isArray(data) ? data.length : 0,
            });
          }
        } catch {
          // Lever check failed, skip
        }
      }

      await prisma.companyWatchlist.update({
        where: { id: wl.id },
        data: { lastCheckedAt: new Date() },
      });
    }

    return { checked: watchlists.length, results };
  }
);

// ─── DAILY REMINDER UPDATER ─────────────────────────────────────────
export const dailyReminderUpdate = inngest.createFunction(
  { id: "daily-reminder-update", retries: 1 },
  { cron: "0 9 * * *" }, // daily at 9 AM
  async () => {
    // Find referrers with status changes that need reminder updates
    const referrers = await prisma.referrer.findMany({
      where: {
        OR: [
          { status: "requested", reminderAt: null },
          { status: "accepted", reminderAt: null },
        ],
      },
    });

    let updated = 0;
    for (const ref of referrers) {
      const now = new Date();
      let dueAt: Date | null = null;

      if (ref.status === "requested") {
        dueAt = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000); // +3 days
      } else if (ref.status === "accepted") {
        dueAt = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000); // +5 days
      }

      if (dueAt) {
        await prisma.referrer.update({
          where: { id: ref.id },
          data: { reminderAt: dueAt },
        });
        updated++;
      }
    }

    return { updated };
  }
);

// ─── COMPUTE JOB SCORES DAILY ───────────────────────────────────────
export const dailyScoreRefresh = inngest.createFunction(
  { id: "daily-score-refresh", retries: 1 },
  { cron: "0 7 * * *" },
  async () => {
    const jobs = await prisma.job.findMany({
      where: { overallScore: 0 },
      take: 50,
    });

    let refreshed = 0;
    for (const job of jobs) {
      const profile = await prisma.studentProfile.findUnique({
        where: { userId: job.userId },
      });

      const matchedContacts = await prisma.contact.count({
        where: {
          userId: job.userId,
          normalizedCompany: normalizeCompanyName(job.companyName),
        },
      });

      const scores = computeJobScore({
        jdKeywords: JSON.parse(job.keywords || "[]"),
        jdMustHaves: JSON.parse(job.mustHaves || "[]"),
        jdSeniority: job.seniority,
        jdLocation: job.location,
        userSkills: profile ? JSON.parse(profile.skills || "[]") : [],
        userSeniority: "junior",
        userPreferredLocations: profile
          ? JSON.parse(profile.preferredLocations || "[]")
          : [],
        userSeekingType: profile?.seekingType || "full_time",
        sponsorshipLikelihood: job.sponsorshipLikelihood,
        sponsorshipConfidence: job.sponsorshipConfidence,
        userNeedsSponsorship: profile?.sponsorshipRequired === "Yes",
        matchedContactsCount: matchedContacts,
        hasRecruiterContact: false,
        hasHiringManagerContact: false,
      });

      await prisma.job.update({
        where: { id: job.id },
        data: {
          fitScore: scores.fitScore,
          referralScore: scores.referralScore,
          overallScore: scores.overallScore,
          scoreReasons: JSON.stringify(scores.reasons),
        },
      });
      refreshed++;
    }

    return { refreshed };
  }
);

// Export all functions for the Inngest serve handler
export const inngestFunctions = [
  generatePackJob,
  dailyWatchlistCheck,
  dailyReminderUpdate,
  dailyScoreRefresh,
];
