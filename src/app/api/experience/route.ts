import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

// GET — all experience items for user
export async function GET() {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const items = await prisma.experienceItem.findMany({
    where: { userId: authResult.userId },
    orderBy: { order: "asc" },
  });
  return NextResponse.json(items);
}

const createSchema = z.object({
  company: z.string().min(1),
  role: z.string().min(1),
  location: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  bullets: z.array(z.string()).optional(),
  order: z.number().optional(),
});

// POST — manually add experience item
export async function POST(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const body = await req.json();
  const data = createSchema.parse(body);

  const item = await prisma.experienceItem.create({
    data: {
      userId: authResult.userId,
      company: data.company,
      role: data.role,
      location: data.location || "",
      startDate: data.startDate || "",
      endDate: data.endDate || "",
      bullets: JSON.stringify(data.bullets || []),
      order: data.order ?? 0,
    },
  });

  return NextResponse.json(item, { status: 201 });
}

const updateSchema = z.object({
  id: z.string(),
  company: z.string().optional(),
  role: z.string().optional(),
  location: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  bullets: z.array(z.string()).optional(),
  order: z.number().optional(),
});

// PUT — update experience item
export async function PUT(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const body = await req.json();
  const data = updateSchema.parse(body);

  const existing = await prisma.experienceItem.findUnique({ where: { id: data.id } });
  if (!existing || existing.userId !== authResult.userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updateData: Record<string, unknown> = {};
  if (data.company !== undefined) updateData.company = data.company;
  if (data.role !== undefined) updateData.role = data.role;
  if (data.location !== undefined) updateData.location = data.location;
  if (data.startDate !== undefined) updateData.startDate = data.startDate;
  if (data.endDate !== undefined) updateData.endDate = data.endDate;
  if (data.bullets !== undefined) updateData.bullets = JSON.stringify(data.bullets);
  if (data.order !== undefined) updateData.order = data.order;

  const item = await prisma.experienceItem.update({
    where: { id: data.id },
    data: updateData,
  });

  return NextResponse.json(item);
}

// DELETE — remove experience item
export async function DELETE(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing ID" }, { status: 400 });

  const existing = await prisma.experienceItem.findUnique({ where: { id } });
  if (!existing || existing.userId !== authResult.userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.experienceItem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
