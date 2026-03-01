/**
 * Job Triage / Scoring Engine
 *
 * score = FitScore * 0.45 + SponsorshipScore * 0.35 + ReferralOpportunityScore * 0.20
 */

export interface JobScoreInput {
  // JD extracted keywords/skills
  jdKeywords: string[];
  jdMustHaves: string[];
  jdSeniority: string;
  jdLocation: string;

  // User profile
  userSkills: string[];
  userSeniority: string; // intern, junior, mid, senior, etc.
  userPreferredLocations: string[];
  userSeekingType: string; // internship, full_time, both

  // Sponsorship
  sponsorshipLikelihood: number; // 0-100
  sponsorshipConfidence: string; // LOW, MED, HIGH
  userNeedsSponsorship: boolean;

  // Referral opportunity
  matchedContactsCount: number;
  hasRecruiterContact: boolean;
  hasHiringManagerContact: boolean;
}

export interface JobScoreResult {
  fitScore: number; // 0-100
  sponsorshipScore: number; // 0-100
  referralScore: number; // 0-100
  overallScore: number; // 0-100
  reasons: string[];
}

export function computeJobScore(input: JobScoreInput): JobScoreResult {
  const reasons: string[] = [];

  // ─── FIT SCORE ──────────────────────────────────────
  let fitScore = 0;

  // Keyword overlap (50 pts max)
  const userSkillsLower = input.userSkills.map((s) => s.toLowerCase());
  const allJdKeywords = [...input.jdKeywords, ...input.jdMustHaves];
  const jdLower = allJdKeywords.map((k) => k.toLowerCase());

  if (jdLower.length > 0) {
    const matches = jdLower.filter((k) =>
      userSkillsLower.some((s) => s.includes(k) || k.includes(s))
    );
    const overlapRatio = matches.length / jdLower.length;
    const keywordScore = Math.round(overlapRatio * 50);
    fitScore += keywordScore;
    if (overlapRatio >= 0.5) {
      reasons.push(`Strong skill match (${matches.length}/${jdLower.length} keywords)`);
    } else if (overlapRatio >= 0.25) {
      reasons.push(`Partial skill match (${matches.length}/${jdLower.length} keywords)`);
    } else {
      reasons.push(`Low skill overlap (${matches.length}/${jdLower.length} keywords)`);
    }
  }

  // Seniority match (25 pts)
  const seniorityMap: Record<string, number> = {
    intern: 0, junior: 1, "new grad": 1, mid: 2, "mid-level": 2,
    senior: 3, staff: 4, principal: 5, lead: 3, manager: 3, director: 4, vp: 5,
  };
  const jdLevel = seniorityMap[input.jdSeniority.toLowerCase()] ?? 2;
  const userLevel = seniorityMap[input.userSeniority.toLowerCase()] ?? 2;
  const seniorityDiff = Math.abs(jdLevel - userLevel);
  if (seniorityDiff === 0) {
    fitScore += 25;
    reasons.push("Seniority level match");
  } else if (seniorityDiff === 1) {
    fitScore += 15;
    reasons.push("Close seniority level");
  } else {
    fitScore += 5;
    reasons.push("Seniority gap");
  }

  // Location match (15 pts)
  if (input.jdLocation) {
    const locLower = input.jdLocation.toLowerCase();
    const isRemote = locLower.includes("remote");
    const locationMatch = input.userPreferredLocations.some(
      (l) => locLower.includes(l.toLowerCase()) || l.toLowerCase().includes(locLower)
    );
    if (isRemote || locationMatch) {
      fitScore += 15;
      reasons.push(isRemote ? "Remote position" : "Location match");
    } else {
      fitScore += 5;
      reasons.push("Location mismatch");
    }
  } else {
    fitScore += 10; // unknown = neutral
  }

  // Type match (10 pts)
  const jdIsInternship = input.jdSeniority.toLowerCase().includes("intern");
  const userWantsInternship = ["internship", "both"].includes(input.userSeekingType);
  const userWantsFullTime = ["full_time", "both"].includes(input.userSeekingType);
  if (
    (jdIsInternship && userWantsInternship) ||
    (!jdIsInternship && userWantsFullTime)
  ) {
    fitScore += 10;
  } else {
    reasons.push("Job type mismatch");
  }

  fitScore = Math.min(100, fitScore);

  // ─── SPONSORSHIP SCORE ──────────────────────────────
  let sponsorshipScore = 100; // default if user doesn't need sponsorship
  if (input.userNeedsSponsorship) {
    sponsorshipScore = input.sponsorshipLikelihood;
    // Adjust by confidence
    if (input.sponsorshipConfidence === "LOW") {
      // Pull toward neutral when confidence is low
      sponsorshipScore = Math.round(sponsorshipScore * 0.7 + 50 * 0.3);
    }
    if (sponsorshipScore >= 65) {
      reasons.push("Likely sponsors visas");
    } else if (sponsorshipScore <= 35) {
      reasons.push("Unlikely to sponsor");
    } else {
      reasons.push("Sponsorship uncertain");
    }
  }

  // ─── REFERRAL OPPORTUNITY SCORE ─────────────────────
  let referralScore = 0;
  if (input.matchedContactsCount >= 5) {
    referralScore = 60;
    reasons.push(`${input.matchedContactsCount} contacts at company`);
  } else if (input.matchedContactsCount >= 2) {
    referralScore = 40;
    reasons.push(`${input.matchedContactsCount} contacts at company`);
  } else if (input.matchedContactsCount >= 1) {
    referralScore = 20;
    reasons.push("1 contact at company");
  } else {
    reasons.push("No contacts at company");
  }

  if (input.hasRecruiterContact) {
    referralScore += 20;
    reasons.push("Have recruiter contact");
  }
  if (input.hasHiringManagerContact) {
    referralScore += 20;
    reasons.push("Have hiring manager contact");
  }
  referralScore = Math.min(100, referralScore);

  // ─── COMPOSITE ──────────────────────────────────────
  const overallScore = Math.round(
    fitScore * 0.45 + sponsorshipScore * 0.35 + referralScore * 0.2
  );

  return {
    fitScore,
    sponsorshipScore,
    referralScore,
    overallScore: Math.min(100, overallScore),
    reasons,
  };
}
