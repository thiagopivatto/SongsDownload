import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { rateLimit, requireApiSession } from "@/lib/api-auth";
import { findDownloadableFiles } from "@/modules/acquisition/resolve";

const bodySchema = z.object({
  queries: z.array(z.string().trim().min(1).max(200)).min(1).max(25),
});

export async function POST(request: NextRequest) {
  const auth = await requireApiSession(request);
  if (!auth.session) {
    return auth.unauthorized;
  }
  if (!rateLimit(`resolve-batch:${auth.session.user.id}`, 8, 60_000)) {
    return NextResponse.json(
      fail(
        {
          code: "RATE_LIMITING",
          message: "Muitos lotes pedidos. Espere um minuto.",
          diagnosticId: auth.requestId,
        },
        auth.requestId,
      ),
      { status: 429 },
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      fail(
        {
          code: "VALIDATION",
          message: "Envie até 25 músicas por lote.",
          diagnosticId: auth.requestId,
        },
        auth.requestId,
      ),
      { status: 400 },
    );
  }

  try {
    const results = [];
    for (const query of parsed.data.queries) {
      const files = await findDownloadableFiles(query, 1);
      results.push({
        query,
        file: files[0] ?? null,
      });
    }
    return NextResponse.json(
      ok(
        {
          results,
          available: results.filter((item) => item.file).length,
        },
        auth.requestId,
      ),
    );
  } catch (error) {
    return NextResponse.json(
      fail(
        {
          code: "PROVIDER_API",
          message: error instanceof Error ? error.message : "Não foi possível montar o lote.",
          diagnosticId: auth.requestId,
        },
        auth.requestId,
      ),
      { status: 502 },
    );
  }
}
