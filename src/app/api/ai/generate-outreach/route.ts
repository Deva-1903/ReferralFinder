import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { generateOutreachMessages, detectCringe } from "@/lib/ai/generate-outreach";
import { z } from "zod";

const schema = z.object({
  referrerId: z.string(),
});

export async function POST(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  try {
    const body = await req.json();
    const { referrerId } = schema.parse(body);

    const referrer = await prisma.referrer.findUnique({
      where: { id: referrerId },
      include: { job: true },
    });

    if (!referrer || referrer.job.userId !== authResult.userId) {
      return NextResponse.json({ error: "Referrer not found" }, { status: 404 });
    }

    const profile = await prisma.studentProfile.findUnique({
      where: { userId: authResult.userId },
    });

    const outreach = await generateOutreachMessages({
      userHighlights: profile?.highlights || "",
      jobCompany: referrer.job.companyName,
      jobRole: referrer.job.role,
      referrerFirstName: referrer.firstName,
      referrerRole: referrer.roleTitle,
    });

    // Run cringe detector on each message
    const cringeResults = {
      connectionRequest: detectCringe(outreach.connectionRequest, 300),
      afterAccept: detectCringe(outreach.afterAccept, 500),
      followUp: detectCringe(outreach.followUp, 500),
      coldEmail: detectCringe(outreach.coldEmailBody, 1000),
    };

    // Delete old messages for this referrer
    await prisma.outreachMessage.deleteMany({
      where: { referrerId },
    });

    // Save new messages
    const messages = await prisma.$transaction([
      prisma.outreachMessage.create({
        data: {
          referrerId,
          type: "connection_request",
          content: outreach.connectionRequest,
          cringeFlags: JSON.stringify(cringeResults.connectionRequest),
        },
      }),
      prisma.outreachMessage.create({
        data: {
          referrerId,
          type: "after_accept",
          content: outreach.afterAccept,
          cringeFlags: JSON.stringify(cringeResults.afterAccept),
        },
      }),
      prisma.outreachMessage.create({
        data: {
          referrerId,
          type: "follow_up",
          content: outreach.followUp,
          cringeFlags: JSON.stringify(cringeResults.followUp),
        },
      }),
      prisma.outreachMessage.create({
        data: {
          referrerId,
          type: "cold_email",
          subject: outreach.coldEmailSubject,
          content: outreach.coldEmailBody,
          cringeFlags: JSON.stringify(cringeResults.coldEmail),
        },
      }),
    ]);

    // Mark outreach ready in job pack
    await prisma.jobPack.upsert({
      where: { jobId: referrer.jobId },
      update: { outreachReady: true },
      create: { jobId: referrer.jobId, outreachReady: true },
    });

    return NextResponse.json({ messages, cringeResults });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error("Outreach generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate outreach" },
      { status: 500 }
    );
  }
}
