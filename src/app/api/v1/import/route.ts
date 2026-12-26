import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { rateLimit, requireApiSession } from "@/lib/api-auth";
import { importCollection } from "@/modules/collections/import-service";
import { parseCatalogUrl } from "@/modules/collections/url-parser";

const bodySchema = z.object({
  input: z.string().trim().min(1).max(500),
  type: z.enum(["recording", "release", "artist", "playlist", "archive_item"]).optional(),
  provider: z
    .enum([
      "musicbrainz",
      "spotify",
      "youtube",
      "deezer",
      "tidal",
      "apple_music",
      "discogs",
      "jamendo",
      "internet_archive",
    ])
    .optional(),
  id: z.string().trim().min(1).max(200).optional(),
});

export async function POST(request: NextRequest) {
  const auth = await requireApiSession(request);
  if (!auth.session) {
    return auth.unauthorized;
  }
  if (!rateLimit(`import:${auth.session.user.id}`, 20, 60_000)) {
    return NextResponse.json(
      fail(
        {
          code: "RATE_LIMITING",
          message: "Too many import requests. Wait a minute and retry.",
          diagnosticId: auth.requestId,
        },
        auth.requestId,
      ),
      { status: 429 },
    );
  }

  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      fail(
        {
          code: "VALIDATION",
          message: "Provide a catalog URL, MusicBrainz ID, or provider identifier.",
          diagnosticId: auth.requestId,
        },
        auth.requestId,
      ),
      { status: 400 },
    );
  }

  try {
    const preview = await importCollection(auth.session.user.id, parsed.data);
    return NextResponse.json(ok(preview, auth.requestId));
  } catch (error) {
    return NextResponse.json(
      fail(
        {
          code: "PROVIDER_API",
          message: error instanceof Error ? error.message : "Import failed.",
          diagnosticId: auth.requestId,
          resolution: "Check the URL, provider credentials, and MusicBrainz rate limits.",
        },
        auth.requestId,
      ),
      { status: 502 },
    );
  }
}

export async function GET(request: NextRequest) {
  const auth = await requireApiSession(request);
  if (!auth.session) {
    return auth.unauthorized;
  }
  const input = request.nextUrl.searchParams.get("input") ?? "";
  const parsed = parseCatalogUrl(input);
  if (!parsed) {
    return NextResponse.json(
      fail(
        {
          code: "VALIDATION",
          message: "The input is not a supported catalog URL or identifier.",
          diagnosticId: auth.requestId,
        },
        auth.requestId,
      ),
      { status: 400 },
    );
  }
  return NextResponse.json(ok(parsed, auth.requestId));
}
