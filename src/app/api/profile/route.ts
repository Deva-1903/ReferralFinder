import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const profile = await prisma.studentProfile.findUnique({
    where: { userId: authResult.userId },
  });

  if (!profile) {
    // Auto-create profile
    const newProfile = await prisma.studentProfile.create({
      data: { userId: authResult.userId },
    });
    return NextResponse.json(newProfile);
  }

  return NextResponse.json(profile);
}

export async function PUT(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const body = await req.json();

  // Serialize arrays
  const updateData: Record<string, unknown> = {};
  const arrayFields = ["preferredLocations", "preferredRoles", "constraints", "skills", "projects"];

  for (const [key, value] of Object.entries(body)) {
    if (arrayFields.includes(key) && Array.isArray(value)) {
      updateData[key] = JSON.stringify(value);
    } else if (key === "graduationDate" || key === "workAuthStart" || key === "workAuthEnd") {
      updateData[key] = value ? new Date(value as string) : null;
    } else {
      updateData[key] = value;
    }
  }

  const profile = await prisma.studentProfile.upsert({
    where: { userId: authResult.userId },
    create: { userId: authResult.userId, ...updateData },
    update: updateData,
  });

  return NextResponse.json(profile);
}
