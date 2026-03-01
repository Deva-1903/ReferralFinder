import { aiComplete, parseAIJSON } from "./provider";

export interface ResumeInput {
  baseBullets: { section: string; text: string }[];
  highlights: string;
  jdKeywords: string[];
  jdMustHaves: string[];
  jdNiceToHaves: string[];
  jdRole: string;
  jdCompany: string;
}

export interface TailoredBullet {
  original: string;
  tailored: string;
  source: string; // "existing bullet: <section>"
  reason: string;
}

export interface ResumePackResult {
  keywords: string[];
  missingKeywords: string[];
  niceToHaveKeywords: string[];
  riskFlags: string[];
  matchScore: number;
  tailoredBullets: TailoredBullet[];
}

export async function generateResumePack(
  input: ResumeInput
): Promise<ResumePackResult> {
  const bulletsText = input.baseBullets
    .map((b, i) => `[${i}] (${b.section}): ${b.text}`)
    .join("\n");

  const text = await aiComplete({
    systemPrompt: `You are an ATS resume optimization expert. Given a user's existing resume bullets and a job description, provide:

1. Top 15 keywords the resume should include
2. Missing must-have keywords
3. Nice-to-have keywords
4. ATS risk flags
5. A match score 0-100
6. Tailored bullet rewrites

CRITICAL RULES:
- ONLY rephrase existing experience. NEVER invent new claims or experiences.
- Each tailored bullet MUST map back to an original bullet by index.
- If a bullet cannot be meaningfully improved, keep it unchanged.
- Label each rewrite with its source bullet index.

Return valid JSON:
{
  "keywords": ["keyword1", ...],
  "missingKeywords": ["missing1", ...],
  "niceToHaveKeywords": ["nice1", ...],
  "riskFlags": ["flag1", ...],
  "matchScore": 75,
  "tailoredBullets": [
    {"original": "...", "tailored": "...", "source": "existing bullet [0] (section)", "reason": "Added keyword X"}
  ]
}`,
    userPrompt: `Job: ${input.jdRole} at ${input.jdCompany}
Must-haves: ${input.jdMustHaves.join(", ")}
Keywords: ${input.jdKeywords.join(", ")}
Nice-to-haves: ${input.jdNiceToHaves.join(", ")}

My highlights: ${input.highlights}

My resume bullets:
${bulletsText}

Tailor my resume for this job. Only rephrase, never fabricate.`,
    temperature: 0.3,
    maxTokens: 3000,
  });

  const parsed = parseAIJSON<Partial<ResumePackResult>>(text);

  return {
    keywords: parsed.keywords || [],
    missingKeywords: parsed.missingKeywords || [],
    niceToHaveKeywords: parsed.niceToHaveKeywords || [],
    riskFlags: parsed.riskFlags || [],
    matchScore: parsed.matchScore || 0,
    tailoredBullets: (parsed.tailoredBullets || []).map((b) => ({
      original: b.original || "",
      tailored: b.tailored || "",
      source: b.source || "",
      reason: b.reason || "",
    })),
  };
}

/**
 * Validates that tailored bullets don't fabricate claims.
 * Returns list of warnings for any bullet that appears fabricated.
 */
export function validateTailoredBullets(
  original: { section: string; text: string }[],
  tailored: TailoredBullet[]
): string[] {
  const warnings: string[] = [];
  const origTexts = original.map((b) => b.text.toLowerCase());

  for (const bullet of tailored) {
    // Check if the tailored version has a valid source reference
    if (!bullet.source || !bullet.source.includes("existing bullet")) {
      warnings.push(
        `Bullet "${bullet.tailored.slice(0, 50)}..." has no valid source reference`
      );
      continue;
    }

    // Extract index from source
    const idxMatch = bullet.source.match(/\[(\d+)\]/);
    if (idxMatch) {
      const idx = parseInt(idxMatch[1], 10);
      if (idx >= origTexts.length) {
        warnings.push(
          `Bullet references source index [${idx}] but only ${origTexts.length} bullets exist`
        );
      }
    }

    // Flag if tailored bullet is dramatically longer (potential fabrication)
    if (
      bullet.original &&
      bullet.tailored.length > bullet.original.length * 2.5
    ) {
      warnings.push(
        `Bullet "${bullet.tailored.slice(0, 50)}..." is >2.5x longer than original — possible fabrication`
      );
    }
  }

  return warnings;
}

// ─── ANSWER BANK GENERATION ─────────────────────────────────────────

export interface AnswerDraftInput {
  userHighlights: string;
  school: string;
  sponsorshipRequired: string;
  company: string;
  role: string;
  keywords: string[];
}

export interface AnswerDrafts {
  workAuth: string;
  whyCompany: string;
  whyRole: string;
  projectStoryShort: string;
  projectStoryMedium: string;
  projectStoryLong: string;
}

export async function generateAnswerDrafts(
  input: AnswerDraftInput
): Promise<AnswerDrafts> {
  const text = await aiComplete({
    systemPrompt: `You are a career advisor helping an international student draft application form answers.

Generate professional, honest answers for common application questions.
Tailor each answer to the specific company and role provided.

Return valid JSON:
{
  "workAuth": "Work authorization answer (honest about status, positive tone)",
  "whyCompany": "Why this company answer (~150 words)",
  "whyRole": "Why this role answer (~150 words)",
  "projectStoryShort": "Impact story, 2-3 sentences",
  "projectStoryMedium": "Impact story, 1 paragraph (~100 words)",
  "projectStoryLong": "Impact story, 2-3 paragraphs (~200 words)"
}`,
    userPrompt: `Student at: ${input.school}
Sponsorship: ${input.sponsorshipRequired}
Highlights: ${input.userHighlights}
Company: ${input.company}
Role: ${input.role}
Keywords: ${input.keywords.join(", ")}`,
    temperature: 0.5,
  });

  const parsed = parseAIJSON<Partial<AnswerDrafts>>(text);
  return {
    workAuth: parsed.workAuth || "",
    whyCompany: parsed.whyCompany || "",
    whyRole: parsed.whyRole || "",
    projectStoryShort: parsed.projectStoryShort || "",
    projectStoryMedium: parsed.projectStoryMedium || "",
    projectStoryLong: parsed.projectStoryLong || "",
  };
}
