import { aiComplete, parseAIJSON } from "./provider";

/**
 * AI selects the best experience/project/education items + tailors bullets
 * for a specific job, fitting into a 1-page resume.
 */

export interface SelectionInput {
  experience: { id: string; company: string; role: string; bullets: string[] }[];
  projects: { id: string; name: string; bullets: string[] }[];
  education: { id: string; school: string; degree: string; field: string }[];
  skills: string[];
  jobRole: string;
  jobCompany: string;
  jobKeywords: string[];
  jobMustHaves: string[];
}

export interface SelectionResult {
  selectedExperienceIds: string[];
  selectedProjectIds: string[];
  selectedEducationIds: string[];
  selectedSkills: string[];
  tailoredBullets: Record<string, string[]>; // itemId → tailored bullets
  reasoning: string;
}

export async function selectResumeItems(
  input: SelectionInput
): Promise<SelectionResult> {
  const expList = input.experience
    .map(
      (e) =>
        `EXP[${e.id}]: ${e.role} at ${e.company}\n  Bullets: ${e.bullets.map((b, i) => `${i + 1}. ${b}`).join("\n  ")}`
    )
    .join("\n\n");

  const projList = input.projects
    .map(
      (p) =>
        `PROJ[${p.id}]: ${p.name}\n  Bullets: ${p.bullets.map((b, i) => `${i + 1}. ${b}`).join("\n  ")}`
    )
    .join("\n\n");

  const eduList = input.education
    .map((e) => `EDU[${e.id}]: ${e.degree} in ${e.field} at ${e.school}`)
    .join("\n");

  const text = await aiComplete({
    systemPrompt: `You are a resume optimization expert. Given a user's complete experience pool and a target job, select the BEST items to create a strong 1-page resume.

RULES:
1. Select 2-3 most relevant experience entries (max 3 bullets each, tailored)
2. Select 1-2 most relevant projects (max 2 bullets each, tailored)  
3. Select all education entries (keep them)
4. Select 10-15 most relevant skills
5. Tailor bullet points to emphasize keywords from the JD — but NEVER fabricate new claims
6. Only REPHRASE existing bullets to highlight relevant keywords. Keep the core facts identical.
7. Aim to fit everything on 1 page (total ~15-20 bullet points max)

Return JSON:
{
  "selectedExperienceIds": ["id1", "id2"],
  "selectedProjectIds": ["id1"],
  "selectedEducationIds": ["id1"],
  "selectedSkills": ["React", "TypeScript", ...],
  "tailoredBullets": {
    "id1": ["Tailored bullet 1", "Tailored bullet 2"],
    "id2": ["Tailored bullet 1"]
  },
  "reasoning": "Brief explanation of why these items were selected"
}`,
    userPrompt: `TARGET JOB: ${input.jobRole} at ${input.jobCompany}
Keywords: ${input.jobKeywords.join(", ")}
Must-haves: ${input.jobMustHaves.join(", ")}

EXPERIENCE POOL:
${expList}

PROJECTS:
${projList}

EDUCATION:
${eduList}

ALL SKILLS: ${input.skills.join(", ")}

Select the best items and tailor the bullets for this specific job.`,
    temperature: 0.3,
    maxTokens: 3000,
  });

  const parsed = parseAIJSON<Partial<SelectionResult>>(text);

  return {
    selectedExperienceIds: parsed.selectedExperienceIds || [],
    selectedProjectIds: parsed.selectedProjectIds || [],
    selectedEducationIds: parsed.selectedEducationIds || input.education.map((e) => e.id),
    selectedSkills: parsed.selectedSkills || input.skills.slice(0, 15),
    tailoredBullets: parsed.tailoredBullets || {},
    reasoning: parsed.reasoning || "",
  };
}
