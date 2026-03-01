import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

export async function GET() {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const items = await prisma.projectItem.findMany({
    where: { userId: authResult.userId },
    orderBy: { order: "asc" },
  });
  return NextResponse.json(items);
}

const createSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  techStack: z.array(z.string()).optional(),
  bullets: z.array(z.string()).optional(),
  url: z.string().optional(),
  order: z.number().optional(),
});

export async function POST(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const body = await req.json();
  const data = createSchema.parse(body);

  const item = await prisma.projectItem.create({
    data: {
      userId: authResult.userId,
      name: data.name,
      description: data.description || "",
      techStack: JSON.stringify(data.techStack || []),
      bullets: JSON.stringify(data.bullets || []),
      url: data.url || null,
      order: data.order ?? 0,
    },
  });

  return NextResponse.json(item, { status: 201 });
}

const updateSchema = z.object({
  id: z.string(),
  name: z.string().optional(),
  description: z.string().optional(),
  techStack: z.array(z.string()).optional(),
  bullets: z.array(z.string()).optional(),
  url: z.string().optional(),
  order: z.number().optional(),
});

export async function PUT(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  const body = await req.json();
  const data = updateSchema.parse(body);

  const existing = await prisma.projectItem.findUnique({ where: { id: data.id } });
  if (!existing || existing.userId !== authResult.userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updateData: Record<string, unknown> = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.techStack !== undefined) updateData.techStack = JSON.stringify(data.techStack);
  if (data.bullets !== undefined) updateData.bullets = JSON.stringify(data.bullets);
  if (data.url !== undefined) updateData.url = data.url;
  if (data.order !== undefined) updateData.order = data.order;

  const item = await prisma.projectItem.update({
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

  const existing = await prisma.projectItem.findUnique({ where: { id } });
  if (!existing || existing.userId !== authResult.userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.projectItem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
