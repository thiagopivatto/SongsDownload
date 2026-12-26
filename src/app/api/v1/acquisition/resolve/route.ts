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
  if (!rateLimit(`resolve:${auth.session.user.id}`, 40, 60_000)) {
    return NextResponse.json(
      fail(
        {
          code: "RATE_LIMITING",
          message: "Muitos downloads pedidos. Espere um minuto.",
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
    const files = await findDownloadableFiles(parsed.data.q, 5);
    return NextResponse.json(ok({ files, available: files.length > 0 }, auth.requestId));
  } catch (error) {
    return NextResponse.json(
      fail(
        {
          code: "PROVIDER_API",
          message: error instanceof Error ? error.message : "Não foi possível procurar o arquivo.",
          diagnosticId: auth.requestId,
        },
        auth.requestId,
      ),
      { status: 502 },
    );
  }
}
