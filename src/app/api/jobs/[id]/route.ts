import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const { id } = await params;
  const job = await prisma.job.findUnique({
    where: { id },
    include: {
      referrers: {
        include: { outreachMessages: true, contact: true },
        orderBy: { rankScore: "desc" },
      },
      application: true,
      jobPack: true,
      resumeVersions: true,
    },
  });

  if (!job || job.userId !== authResult.userId) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  return NextResponse.json(job);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const { id } = await params;
  const job = await prisma.job.findUnique({ where: { id } });
  if (!job || job.userId !== authResult.userId) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  const body = await req.json();

  // Serialize arrays to JSON strings
  const updateData: Record<string, unknown> = {};
  const arrayFields = ["keywords", "mustHaves", "niceToHaves", "teamKeywords", "scoreReasons", "sponsorshipReasons", "sponsorshipEvidence"];

  for (const [key, value] of Object.entries(body)) {
    if (arrayFields.includes(key) && Array.isArray(value)) {
      updateData[key] = JSON.stringify(value);
    } else {
      updateData[key] = value;
    }
  }

  const updated = await prisma.job.update({
    where: { id },
    data: updateData,
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const { id } = await params;
  const job = await prisma.job.findUnique({ where: { id } });
  if (!job || job.userId !== authResult.userId) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  await prisma.job.delete({ where: { id } });

  return NextResponse.json({ deleted: true });
}
