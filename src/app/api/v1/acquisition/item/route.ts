import { NextRequest, NextResponse } from "next/server";
import { fail, ok } from "@/lib/api";
import { requireApiSession } from "@/lib/api-auth";
import { lookupInternetArchiveItem } from "@/modules/providers/internet-archive";

export async function GET(request: NextRequest) {
  const auth = await requireApiSession(request);
  if (!auth.session) {
    return auth.unauthorized;
  }
  const identifier = request.nextUrl.searchParams.get("id");
  if (!identifier) {
    return NextResponse.json(
      fail(
        {
          code: "VALIDATION",
          message: "Provide an Internet Archive identifier.",
          diagnosticId: auth.requestId,
        },
        auth.requestId,
      ),
      { status: 400 },
    );
  }

  try {
    const item = await lookupInternetArchiveItem(identifier);
    return NextResponse.json(ok(item, auth.requestId));
  } catch (error) {
    return NextResponse.json(
      fail(
        {
          code: "PROVIDER_API",
          message: error instanceof Error ? error.message : "Lookup failed.",
          diagnosticId: auth.requestId,
        },
        auth.requestId,
      ),
      { status: 502 },
    );
  }
}
