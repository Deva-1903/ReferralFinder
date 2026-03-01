import { aiComplete, parseAIJSON } from "./provider";

export interface ExtractedJob {
  company: string;
  role: string;
  seniority: string;
  location: string;
  keywords: string[];
  mustHaves: string[];
  niceToHaves: string[];
  teamKeywords: string[];
}

export async function extractJobFields(
  jobUrl: string,
  rawText: string
): Promise<ExtractedJob> {
  const text = await aiComplete({
    systemPrompt: `You are a job posting parser. Extract structured fields from the job description.
Return ONLY valid JSON with these fields:
{
  "company": "company name",
  "role": "job title",
  "seniority": "one of: intern, junior, mid, senior, staff, principal, lead, manager, director, vp, c-level",
  "location": "location or remote",
  "keywords": ["relevant", "technology", "keywords"],
  "mustHaves": ["required", "skills", "from", "posting"],
  "niceToHaves": ["preferred", "bonus", "skills"],
  "teamKeywords": ["team", "department", "org", "keywords"]
}`,
    userPrompt: `Job URL: ${jobUrl}\n\nJob Description:\n${rawText.slice(0, 4000)}`,
    temperature: 0,
  });

  const parsed = parseAIJSON<Partial<ExtractedJob>>(text);

  return {
    company: parsed.company || "",
    role: parsed.role || "",
    seniority: parsed.seniority || "",
    location: parsed.location || "",
    keywords: parsed.keywords || [],
    mustHaves: parsed.mustHaves || [],
    niceToHaves: parsed.niceToHaves || [],
    teamKeywords: parsed.teamKeywords || [],
  };
}
