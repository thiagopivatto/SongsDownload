import { getEnv, isProviderConfigured } from "@/lib/env";
import type { NormalizedRelease, NormalizedTrack } from "@/types/catalog";

type SpotifyToken = { accessToken: string; expiresAt: number };
let cachedToken: SpotifyToken | null = null;

async function getSpotifyToken(): Promise<string> {
  if (!isProviderConfigured("spotify")) {
    throw new Error("Spotify is awaiting client credentials.");
  }
  if (cachedToken && cachedToken.expiresAt > Date.now() + 30_000) {
    return cachedToken.accessToken;
  }
  const env = getEnv();
  const credentials = Buffer.from(
    `${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`,
  ).toString("base64");
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Spotify token request failed with status ${response.status}.`);
  }
  const payload = (await response.json()) as { access_token: string; expires_in: number };
  cachedToken = {
    accessToken: payload.access_token,
    expiresAt: Date.now() + payload.expires_in * 1000,
  };
  return cachedToken.accessToken;
}

async function spotifyGet(path: string): Promise<unknown> {
  const token = await getSpotifyToken();
  const response = await fetch(`https://api.spotify.com/v1${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Spotify request failed with status ${response.status}.`);
  }
  return response.json();
}

function mapTrack(item: Record<string, unknown>, albumTitle: string | null): NormalizedTrack {
  const album = (item.album as Record<string, unknown> | undefined) ?? {};
  const artists = ((item.artists as Array<{ name?: string }> | undefined) ?? []).map((artist) => ({
    name: artist.name ?? "Unknown artist",
    role: "primary" as const,
  }));
  const images = (album.images as Array<{ url?: string }> | undefined) ?? [];
  return {
    title: String(item.name ?? "Untitled track"),
    artists,
    albumTitle: albumTitle ?? (typeof album.name === "string" ? album.name : null),
    albumArtist: artists[0]?.name ?? null,
    durationMs: typeof item.duration_ms === "number" ? item.duration_ms : null,
    trackNumber: typeof item.track_number === "number" ? item.track_number : null,
    discNumber: typeof item.disc_number === "number" ? item.disc_number : null,
    year: null,
    releaseDate: typeof album.release_date === "string" ? album.release_date : null,
    isrc:
      typeof (item.external_ids as { isrc?: string } | undefined)?.isrc === "string"
        ? ((item.external_ids as { isrc?: string }).isrc ?? null)
        : null,
    recordingId: typeof item.id === "string" ? item.id : null,
    releaseId: typeof album.id === "string" ? album.id : null,
    version: null,
    explicit: typeof item.explicit === "boolean" ? item.explicit : null,
    artworkUrl: images[0]?.url ?? null,
    provider: "spotify",
    acquisitionState: "NOT_AVAILABLE",
  };
}

export async function lookupSpotifyTrack(id: string): Promise<NormalizedTrack> {
  const payload = (await spotifyGet(`/tracks/${id}`)) as Record<string, unknown>;
  return mapTrack(payload, null);
}

export async function lookupSpotifyAlbum(id: string): Promise<NormalizedRelease> {
  const payload = (await spotifyGet(`/albums/${id}`)) as Record<string, unknown>;
  const tracksPayload = (payload.tracks as { items?: Array<Record<string, unknown>> } | undefined)
    ?.items ?? [];
  const artists = ((payload.artists as Array<{ name?: string; id?: string }> | undefined) ?? []);
  const images = (payload.images as Array<{ url?: string }> | undefined) ?? [];
  return {
    id,
    title: String(payload.name ?? "Untitled album"),
    artist: artists[0]?.name ?? null,
    artistId: artists[0]?.id ?? null,
    date: typeof payload.release_date === "string" ? payload.release_date : null,
    year: typeof payload.release_date === "string" ? Number(payload.release_date.slice(0, 4)) : null,
    country: null,
    barcode:
      typeof (payload.external_ids as { upc?: string } | undefined)?.upc === "string"
        ? ((payload.external_ids as { upc?: string }).upc ?? null)
        : null,
    albumType: typeof payload.album_type === "string" ? payload.album_type : null,
    artworkUrl: images[0]?.url ?? null,
    tracks: tracksPayload.map((track) => mapTrack({ ...track, album: payload }, String(payload.name ?? ""))),
    provider: "spotify",
  };
}
