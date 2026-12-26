import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { createRequestId, fail } from "@/lib/api";

export async function requireApiSession(request: NextRequest) {
  const requestId = createRequestId();
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return {
      session: null,
      requestId,
      unauthorized: NextResponse.json(
        fail(
          {
            code: "AUTHENTICATION",
            message: "Sign in to continue.",
            diagnosticId: requestId,
          },
          requestId,
        ),
        { status: 401 },
      ),
    };
  }

  return { session, requestId, unauthorized: null };
}

const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (current.count >= limit) {
    return false;
  }
  current.count += 1;
  return true;
}
