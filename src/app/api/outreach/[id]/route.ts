import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { detectCringe } from "@/lib/ai/generate-outreach";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const { id } = await params;
  const message = await prisma.outreachMessage.findUnique({
    where: { id },
    include: { referrer: { include: { job: true } } },
  });

  if (!message || message.referrer.job.userId !== authResult.userId) {
    return NextResponse.json({ error: "Message not found" }, { status: 404 });
  }

  const body = await req.json();

  // Re-run cringe detector on edited content
  let cringeFlags = message.cringeFlags;
  if (body.content) {
    const maxLen =
      message.type === "connection_request"
        ? 300
        : message.type === "cold_email"
          ? 1000
          : 500;
    const flags = detectCringe(body.content, maxLen);
    cringeFlags = JSON.stringify(flags);
  }

  const updated = await prisma.outreachMessage.update({
    where: { id },
    data: {
      content: body.content ?? message.content,
      subject: body.subject ?? message.subject,
      isEdited: true,
      cringeFlags,
    },
  });

  return NextResponse.json(updated);
}
