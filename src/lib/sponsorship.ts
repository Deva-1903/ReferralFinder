/**
 * Sponsorship Likelihood Engine
 *
 * Computes a 0–100 sponsorship likelihood score per job
 * using company history data + JD text analysis + community votes.
 */

export interface SponsorshipResult {
  likelihood: number; // 0–100
  confidence: "LOW" | "MED" | "HIGH";
  label: "Likely" | "Uncertain" | "Likely No";
  reasons: string[];
  evidence: SponsorshipEvidenceItem[];
}

export interface SponsorshipEvidenceItem {
  type: "history" | "jd_signal" | "user_vote";
  detail: string;
  impact: number; // positive or negative score contribution
}

export interface CompanyHistoryInput {
  totalPetitions: number;
  recentYearCount: number; // petitions in most recent year
  yearRange: string; // e.g. "2020-2024"
}

export interface UserVotes {
  confirmedSponsor: number;
  confirmedNoSponsor: number;
}

// ─── JD SIGNAL DETECTION ────────────────────────────────────────────

const NEGATIVE_PATTERNS = [
  { pattern: /\bnot\b.*\bsponsor/i, label: "States will not sponsor" },
  { pattern: /\bno\s+(?:visa\s+)?sponsorship/i, label: "States 'no sponsorship'" },
  { pattern: /\bmust\s+be\s+(?:legally\s+)?authorized/i, label: "Requires existing work authorization" },
  { pattern: /\bpermanent\s+resident/i, label: "May require permanent residency" },
  { pattern: /\bu\.?s\.?\s+citizen(?:ship)?/i, label: "May require US citizenship" },
  { pattern: /\bno\s+visa\s+support/i, label: "States 'no visa support'" },
  { pattern: /\bwithout\s+(?:visa\s+)?sponsorship/i, label: "States 'without sponsorship'" },
  { pattern: /\bcannot\s+sponsor/i, label: "States 'cannot sponsor'" },
  { pattern: /\bwill\s+not\s+sponsor/i, label: "States 'will not sponsor'" },
  { pattern: /\bsecurity\s+clearance/i, label: "May require security clearance (citizenship likely needed)" },
];

const POSITIVE_PATTERNS = [
  { pattern: /\bvisa\s+sponsorship\s+(?:is\s+)?available/i, label: "States visa sponsorship available" },
  { pattern: /\bopen\s+to\s+(?:OPT|CPT|visa|sponsorship)/i, label: "Open to OPT/CPT/visa sponsorship" },
  { pattern: /\bsponsorship\s+(?:is\s+)?(?:available|offered|provided)/i, label: "Sponsorship provided" },
  { pattern: /\bwill\s+sponsor/i, label: "States 'will sponsor'" },
  { pattern: /\bH-?1B/i, label: "Mentions H-1B (may sponsor)" },
  { pattern: /\bwork\s+authorization.*\bnot\s+(?:a\s+)?(?:barrier|issue|factor)/i, label: "Work authorization not a barrier" },
];

export interface JDSignal {
  type: "positive" | "negative";
  label: string;
}

export function detectJDSignals(jdText: string): JDSignal[] {
  const signals: JDSignal[] = [];

  for (const { pattern, label } of NEGATIVE_PATTERNS) {
    if (pattern.test(jdText)) {
      signals.push({ type: "negative", label });
    }
  }

  for (const { pattern, label } of POSITIVE_PATTERNS) {
    if (pattern.test(jdText)) {
      signals.push({ type: "positive", label });
    }
  }

  return signals;
}

// ─── SCORING ────────────────────────────────────────────────────────

export function computeSponsorshipScore(
  jdText: string,
  companyHistory?: CompanyHistoryInput | null,
  userVotes?: UserVotes | null
): SponsorshipResult {
  const reasons: string[] = [];
  const evidence: SponsorshipEvidenceItem[] = [];
  let score = 50; // neutral baseline
  let dataPoints = 0;

  // 1. JD signal analysis
  const signals = detectJDSignals(jdText);
  for (const sig of signals) {
    const impact = sig.type === "negative" ? -25 : 20;
    score += impact;
    reasons.push(sig.label);
    evidence.push({ type: "jd_signal", detail: sig.label, impact });
    dataPoints++;
  }

  // 2. Company history
  if (companyHistory && companyHistory.totalPetitions > 0) {
    dataPoints++;
    if (companyHistory.totalPetitions >= 100) {
      const impact = 25;
      score += impact;
      reasons.push(`Company filed ${companyHistory.totalPetitions} visa petitions (${companyHistory.yearRange})`);
      evidence.push({ type: "history", detail: `${companyHistory.totalPetitions} total petitions`, impact });
    } else if (companyHistory.totalPetitions >= 10) {
      const impact = 15;
      score += impact;
      reasons.push(`Company filed ${companyHistory.totalPetitions} visa petitions (${companyHistory.yearRange})`);
      evidence.push({ type: "history", detail: `${companyHistory.totalPetitions} total petitions`, impact });
    } else {
      const impact = 5;
      score += impact;
      reasons.push(`Company filed ${companyHistory.totalPetitions} visa petitions (limited history)`);
      evidence.push({ type: "history", detail: `${companyHistory.totalPetitions} petitions (low)`, impact });
    }

    if (companyHistory.recentYearCount > 0) {
      const impact = 10;
      score += impact;
      reasons.push(`${companyHistory.recentYearCount} petitions in most recent year`);
      evidence.push({ type: "history", detail: `${companyHistory.recentYearCount} recent year petitions`, impact });
    }
  } else if (companyHistory && companyHistory.totalPetitions === 0) {
    dataPoints++;
    const impact = -15;
    score += impact;
    reasons.push("No visa petition history found for company");
    evidence.push({ type: "history", detail: "No petition history", impact });
  }

  // 3. User community votes
  if (userVotes) {
    const totalVotes = userVotes.confirmedSponsor + userVotes.confirmedNoSponsor;
    if (totalVotes > 0) {
      dataPoints++;
      const ratio = userVotes.confirmedSponsor / totalVotes;
      const impact = Math.round((ratio - 0.5) * 30); // -15 to +15
      score += impact;
      reasons.push(
        `Community: ${userVotes.confirmedSponsor} confirm sponsor, ${userVotes.confirmedNoSponsor} confirm no`
      );
      evidence.push({
        type: "user_vote",
        detail: `${userVotes.confirmedSponsor}/${totalVotes} positive votes`,
        impact,
      });
    }
  }

  // Clamp score
  score = Math.max(0, Math.min(100, score));

  // Confidence
  let confidence: "LOW" | "MED" | "HIGH" = "LOW";
  if (dataPoints >= 3) confidence = "HIGH";
  else if (dataPoints >= 1) confidence = "MED";

  // Label
  let label: "Likely" | "Uncertain" | "Likely No" = "Uncertain";
  if (score >= 65) label = "Likely";
  else if (score <= 35) label = "Likely No";

  if (reasons.length === 0) {
    reasons.push("No sponsorship signals found in job description");
  }

  return { likelihood: score, confidence, label, reasons, evidence };
}
