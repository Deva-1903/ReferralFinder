import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth-helpers";
import { extractJobFields } from "@/lib/ai/extract-job";
import { z } from "zod";

const schema = z.object({
  url: z.string().min(1),
  rawText: z.string().min(10, "Job description must be at least 10 characters"),
});

export async function POST(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  try {
    const body = await req.json();
    const { url, rawText } = schema.parse(body);

    const extracted = await extractJobFields(url, rawText);

    return NextResponse.json(extracted);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error("Extraction error:", error);
    return NextResponse.json(
      { error: "Failed to extract job fields" },
      { status: 500 }
    );
  }
}
