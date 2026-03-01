import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

/**
 * Get the authenticated user's ID or return a 401 response.
 * Also verifies the user still exists in the DB (handles stale sessions after DB reset).
 */
export async function requireUserId(): Promise<
  | { userId: string; error?: never }
  | { userId?: never; error: NextResponse }
> {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  // Verify user still exists (handles stale sessions after DB reset)
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true },
  });
  if (!user) {
    return {
      error: NextResponse.json(
        { error: "Session expired. Please sign out and sign back in." },
        { status: 401 }
      ),
    };
  }

  return { userId: session.user.id };
}

/**
 * Helper for API handlers that need auth.
 */
export async function withAuth<T>(
  handler: (userId: string) => Promise<T>
): Promise<T | NextResponse> {
  const result = await requireUserId();
  if (result.error) return result.error;
  return handler(result.userId);
}
