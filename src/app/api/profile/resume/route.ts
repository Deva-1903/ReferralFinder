import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { extractResumeStructure } from "@/lib/ai/extract-resume";
import { z } from "zod";

const createSchema = z.object({
  name: z.string().optional(),
  content: z.string().min(1, "Resume text is required"),
});

// GET — list all uploaded resumes
export async function GET() {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const resumes = await prisma.resumeBase.findMany({
    where: { userId: authResult.userId },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json(resumes);
}

// POST — upload resume text → AI extracts structured items
export async function POST(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  try {
    const body = await req.json();
    const data = createSchema.parse(body);

    // Save raw resume
    const resume = await prisma.resumeBase.create({
      data: {
        userId: authResult.userId,
        name: data.name || `Resume ${new Date().toLocaleDateString()}`,
        content: data.content,
        bullets: "[]",
      },
    });

    // AI extraction — extract structured experience items
    let extracted;
    try {
      extracted = await extractResumeStructure(data.content);
    } catch (aiError) {
      console.error("AI extraction failed, using fallback:", aiError);
      // Fallback: simple bullet extraction
      extracted = fallbackExtract(data.content);
    }

    // Save extracted experience items
    const experienceItems = [];
    for (let i = 0; i < extracted.experience.length; i++) {
      const exp = extracted.experience[i];
      const item = await prisma.experienceItem.create({
        data: {
          userId: authResult.userId,
          company: exp.company,
          role: exp.role,
          location: exp.location,
          startDate: exp.startDate,
          endDate: exp.endDate,
          bullets: JSON.stringify(exp.bullets),
          order: i,
          sourceResumeId: resume.id,
        },
      });
      experienceItems.push(item);
    }

    // Save extracted projects
    const projectItems = [];
    for (let i = 0; i < extracted.projects.length; i++) {
      const proj = extracted.projects[i];
      const item = await prisma.projectItem.create({
        data: {
          userId: authResult.userId,
          name: proj.name,
          description: proj.description,
          techStack: JSON.stringify(proj.techStack),
          bullets: JSON.stringify(proj.bullets),
          url: proj.url || null,
          order: i,
          sourceResumeId: resume.id,
        },
      });
      projectItems.push(item);
    }

    // Save extracted education
    const educationItems = [];
    for (let i = 0; i < extracted.education.length; i++) {
      const edu = extracted.education[i];
      const item = await prisma.educationItem.create({
        data: {
          userId: authResult.userId,
          school: edu.school,
          degree: edu.degree,
          field: edu.field,
          gpa: edu.gpa || null,
          startDate: edu.startDate,
          endDate: edu.endDate,
          highlights: JSON.stringify(edu.highlights),
          order: i,
          sourceResumeId: resume.id,
        },
      });
      educationItems.push(item);
    }

    // Merge extracted skills into student profile
    if (extracted.skills.length > 0) {
      const profile = await prisma.studentProfile.findUnique({
        where: { userId: authResult.userId },
      });
      if (profile) {
        const existingSkills: string[] = JSON.parse(profile.skills || "[]");
        const merged = [...new Set([...existingSkills, ...extracted.skills])];
        await prisma.studentProfile.update({
          where: { userId: authResult.userId },
          data: { skills: JSON.stringify(merged) },
        });
      }
    }

    // Update resume bullets (legacy format for backward compat)
    const allBullets = extracted.experience.flatMap((e) =>
      e.bullets.map((b) => ({ section: `${e.company} — ${e.role}`, text: b }))
    );
    await prisma.resumeBase.update({
      where: { id: resume.id },
      data: { bullets: JSON.stringify(allBullets) },
    });

    return NextResponse.json(
      {
        resume,
        extracted: {
          name: extracted.name,
          email: extracted.email,
          experience: experienceItems.length,
          projects: projectItems.length,
          education: educationItems.length,
          skills: extracted.skills.length,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error("Resume creation error:", error);
    return NextResponse.json(
      { error: "Failed to save resume" },
      { status: 500 }
    );
  }
}

// DELETE — remove a resume and its extracted items
export async function DELETE(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing resume ID" }, { status: 400 });
  }

  const resume = await prisma.resumeBase.findUnique({ where: { id } });
  if (!resume || resume.userId !== authResult.userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Delete extracted items linked to this resume
  await prisma.experienceItem.deleteMany({
    where: { userId: authResult.userId, sourceResumeId: id },
  });
  await prisma.projectItem.deleteMany({
    where: { userId: authResult.userId, sourceResumeId: id },
  });
  await prisma.educationItem.deleteMany({
    where: { userId: authResult.userId, sourceResumeId: id },
  });
  await prisma.resumeBase.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}

/** Fallback extraction when AI is unavailable */
function fallbackExtract(content: string) {
  const lines = content.split("\n").filter((l) => l.trim());
  const bullets: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (
      trimmed.startsWith("-") ||
      trimmed.startsWith("•") ||
      trimmed.startsWith("*")
    ) {
      bullets.push(trimmed.replace(/^[-•*]\s*/, ""));
    }
  }

  return {
    name: "",
    email: "",
    phone: "",
    linkedin: "",
    github: "",
    website: "",
    experience: [
      {
        company: "Imported",
        role: "From Resume",
        location: "",
        startDate: "",
        endDate: "",
        bullets,
      },
    ],
    projects: [] as { name: string; description: string; techStack: string[]; bullets: string[]; url?: string }[],
    education: [] as { school: string; degree: string; field: string; gpa?: string; startDate: string; endDate: string; highlights: string[] }[],
    skills: [] as string[],
  };
}
