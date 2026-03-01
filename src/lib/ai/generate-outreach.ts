import { aiComplete, parseAIJSON } from "./provider";

export interface OutreachInput {
  userHighlights: string;
  jobCompany: string;
  jobRole: string;
  referrerFirstName: string;
  referrerRole: string;
}

export interface GeneratedOutreach {
  connectionRequest: string; // <=300 chars
  afterAccept: string; // <=500 chars
  followUp: string; // <=500 chars
  coldEmailSubject: string; // <=80 chars
  coldEmailBody: string; // <=1000 chars (~200 words)
}

export async function generateOutreachMessages(
  input: OutreachInput
): Promise<GeneratedOutreach> {
  const text = await aiComplete({
    systemPrompt: `You are an expert at writing warm, professional LinkedIn outreach messages for job referrals.

Rules:
- connectionRequest: MUST be ≤300 characters. Brief, personalized connection note.
- afterAccept: MUST be ≤500 characters. Thank them, explain interest, ask for referral.
- followUp: MUST be ≤500 characters. Polite follow-up if no response after a few days.
- coldEmailSubject: MUST be ≤80 characters. Professional email subject line.
- coldEmailBody: MUST be ≤200 words. Respectful cold email with clear ask.

Tone rules:
- Concise, confident, not needy
- 1–2 credibility points max
- Clear ask: referral or "point me to right person"

Return ONLY valid JSON:
{
  "connectionRequest": "...",
  "afterAccept": "...",
  "followUp": "...",
  "coldEmailSubject": "...",
  "coldEmailBody": "..."
}`,
    userPrompt: `My highlights: ${input.userHighlights}
Company: ${input.jobCompany}
Role: ${input.jobRole}
Referrer first name: ${input.referrerFirstName}
Referrer role: ${input.referrerRole}

Generate personalized outreach messages.`,
    temperature: 0.7,
  });

  const parsed = parseAIJSON<Partial<GeneratedOutreach>>(text);

  return {
    connectionRequest: (parsed.connectionRequest || "").slice(0, 300),
    afterAccept: (parsed.afterAccept || "").slice(0, 500),
    followUp: (parsed.followUp || "").slice(0, 500),
    coldEmailSubject: (parsed.coldEmailSubject || "").slice(0, 80),
    coldEmailBody: (parsed.coldEmailBody || "").slice(0, 1000),
  };
}

// ─── CRINGE DETECTOR ────────────────────────────────────────────────

export interface CringeFlag {
  type: "too_long" | "too_generic" | "too_salesy" | "too_desperate" | "filler";
  message: string;
  suggestion: string;
}

const GENERIC_PHRASES = [
  "i came across your profile",
  "i noticed your impressive",
  "i hope this message finds you",
  "i would love to connect",
  "i am reaching out because",
  "i am writing to express my interest",
  "i am a highly motivated",
  "passionate about",
  "reach out to you",
];

const DESPERATE_PHRASES = [
  "please help me",
  "i desperately need",
  "i really need this job",
  "i would do anything",
  "please please",
  "begging you",
  "any help would be",
  "i'm struggling to",
];

const SALESY_PHRASES = [
  "you won't regret",
  "guaranteed",
  "once in a lifetime",
  "act now",
  "limited time",
  "don't miss this",
  "incredible opportunity",
];

const FILLER_PHRASES = [
  "as you know",
  "needless to say",
  "it goes without saying",
  "at the end of the day",
  "to be honest",
  "in today's competitive",
];

export function detectCringe(message: string, maxLength: number): CringeFlag[] {
  const flags: CringeFlag[] = [];
  const lower = message.toLowerCase();

  if (message.length > maxLength) {
    flags.push({
      type: "too_long",
      message: `Message is ${message.length} chars (max ${maxLength})`,
      suggestion: "Shorten by removing filler and getting to the point faster",
    });
  }

  for (const phrase of GENERIC_PHRASES) {
    if (lower.includes(phrase)) {
      flags.push({
        type: "too_generic",
        message: `Contains generic phrase: "${phrase}"`,
        suggestion: "Replace with a specific hook about the person or company",
      });
    }
  }

  for (const phrase of DESPERATE_PHRASES) {
    if (lower.includes(phrase)) {
      flags.push({
        type: "too_desperate",
        message: `Contains desperate tone: "${phrase}"`,
        suggestion: "Rewrite with confidence — state your value, not your need",
      });
    }
  }

  for (const phrase of SALESY_PHRASES) {
    if (lower.includes(phrase)) {
      flags.push({
        type: "too_salesy",
        message: `Contains salesy language: "${phrase}"`,
        suggestion: "Remove hype language and be straightforward",
      });
    }
  }

  for (const phrase of FILLER_PHRASES) {
    if (lower.includes(phrase)) {
      flags.push({
        type: "filler",
        message: `Contains filler: "${phrase}"`,
        suggestion: "Remove filler phrase to save space",
      });
    }
  }

  return flags;
}
