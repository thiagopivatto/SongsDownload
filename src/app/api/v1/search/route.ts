import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { rateLimit, requireApiSession } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { searchMusicBrainz } from "@/modules/providers/musicbrainz";

const querySchema = z.object({
  q: z.string().trim().min(1).max(200),
  type: z.enum(["recording", "release", "artist"]).default("recording"),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiSession(request);
  if (!auth.session) {
    return auth.unauthorized;
  }
  if (!rateLimit(`search:${auth.session.user.id}`, 30, 60_000)) {
    return NextResponse.json(
      fail(
        {
          code: "RATE_LIMITING",
          message: "Muitas buscas. Espere um minuto.",
          diagnosticId: auth.requestId,
        },
        auth.requestId,
      ),
      { status: 429 },
    );
  }

  const parsed = querySchema.safeParse({
    q: request.nextUrl.searchParams.get("q"),
    type: request.nextUrl.searchParams.get("type") ?? "recording",
  });

  if (!parsed.success) {
    return NextResponse.json(
      fail(
        {
          code: "VALIDATION",
          message: "Digite o nome da música, do artista ou do álbum.",
          diagnosticId: auth.requestId,
        },
        auth.requestId,
      ),
      { status: 400 },
    );
  }

  try {
    const hits = await searchMusicBrainz(parsed.data.q, parsed.data.type);
    await prisma.searchHistory.create({
      data: {
        userId: auth.session.user.id,
        query: parsed.data.q,
      },
    });
    return NextResponse.json(ok({ hits, provider: "musicbrainz" }, auth.requestId));
  } catch (error) {
    return NextResponse.json(
      fail(
        {
          code: "PROVIDER_API",
          message: error instanceof Error ? error.message : "O catálogo está ocupado. Espere alguns segundos e busque de novo.",
          diagnosticId: auth.requestId,
          resolution: "Retry after a short wait. MusicBrainz allows about one request per second.",
        },
        auth.requestId,
      ),
      { status: 502 },
    );
  }
}
