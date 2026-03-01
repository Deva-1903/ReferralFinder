import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { normalizeCompanyName, companiesMatch } from "@/lib/normalize";
import { classifyReferrer, selectTopReferrers } from "@/lib/ranking";

export async function GET(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const { searchParams } = new URL(req.url);
  const jobId = searchParams.get("jobId");

  if (!jobId) {
    return NextResponse.json({ error: "jobId required" }, { status: 400 });
  }

  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job || job.userId !== authResult.userId) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  const normalizedCompany = normalizeCompanyName(job.companyName);
  const teamKeywords = JSON.parse(job.teamKeywords || "[]");

  // Find matching contacts
  const contacts = await prisma.contact.findMany({
    where: { userId: authResult.userId },
  });

  // Filter contacts that match the company
  const matchingContacts = contacts.filter((c) =>
    companiesMatch(c.company, job.companyName)
  );

  // Rank them
  const ranked = matchingContacts.map((c) => {
    const ranking = classifyReferrer(
      {
        roleTitle: c.title,
        company: c.company,
        profileUrl: c.linkedinUrl || "",
        tags: JSON.parse(c.tags || "[]"),
      },
      job.companyName,
      job.role,
      teamKeywords,
      job.location
    );

    return {
      contactId: c.id,
      firstName: c.firstName,
      lastName: c.lastName,
      fullName: c.fullName,
      title: c.title,
      company: c.company,
      email: c.email,
      linkedinUrl: c.linkedinUrl,
      ...ranking,
    };
  });

  const top = selectTopReferrers(ranked, 8);

  return NextResponse.json({
    recommendations: top,
    totalMatches: matchingContacts.length,
    totalContacts: contacts.length,
  });
}
