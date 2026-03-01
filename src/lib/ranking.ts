/**
 * Referrer Ranking Engine
 *
 * Classifies and scores potential referrers using heuristics.
 */

export type ReferrerCategory =
  | "recruiter"
  | "hiring_manager"
  | "same_team"
  | "adjacent_team"
  | "alumni"
  | "other";

export interface ReferrerForRanking {
  roleTitle: string;
  company: string;
  profileUrl: string;
  location?: string;
  tags?: string[];
}

export interface RankedReferrer {
  category: ReferrerCategory;
  rankScore: number;
  badges: string[];
}

const CATEGORY_SCORES: Record<ReferrerCategory, number> = {
  recruiter: 100,
  hiring_manager: 95,
  same_team: 80,
  adjacent_team: 60,
  alumni: 40,
  other: 20,
};

const RECRUITER_PATTERNS = [
  /recruiter/i,
  /talent\s*acqui/i,
  /sourcer/i,
  /recruiting/i,
  /talent\s*partner/i,
  /hiring\s*partner/i,
  /people\s*ops/i,
  /staffing/i,
];

const HIRING_MANAGER_PATTERNS = [
  /hiring\s*manager/i,
  /engineering\s*manager/i,
  /eng\s*manager/i,
  /team\s*lead/i,
  /tech\s*lead/i,
  /director/i,
  /head\s*of/i,
  /vp\s/i,
  /vice\s*president/i,
];

export function classifyReferrer(
  referrer: ReferrerForRanking,
  jobCompany: string,
  jobRole: string,
  teamKeywords: string[],
  jobLocation?: string
): RankedReferrer {
  const role = referrer.roleTitle.toLowerCase();
  const company = referrer.company.toLowerCase();
  const targetCompany = jobCompany.toLowerCase();

  const badges: string[] = [];
  let category: ReferrerCategory = "other";

  // Check if at target company
  const atTargetCompany =
    targetCompany.length > 0 && company.includes(targetCompany);
  if (atTargetCompany) {
    badges.push("Works at target company");
  }

  // Classify role
  if (RECRUITER_PATTERNS.some((p) => p.test(role))) {
    category = "recruiter";
    badges.push("Recruiter / Talent Acquisition");
  } else if (HIRING_MANAGER_PATTERNS.some((p) => p.test(role))) {
    category = "hiring_manager";
    badges.push("Likely Hiring Manager");
  } else if (atTargetCompany) {
    const targetRole = jobRole.toLowerCase();
    const targetRoleWords = targetRole
      .split(/[\s,/]+/)
      .filter((w) => w.length > 3);
    const teamKw = teamKeywords.map((k) => k.toLowerCase());

    const sameTeam =
      targetRoleWords.some((w) => role.includes(w)) ||
      teamKw.some((kw) => role.includes(kw));

    if (sameTeam) {
      category = "same_team";
      badges.push("Same team / Similar role");
    } else {
      const adjacentPatterns = [
        /engineer/i,
        /developer/i,
        /product/i,
        /design/i,
        /data/i,
        /analyst/i,
        /scientist/i,
        /manager/i,
      ];
      const isAdjacent = adjacentPatterns.some((p) => p.test(role));
      if (isAdjacent) {
        category = "adjacent_team";
        badges.push("Adjacent team / Related role");
      }
    }
  }

  // Alumni
  if (!atTargetCompany && category === "other") {
    category = "alumni";
    badges.push("Possible alumni / External connection");
  }

  // Score
  let score = CATEGORY_SCORES[category];

  // Bonus: at target company
  if (atTargetCompany) score += 10;

  // Bonus: seniority
  const seniorityTerms = ["senior", "staff", "principal", "lead", "sr.", "sr "];
  if (seniorityTerms.some((t) => role.includes(t))) {
    badges.push("Senior level");
    score += 5;
  }

  // Bonus: location match
  if (
    jobLocation &&
    referrer.location &&
    referrer.location.toLowerCase().includes(jobLocation.toLowerCase())
  ) {
    badges.push("Same location");
    score += 5;
  }

  // Bonus: university match tag
  if (referrer.tags?.includes("university_match")) {
    badges.push("University connection");
    score += 5;
  }

  // Penalty: avoid C-level (they won't respond)
  if (/\b(ceo|cto|cfo|coo|chief)\b/i.test(role)) {
    badges.push("C-level (unlikely to respond)");
    score -= 10;
  }

  return { category, rankScore: score, badges };
}

export function rankReferrers(
  referrers: ReferrerForRanking[],
  jobCompany: string,
  jobRole: string,
  teamKeywords: string[],
  jobLocation?: string
): RankedReferrer[] {
  return referrers.map((r) =>
    classifyReferrer(r, jobCompany, jobRole, teamKeywords, jobLocation)
  );
}

/**
 * Select top N referrers from a ranked list, sorted by score descending.
 */
export function selectTopReferrers(
  referrers: { rankScore: number; [key: string]: unknown }[],
  n: number = 8
): typeof referrers {
  return [...referrers].sort((a, b) => b.rankScore - a.rankScore).slice(0, n);
}
