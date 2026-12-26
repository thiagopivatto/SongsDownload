import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { rateLimit, requireApiSession } from "@/lib/api-auth";
import { lookupMusicBrainzRelease } from "@/modules/providers/musicbrainz";

const querySchema = z.object({
  id: z.string().trim().min(1).max(80),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiSession(request);
  if (!auth.session) {
    return auth.unauthorized;
  }
  if (!rateLimit(`release:${auth.session.user.id}`, 30, 60_000)) {
    return NextResponse.json(
      fail(
        {
          code: "RATE_LIMITING",
          message: "Muitos álbuns pedidos. Espere um minuto.",
          diagnosticId: auth.requestId,
        },
        auth.requestId,
      ),
      { status: 429 },
    );
  }

  const parsed = querySchema.safeParse({ id: request.nextUrl.searchParams.get("id") });
  if (!parsed.success) {
    return NextResponse.json(
      fail(
        {
          code: "VALIDATION",
          message: "Informe o álbum.",
          diagnosticId: auth.requestId,
        },
        auth.requestId,
      ),
      { status: 400 },
    );
  }

  try {
    const release = await lookupMusicBrainzRelease(parsed.data.id);
    return NextResponse.json(
      ok(
        {
          id: release.id,
          title: release.title,
          artist: release.artist,
          tracks: release.tracks.map((track) => ({
            title: track.title,
            artist: track.artists[0]?.name ?? release.artist,
          })),
        },
        auth.requestId,
      ),
    );
  } catch (error) {
    return NextResponse.json(
      fail(
        {
          code: "PROVIDER_API",
          message: error instanceof Error ? error.message : "Não foi possível abrir o álbum.",
          diagnosticId: auth.requestId,
        },
        auth.requestId,
      ),
      { status: 502 },
    );
  }
}
