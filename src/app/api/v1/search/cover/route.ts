import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { rateLimit, requireApiSession } from "@/lib/api-auth";
import { lookupSearchHitCover } from "@/modules/providers/musicbrainz";

const querySchema = z.object({
  type: z.enum(["recording", "release", "artist"]),
  id: z.string().trim().min(1).max(80),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiSession(request);
  if (!auth.session) {
    return auth.unauthorized;
  }
  if (!rateLimit(`cover:${auth.session.user.id}`, 40, 60_000)) {
    return NextResponse.json(
      fail(
        {
          code: "RATE_LIMITING",
          message: "Muitas capas pedidas. Espere um minuto e tente de novo.",
          diagnosticId: auth.requestId,
        },
        auth.requestId,
      ),
      { status: 429 },
    );
  }

  const parsed = querySchema.safeParse({
    type: request.nextUrl.searchParams.get("type"),
    id: request.nextUrl.searchParams.get("id"),
  });
  if (!parsed.success) {
    return NextResponse.json(
      fail(
        {
          code: "VALIDATION",
          message: "Informe o tipo e o identificador para buscar a capa.",
          diagnosticId: auth.requestId,
        },
        auth.requestId,
      ),
      { status: 400 },
    );
  }

  try {
    const artworkUrl = await lookupSearchHitCover(parsed.data.type, parsed.data.id);
    return NextResponse.json(ok({ artworkUrl }, auth.requestId));
  } catch (error) {
    return NextResponse.json(
      fail(
        {
          code: "PROVIDER_API",
          message: error instanceof Error ? error.message : "Não foi possível buscar a capa.",
          diagnosticId: auth.requestId,
        },
        auth.requestId,
      ),
      { status: 502 },
    );
  }
}
