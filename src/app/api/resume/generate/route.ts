import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { selectResumeItems } from "@/lib/ai/select-resume-items";
import { generateLatex, type ResumeData } from "@/lib/latex-resume";
import { z } from "zod";

const schema = z.object({
  jobId: z.string(),
});

export async function POST(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  try {
    const body = await req.json();
    const { jobId } = schema.parse(body);

    // Fetch job
    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job || job.userId !== authResult.userId) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    // Fetch user's experience pool
    const [experiences, projects, education, profile] = await Promise.all([
      prisma.experienceItem.findMany({
        where: { userId: authResult.userId },
        orderBy: { order: "asc" },
      }),
      prisma.projectItem.findMany({
        where: { userId: authResult.userId },
        orderBy: { order: "asc" },
      }),
      prisma.educationItem.findMany({
        where: { userId: authResult.userId },
        orderBy: { order: "asc" },
      }),
      prisma.studentProfile.findUnique({
        where: { userId: authResult.userId },
      }),
    ]);

    if (experiences.length === 0 && projects.length === 0) {
      return NextResponse.json(
        {
          error:
            "No experience or projects found. Upload a resume first on your profile page.",
        },
        { status: 400 }
      );
    }

    const skills: string[] = JSON.parse(profile?.skills || "[]");
    const jobKeywords: string[] = JSON.parse(job.keywords || "[]");
    const jobMustHaves: string[] = JSON.parse(job.mustHaves || "[]");

    // AI selects best items for this job
    const selection = await selectResumeItems({
      experience: experiences.map((e) => ({
        id: e.id,
        company: e.company,
        role: e.role,
        bullets: JSON.parse(e.bullets || "[]"),
      })),
      projects: projects.map((p) => ({
        id: p.id,
        name: p.name,
        bullets: JSON.parse(p.bullets || "[]"),
      })),
      education: education.map((ed) => ({
        id: ed.id,
        school: ed.school,
        degree: ed.degree,
        field: ed.field,
      })),
      skills,
      jobRole: job.role,
      jobCompany: job.companyName,
      jobKeywords,
      jobMustHaves,
    });

    // Build resume data for LaTeX
    const user = await prisma.user.findUnique({
      where: { id: authResult.userId },
    });

    const selectedExp = experiences.filter((e) =>
      selection.selectedExperienceIds.includes(e.id)
    );
    const selectedProj = projects.filter((p) =>
      selection.selectedProjectIds.includes(p.id)
    );
    const selectedEdu = education.filter((e) =>
      selection.selectedEducationIds.includes(e.id)
    );

    const resumeData: ResumeData = {
      header: {
        name: user?.name || profile?.school || "Your Name",
        email: user?.email || "",
        phone: "",
        linkedin: "",
        github: "",
        website: "",
      },
      education: selectedEdu.map((ed) => ({
        school: ed.school,
        degree: ed.degree,
        field: ed.field,
        gpa: ed.gpa,
        startDate: ed.startDate,
        endDate: ed.endDate,
        highlights: JSON.parse(ed.highlights || "[]"),
      })),
      experience: selectedExp.map((exp) => ({
        company: exp.company,
        role: exp.role,
        location: exp.location,
        startDate: exp.startDate,
        endDate: exp.endDate,
        bullets: selection.tailoredBullets[exp.id] || JSON.parse(exp.bullets || "[]"),
      })),
      projects: selectedProj.map((proj) => ({
        name: proj.name,
        techStack: JSON.parse(proj.techStack || "[]"),
        bullets: selection.tailoredBullets[proj.id] || JSON.parse(proj.bullets || "[]"),
      })),
      skills: selection.selectedSkills,
    };

    const latexSource = generateLatex(resumeData);

    // Save tailored resume
    await prisma.tailoredResume.upsert({
      where: {
        userId_jobId: {
          userId: authResult.userId,
          jobId,
        },
      },
      create: {
        userId: authResult.userId,
        jobId,
        selectedExperience: JSON.stringify(selection.selectedExperienceIds),
        selectedProjects: JSON.stringify(selection.selectedProjectIds),
        selectedEducation: JSON.stringify(selection.selectedEducationIds),
        selectedSkills: JSON.stringify(selection.selectedSkills),
        tailoredBullets: JSON.stringify(selection.tailoredBullets),
        latexSource,
        headerName: resumeData.header.name,
        headerContact: [
          resumeData.header.email,
          resumeData.header.phone,
          resumeData.header.linkedin,
          resumeData.header.github,
        ]
          .filter(Boolean)
          .join(" | "),
        aiReasoning: selection.reasoning,
      },
      update: {
        selectedExperience: JSON.stringify(selection.selectedExperienceIds),
        selectedProjects: JSON.stringify(selection.selectedProjectIds),
        selectedEducation: JSON.stringify(selection.selectedEducationIds),
        selectedSkills: JSON.stringify(selection.selectedSkills),
        tailoredBullets: JSON.stringify(selection.tailoredBullets),
        latexSource,
        headerName: resumeData.header.name,
        headerContact: [
          resumeData.header.email,
          resumeData.header.phone,
          resumeData.header.linkedin,
          resumeData.header.github,
        ]
          .filter(Boolean)
          .join(" | "),
        aiReasoning: selection.reasoning,
      },
    });

    return NextResponse.json({
      latexSource,
      resumeData,
      reasoning: selection.reasoning,
      selection: {
        experienceCount: selectedExp.length,
        projectCount: selectedProj.length,
        educationCount: selectedEdu.length,
        skillCount: selection.selectedSkills.length,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error("Resume generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate resume" },
      { status: 500 }
    );
  }
}

// GET — fetch existing tailored resume for a job
export async function GET(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const { searchParams } = new URL(req.url);
  const jobId = searchParams.get("jobId");
  if (!jobId) {
    return NextResponse.json({ error: "Missing jobId" }, { status: 400 });
  }

  const tailored = await prisma.tailoredResume.findUnique({
    where: {
      userId_jobId: {
        userId: authResult.userId,
        jobId,
      },
    },
  });

  if (!tailored) {
    return NextResponse.json(null);
  }

  return NextResponse.json(tailored);
}
