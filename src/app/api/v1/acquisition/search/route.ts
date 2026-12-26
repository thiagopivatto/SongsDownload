import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { rateLimit, requireApiSession } from "@/lib/api-auth";
import { findDownloadableFiles } from "@/modules/acquisition/resolve";

const querySchema = z.object({
  q: z.string().trim().min(1).max(200),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiSession(request);
  if (!auth.session) {
    return auth.unauthorized;
  }
  if (!rateLimit(`acq:${auth.session.user.id}`, 20, 60_000)) {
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

  const parsed = querySchema.safeParse({ q: request.nextUrl.searchParams.get("q") });
  if (!parsed.success) {
    return NextResponse.json(
      fail(
        {
          code: "VALIDATION",
          message: "Digite o nome da música ou do artista.",
          diagnosticId: auth.requestId,
        },
        auth.requestId,
      ),
      { status: 400 },
    );
  }

  try {
    const files = await findDownloadableFiles(parsed.data.q, 8);
    return NextResponse.json(
      ok(
        {
          query: parsed.data.q,
          sources: [
            {
              provider: "downloadable",
              configured: true,
              results: files.map((file) => ({
                id: file.id,
                title: file.title,
                artist: file.artist,
                licenseUrl: null,
                acquisitionState: "AVAILABLE",
                downloadAllowed: true,
                downloadUrl: file.downloadUrl,
                fileName: file.fileName,
                artworkUrl: file.artworkUrl,
              })),
            },
          ],
          streamingCatalogsDownloadable: false,
        },
        auth.requestId,
      ),
    );
  } catch (error) {
    return NextResponse.json(
      fail(
        {
          code: "PROVIDER_API",
          message: error instanceof Error ? error.message : "A busca de arquivos falhou.",
          diagnosticId: auth.requestId,
        },
        auth.requestId,
      ),
      { status: 502 },
    );
  }
}
