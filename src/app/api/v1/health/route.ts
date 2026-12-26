import { NextResponse } from "next/server";
import { ok, fail, createRequestId } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const requestId = createRequestId();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      ok(
        {
          status: "ok",
          database: "up",
        },
        requestId,
      ),
    );
  } catch {
    return NextResponse.json(
      fail(
        {
          code: "DATABASE_FAILURE",
          message: "Database health check failed.",
          diagnosticId: requestId,
          resolution: "Verify DATABASE_URL and that PostgreSQL is reachable.",
        },
        requestId,
      ),
      { status: 503 },
    );
  }
}
