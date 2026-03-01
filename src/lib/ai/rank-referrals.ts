/**
 * AI-powered referral candidate ranking.
 *
 * Takes LinkedIn search results and job context,
 * uses GPT to pick and rank the top 8 referral candidates.
 */

import { aiComplete, parseAIJSON } from "./provider";
import type { LinkedInSearchResult } from "../linkedin-search";

export interface RankedCandidate {
  linkedinUrl: string;
  name: string;
  title: string;
  reason: string;
  category: "recruiter" | "hiring_manager" | "same_team" | "adjacent_team" | "alumni" | "other";
  score: number; // 1-100
}

interface AIRankingResponse {
  candidates: {
    index: number;
    reason: string;
    category: string;
    score: number;
  }[];
}

export async function rankReferralCandidates(
  profiles: LinkedInSearchResult[],
  jobContext: {
    company: string;
    role: string;
    location: string;
    teamKeywords: string[];
    mustHaves: string[];
  }
): Promise<RankedCandidate[]> {
  if (profiles.length === 0) return [];

  const systemPrompt = `You are an expert career advisor who helps job seekers identify the best people to reach out to for referrals at a target company.

Your task: Given a list of LinkedIn profiles and a target job, select the TOP 8 people who are most likely to respond and provide a referral.

RANKING CRITERIA (in order of priority):
1. **Recruiters / Talent Acquisition** — They actively want to fill roles. Best first contact.
2. **Hiring Managers** — Engineering managers, team leads on the relevant team. High-value but harder to reach.
3. **Same Team Members** — People doing the exact same or very similar role on the same team. They can refer directly.
4. **Adjacent Team** — Engineers, PMs, designers at the company but on a different team. Still valuable.
5. **Senior ICs** — Staff/Principal engineers who might know the team.

AVOID:
- C-level executives (CEO, CTO, CFO) — they won't respond
- People who clearly don't work at the target company anymore
- People whose profiles are ambiguous or don't match

For each selected person, provide:
- The index (0-based) from the input list
- A short reason (1-2 sentences) explaining why they're a good referral target
- Category: one of "recruiter", "hiring_manager", "same_team", "adjacent_team", "alumni", "other"
- Score: 1-100 (higher = better referral target)

Return EXACTLY this JSON format:
{
  "candidates": [
    { "index": 0, "reason": "...", "category": "recruiter", "score": 95 },
    ...
  ]
}

Select up to 8 candidates. If fewer than 8 are good matches, return fewer.`;

  const profileList = profiles
    .map(
      (p, i) =>
        `[${i}] ${p.name} | ${p.title} | ${p.linkedinUrl}\n    Snippet: ${p.snippet}`
    )
    .join("\n");

  const userPrompt = `TARGET JOB:
- Company: ${jobContext.company}
- Role: ${jobContext.role}
- Location: ${jobContext.location || "Not specified"}
- Team Keywords: ${jobContext.teamKeywords.join(", ") || "None"}
- Key Requirements: ${jobContext.mustHaves.join(", ") || "None"}

LINKEDIN PROFILES FOUND (${profiles.length} total):
${profileList}

Select the top 8 best referral targets from the list above. Return JSON only.`;

  const response = await aiComplete({
    systemPrompt,
    userPrompt,
    temperature: 0.2,
    maxTokens: 2000,
    model: "gpt-4o-mini",
  });

  const parsed = parseAIJSON<AIRankingResponse>(response);

  // Map AI results back to profile data
  const ranked: RankedCandidate[] = [];
  for (const candidate of parsed.candidates) {
    const profile = profiles[candidate.index];
    if (!profile) continue;

    ranked.push({
      linkedinUrl: profile.linkedinUrl,
      name: profile.name,
      title: profile.title,
      reason: candidate.reason,
      category: candidate.category as RankedCandidate["category"],
      score: candidate.score,
    });
  }

  // Sort by score descending
  ranked.sort((a, b) => b.score - a.score);

  return ranked.slice(0, 8);
}
