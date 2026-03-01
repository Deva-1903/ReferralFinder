import { aiComplete, parseAIJSON } from "./provider";

/**
 * AI-powered resume parser.
 * Extracts structured experience, projects, education, and skills from raw resume text.
 */

export interface ExtractedExperience {
  company: string;
  role: string;
  location: string;
  startDate: string;
  endDate: string;
  bullets: string[];
}

export interface ExtractedProject {
  name: string;
  description: string;
  techStack: string[];
  bullets: string[];
  url?: string;
}

export interface ExtractedEducation {
  school: string;
  degree: string;
  field: string;
  gpa?: string;
  startDate: string;
  endDate: string;
  highlights: string[];
}

export interface ExtractedResume {
  name: string;
  email: string;
  phone: string;
  linkedin: string;
  github: string;
  website: string;
  experience: ExtractedExperience[];
  projects: ExtractedProject[];
  education: ExtractedEducation[];
  skills: string[];
}

export async function extractResumeStructure(
  resumeText: string
): Promise<ExtractedResume> {
  const text = await aiComplete({
    systemPrompt: `You are an expert resume parser. Extract ALL structured data from the resume text provided.

Return valid JSON with this exact structure:
{
  "name": "Full Name",
  "email": "email@example.com",
  "phone": "+1-xxx-xxx-xxxx",
  "linkedin": "linkedin.com/in/username",
  "github": "github.com/username",
  "website": "personal website URL or empty string",
  "experience": [
    {
      "company": "Company Name",
      "role": "Job Title",
      "location": "City, State",
      "startDate": "Mon YYYY",
      "endDate": "Mon YYYY or Present",
      "bullets": ["Achievement bullet 1 (without the bullet character)", "Achievement bullet 2"]
    }
  ],
  "projects": [
    {
      "name": "Project Name",
      "description": "One-line description",
      "techStack": ["React", "TypeScript"],
      "bullets": ["What you did 1", "What you did 2"],
      "url": "optional URL"
    }
  ],
  "education": [
    {
      "school": "University Name",
      "degree": "BS/MS/PhD",
      "field": "Computer Science",
      "gpa": "3.9 or null",
      "startDate": "Mon YYYY",
      "endDate": "Mon YYYY",
      "highlights": ["Dean's List", "Relevant coursework: ..."]
    }
  ],
  "skills": ["Skill1", "Skill2", "Skill3"]
}

Rules:
- Extract EVERY experience, project, and education entry. Do not skip any.
- For bullets: remove the leading bullet character (-, •, *) and trim whitespace.
- For skills: extract individual skills, not categories. "Languages: Python, Java" → ["Python", "Java"]
- If a field is not found, use empty string or empty array.
- Preserve the order from the resume.
- Do NOT invent or fabricate any information.`,
    userPrompt: resumeText,
    temperature: 0.1,
    maxTokens: 4000,
  });

  const parsed = parseAIJSON<Partial<ExtractedResume>>(text);

  return {
    name: parsed.name || "",
    email: parsed.email || "",
    phone: parsed.phone || "",
    linkedin: parsed.linkedin || "",
    github: parsed.github || "",
    website: parsed.website || "",
    experience: (parsed.experience || []).map((e) => ({
      company: e.company || "",
      role: e.role || "",
      location: e.location || "",
      startDate: e.startDate || "",
      endDate: e.endDate || "",
      bullets: e.bullets || [],
    })),
    projects: (parsed.projects || []).map((p) => ({
      name: p.name || "",
      description: p.description || "",
      techStack: p.techStack || [],
      bullets: p.bullets || [],
      url: p.url,
    })),
    education: (parsed.education || []).map((ed) => ({
      school: ed.school || "",
      degree: ed.degree || "",
      field: ed.field || "",
      gpa: ed.gpa,
      startDate: ed.startDate || "",
      endDate: ed.endDate || "",
      highlights: ed.highlights || [],
    })),
    skills: parsed.skills || [],
  };
}
