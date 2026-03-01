import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

export async function GET() {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const items = await prisma.educationItem.findMany({
    where: { userId: authResult.userId },
    orderBy: { order: "asc" },
  });
  return NextResponse.json(items);
}

const createSchema = z.object({
  school: z.string().min(1),
  degree: z.string().min(1),
  field: z.string().optional(),
  gpa: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  highlights: z.array(z.string()).optional(),
  order: z.number().optional(),
});

export async function POST(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const body = await req.json();
  const data = createSchema.parse(body);

  const item = await prisma.educationItem.create({
    data: {
      userId: authResult.userId,
      school: data.school,
      degree: data.degree,
      field: data.field || "",
      gpa: data.gpa || null,
      startDate: data.startDate || "",
      endDate: data.endDate || "",
      highlights: JSON.stringify(data.highlights || []),
      order: data.order ?? 0,
    },
  });

  return NextResponse.json(item, { status: 201 });
}

const updateSchema = z.object({
  id: z.string(),
  school: z.string().optional(),
  degree: z.string().optional(),
  field: z.string().optional(),
  gpa: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  highlights: z.array(z.string()).optional(),
  order: z.number().optional(),
});

export async function PUT(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const body = await req.json();
  const data = updateSchema.parse(body);

  const existing = await prisma.educationItem.findUnique({ where: { id: data.id } });
  if (!existing || existing.userId !== authResult.userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updateData: Record<string, unknown> = {};
  if (data.school !== undefined) updateData.school = data.school;
  if (data.degree !== undefined) updateData.degree = data.degree;
  if (data.field !== undefined) updateData.field = data.field;
  if (data.gpa !== undefined) updateData.gpa = data.gpa;
  if (data.startDate !== undefined) updateData.startDate = data.startDate;
  if (data.endDate !== undefined) updateData.endDate = data.endDate;
  if (data.highlights !== undefined) updateData.highlights = JSON.stringify(data.highlights);
  if (data.order !== undefined) updateData.order = data.order;

  const item = await prisma.educationItem.update({
    where: { id: data.id },
    data: updateData,
  });

  return NextResponse.json(item);
}

export async function DELETE(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing ID" }, { status: 400 });

  const existing = await prisma.educationItem.findUnique({ where: { id } });
  if (!existing || existing.userId !== authResult.userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.educationItem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
