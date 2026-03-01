import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export async function POST() {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  // Find all referrers with due reminders for this user
  const referrers = await prisma.referrer.findMany({
    where: {
      job: { userId: authResult.userId },
      reminderAt: { lte: new Date() },
      status: { in: ["requested", "accepted"] },
    },
    include: { job: true },
  });

  return NextResponse.json({
    dueReminders: referrers.map((r) => ({
      id: r.id,
      firstName: r.firstName,
      lastName: r.lastName,
      company: r.company,
      roleTitle: r.roleTitle,
      status: r.status,
      reminderAt: r.reminderAt,
      jobId: r.jobId,
      jobRole: r.job.role,
      jobCompany: r.job.companyName,
    })),
  });
}
