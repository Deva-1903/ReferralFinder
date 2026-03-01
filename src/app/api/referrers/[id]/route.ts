import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { classifyReferrer } from "@/lib/ranking";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const { id } = await params;
  const referrer = await prisma.referrer.findUnique({
    where: { id },
    include: { outreachMessages: true, job: true },
  });

  if (!referrer || referrer.job.userId !== authResult.userId) {
    return NextResponse.json({ error: "Referrer not found" }, { status: 404 });
  }

  return NextResponse.json(referrer);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const { id } = await params;
  const referrer = await prisma.referrer.findUnique({
    where: { id },
    include: { job: true },
  });

  if (!referrer || referrer.job.userId !== authResult.userId) {
    return NextResponse.json({ error: "Referrer not found" }, { status: 404 });
  }

  const body = await req.json();

  // If status changed, set reminder
  if (body.status && body.status !== referrer.status) {
    const now = new Date();
    if (body.status === "requested") {
      body.reminderAt = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
      body.lastContactAt = now;
    } else if (body.status === "accepted") {
      body.reminderAt = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);
    } else if (["replied", "referred"].includes(body.status)) {
      body.reminderAt = null;
    }
  }

  // If role/company changed, re-rank
  if (body.roleTitle || body.company) {
    const teamKeywords = JSON.parse(referrer.job.teamKeywords || "[]");
    const ranking = classifyReferrer(
      {
        roleTitle: body.roleTitle || referrer.roleTitle,
        company: body.company || referrer.company,
        profileUrl: referrer.profileUrl,
      },
      referrer.job.companyName,
      referrer.job.role,
      teamKeywords,
      referrer.job.location
    );
    body.category = ranking.category;
    body.rankScore = ranking.rankScore;
    body.badges = JSON.stringify(ranking.badges);
  }

  const updated = await prisma.referrer.update({
    where: { id },
    data: body,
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
  const referrer = await prisma.referrer.findUnique({
    where: { id },
    include: { job: true },
  });

  if (!referrer || referrer.job.userId !== authResult.userId) {
    return NextResponse.json({ error: "Referrer not found" }, { status: 404 });
  }

  await prisma.referrer.delete({ where: { id } });

  return NextResponse.json({ deleted: true });
}
