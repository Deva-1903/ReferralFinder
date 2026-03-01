import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth-helpers";
import { generateSearchActions } from "@/lib/search-actions";
import { z } from "zod";

const schema = z.object({
  company: z.string().min(1),
  role: z.string().min(1),
  teamKeywords: z.array(z.string()).optional(),
  location: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  try {
    const body = await req.json();
    const data = schema.parse(body);

    const actions = generateSearchActions(
      data.company,
      data.role,
      data.teamKeywords || [],
      data.location || ""
    );

    return NextResponse.json(actions);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Failed to generate search actions" },
      { status: 500 }
    );
  }
}
