import { getEnv } from "@/lib/env";
import { coverArtUrl } from "@/modules/providers/coverartarchive";
import type {
  NormalizedArtist,
  NormalizedRelease,
  NormalizedTrack,
} from "@/types/catalog";

const MUSICBRAINZ_BASE = "https://musicbrainz.org/ws/2";

export type MusicBrainzSearchType = "recording" | "release" | "artist";

export type NormalizedSearchHit = {
  id: string;
  type: MusicBrainzSearchType;
  title: string;
  artist: string | null;
  album: string | null;
  year: string | null;
  isrc: string | null;
  score: number | null;
  provider: "musicbrainz";
  acquisitionState: "NOT_CHECKED";
  artworkUrl: string | null;
};

function coverUrl(releaseId?: string | null) {
  return coverArtUrl("release", releaseId);
}

type MusicBrainzArtistCredit = {
  name?: string;
  joinphrase?: string;
  artist?: { id?: string; name?: string; "sort-name"?: string };
};

type MusicBrainzRecording = {
  id: string;
  title?: string;
  score?: number;
  length?: number;
  disambiguation?: string;
  isrcs?: string[];
  "artist-credit"?: MusicBrainzArtistCredit[];
  releases?: Array<{ id?: string; title?: string; date?: string }>;
};

type MusicBrainzRelease = {
  id: string;
  title?: string;
  score?: number;
  date?: string;
  country?: string;
  barcode?: string;
  status?: string;
  "artist-credit"?: MusicBrainzArtistCredit[];
  "release-group"?: { "primary-type"?: string };
  media?: Array<{
    position?: number;
    tracks?: Array<{
      position?: number;
      number?: string;
      title?: string;
      length?: number;
      recording?: MusicBrainzRecording;
      "artist-credit"?: MusicBrainzArtistCredit[];
    }>;
  }>;
};

type MusicBrainzArtist = {
  id: string;
  name?: string;
  score?: number;
  country?: string;
  "sort-name"?: string;
};

type MusicBrainzReleaseGroup = {
  id: string;
  title?: string;
  "primary-type"?: string;
  "first-release-date"?: string;
};

let lastRequestAt = 0;

async function throttle() {
  const wait = 1100 - (Date.now() - lastRequestAt);
  if (wait > 0) {
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
  lastRequestAt = Date.now();
}

function artistName(credits?: MusicBrainzArtistCredit[]): string | null {
  if (!credits?.length) {
    return null;
  }
  return credits
    .map((credit) => credit.name ?? credit.artist?.name)
    .filter(Boolean)
    .join(", ");
}

function yearFromDate(date?: string | null): number | null {
  if (!date) {
    return null;
  }
  const year = Number(date.slice(0, 4));
  return Number.isFinite(year) ? year : null;
}

async function musicBrainzFetch(path: string, attempt = 0): Promise<unknown> {
  await throttle();
  const env = getEnv();
  const contact = env.MUSICBRAINZ_CONTACT ? ` ( ${env.MUSICBRAINZ_CONTACT} )` : "";
  const response = await fetch(`${MUSICBRAINZ_BASE}${path}`, {
    headers: {
      Accept: "application/json",
      "User-Agent": `${env.MUSICBRAINZ_USER_AGENT}${contact}`,
    },
    cache: "no-store",
  });

  if (response.status === 503 && attempt < 3) {
    await new Promise((resolve) => setTimeout(resolve, 1500 * (attempt + 1)));
    return musicBrainzFetch(path, attempt + 1);
  }
  if (response.status === 503) {
    throw new Error("O catálogo está ocupado. Espere alguns segundos e busque de novo.");
  }
  if (response.status === 404) {
    throw new Error("MusicBrainz could not find that identifier.");
  }
  if (!response.ok) {
    throw new Error(`MusicBrainz request failed with status ${response.status}.`);
  }
  return response.json();
}

function toTrack(
  recording: MusicBrainzRecording,
  extras: Partial<NormalizedTrack> = {},
): NormalizedTrack {
  const credits = recording["artist-credit"] ?? [];
  return {
    title: recording.title ?? extras.title ?? "Untitled recording",
    artists: credits.map((credit) => ({
      name: credit.name ?? credit.artist?.name ?? "Unknown artist",
      musicbrainzId: credit.artist?.id ?? null,
      role: "primary",
    })),
    albumTitle: extras.albumTitle ?? recording.releases?.[0]?.title ?? null,
    albumArtist: extras.albumArtist ?? artistName(credits),
    durationMs: recording.length ?? extras.durationMs ?? null,
    trackNumber: extras.trackNumber ?? null,
    discNumber: extras.discNumber ?? null,
    year: extras.year ?? yearFromDate(recording.releases?.[0]?.date),
    releaseDate: extras.releaseDate ?? recording.releases?.[0]?.date ?? null,
    isrc: recording.isrcs?.[0] ?? extras.isrc ?? null,
    recordingId: recording.id,
    releaseId: extras.releaseId ?? recording.releases?.[0]?.id ?? null,
    version: recording.disambiguation || extras.version || null,
    explicit: null,
    artworkUrl: extras.artworkUrl ?? null,
    provider: "musicbrainz",
    acquisitionState: "NOT_CHECKED",
  };
}

export function buildMusicBrainzQuery(query: string, type: MusicBrainzSearchType) {
  const cleaned = query
    .trim()
    .replace(/[+\-&|!(){}[\]^"~*?:\\/]/g, " ")
    .replace(/\s+/g, " ");
  const parts = cleaned.split(" ").filter(Boolean);
  if (type === "artist") {
    return cleaned;
  }
  if (parts.length < 2) {
    const titleField = type === "release" ? "release" : "recording";
    return `(artist:(${cleaned})^4 OR ${titleField}:(${cleaned}))`;
  }

  const first = parts[0];
  const last = parts[parts.length - 1];
  const withoutFirst = parts.slice(1).join(" ");
  const withoutLast = parts.slice(0, -1).join(" ");
  const titleField = type === "release" ? "release" : "recording";

  return [
    `(artist:(${withoutLast}) AND ${titleField}:(${last}))`,
    `(artist:(${withoutFirst}) AND ${titleField}:(${first}))`,
    `(${cleaned})`,
  ].join(" OR ");
}

function normalizeSearchText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function rankSearchHits(hits: NormalizedSearchHit[], query: string) {
  const needle = normalizeSearchText(query);
  return [...hits].sort((left, right) => rankHit(right, needle) - rankHit(left, needle));
}

function rankHit(hit: NormalizedSearchHit, needle: string) {
  const artist = normalizeSearchText(hit.artist ?? "");
  const title = normalizeSearchText(hit.title);
  let score = hit.score ?? 0;
  if (artist === needle) score += 500;
  else if (artist.includes(needle)) score += 200;
  if (title === needle) score += 80;
  return score;
}

function hitMatchesQuery(hit: NormalizedSearchHit, query: string) {
  const tokens = normalizeSearchText(query)
    .split(" ")
    .filter((token) => token.length > 1);
  if (!tokens.length) {
    return false;
  }
  const haystack = normalizeSearchText(`${hit.title} ${hit.artist ?? ""} ${hit.album ?? ""}`);
  return tokens.every((token) => haystack.includes(token));
}

function refineSearchHits(hits: NormalizedSearchHit[], query: string) {
  return rankSearchHits(hits.filter((hit) => hitMatchesQuery(hit, query)), query);
}

export async function searchMusicBrainz(
  query: string,
  type: MusicBrainzSearchType,
  limit = 10,
): Promise<NormalizedSearchHit[]> {
  const params = new URLSearchParams({
    query: buildMusicBrainzQuery(query, type),
    fmt: "json",
    limit: String(Math.max(limit, 25)),
  });
  const payload = (await musicBrainzFetch(`/${type}?${params.toString()}`)) as Record<
    string,
    unknown
  >;

  if (type === "recording") {
    const recordings = (payload.recordings as MusicBrainzRecording[] | undefined) ?? [];
    return refineSearchHits(recordings.map((item) => ({
      id: item.id,
      type,
      title: item.title ?? "Untitled recording",
      artist: artistName(item["artist-credit"]),
      album: item.releases?.[0]?.title ?? null,
      year: item.releases?.[0]?.date?.slice(0, 4) ?? null,
      isrc: item.isrcs?.[0] ?? null,
      score: item.score ?? null,
      provider: "musicbrainz",
      acquisitionState: "NOT_CHECKED",
      artworkUrl: coverUrl(item.releases?.[0]?.id),
    })), query).slice(0, limit);
  }

  if (type === "release") {
    const releases = (payload.releases as MusicBrainzRelease[] | undefined) ?? [];
    return refineSearchHits(releases.map((item) => ({
      id: item.id,
      type,
      title: item.title ?? "Untitled release",
      artist: artistName(item["artist-credit"]),
      album: item.title ?? null,
      year: item.date?.slice(0, 4) ?? null,
      isrc: null,
      score: item.score ?? null,
      provider: "musicbrainz",
      acquisitionState: "NOT_CHECKED",
      artworkUrl: coverUrl(item.id),
    })), query).slice(0, limit);
  }

  const artists = (payload.artists as MusicBrainzArtist[] | undefined) ?? [];
  return refineSearchHits(artists.map((item) => ({
    id: item.id,
    type,
    title: item.name ?? "Unknown artist",
    artist: item.name ?? null,
    album: null,
    year: null,
    isrc: null,
    score: item.score ?? null,
    provider: "musicbrainz",
    acquisitionState: "NOT_CHECKED",
    artworkUrl: null,
  })), query).slice(0, limit);
}

export async function lookupMusicBrainzRecording(id: string): Promise<NormalizedTrack> {
  const payload = (await musicBrainzFetch(
    `/recording/${id}?inc=artists+releases+isrcs&fmt=json`,
  )) as MusicBrainzRecording;
  return toTrack(payload);
}

export async function resolveMusicBrainzReleaseId(id: string): Promise<string> {
  try {
    await musicBrainzFetch(`/release/${id}?fmt=json`);
    return id;
  } catch {
    const payload = (await musicBrainzFetch(
      `/release?release-group=${encodeURIComponent(id)}&limit=1&fmt=json`,
    )) as { releases?: Array<{ id?: string }> };
    const releaseId = payload.releases?.[0]?.id;
    if (!releaseId) {
      throw new Error("MusicBrainz could not find that album.");
    }
    return releaseId;
  }
}

export async function lookupMusicBrainzRelease(id: string): Promise<NormalizedRelease> {
  const releaseId = await resolveMusicBrainzReleaseId(id);
  const payload = (await musicBrainzFetch(
    `/release/${releaseId}?inc=recordings+artist-credits+labels+release-groups+isrcs&fmt=json`,
  )) as MusicBrainzRelease;

  const albumArtist = artistName(payload["artist-credit"]);
  const tracks: NormalizedTrack[] = [];
  for (const medium of payload.media ?? []) {
    for (const track of medium.tracks ?? []) {
      const recording: MusicBrainzRecording = track.recording ?? {
        id: "",
        title: track.title,
        length: track.length,
        "artist-credit": track["artist-credit"] ?? payload["artist-credit"],
      };
      tracks.push(
        toTrack(recording, {
          title: track.title,
          albumTitle: payload.title ?? null,
          albumArtist,
          durationMs: track.length ?? recording.length ?? null,
          trackNumber: track.position ?? (track.number ? Number(track.number) : null),
          discNumber: medium.position ?? 1,
          year: yearFromDate(payload.date),
          releaseDate: payload.date ?? null,
          releaseId: payload.id,
        }),
      );
    }
  }

  return {
    id: payload.id,
    title: payload.title ?? "Untitled release",
    artist: albumArtist,
    artistId: payload["artist-credit"]?.[0]?.artist?.id ?? null,
    date: payload.date ?? null,
    year: yearFromDate(payload.date),
    country: payload.country ?? null,
    barcode: payload.barcode ?? null,
    albumType: payload["release-group"]?.["primary-type"] ?? null,
    artworkUrl: coverArtUrl("release", payload.id),
    tracks,
    provider: "musicbrainz",
  };
}

export async function lookupArtistCover(artistId: string): Promise<string | null> {
  const discography = await browseMusicBrainzArtistReleaseGroups(artistId, 1, 0);
  return coverArtUrl("release-group", discography.groups[0]?.id);
}

export async function lookupSearchHitCover(
  type: MusicBrainzSearchType,
  id: string,
): Promise<string | null> {
  if (type === "release") {
    return coverArtUrl("release", id);
  }
  if (type === "artist") {
    return lookupArtistCover(id);
  }
  const track = await lookupMusicBrainzRecording(id);
  return coverUrl(track.releaseId);
}

export async function lookupMusicBrainzArtist(id: string): Promise<NormalizedArtist> {
  const payload = (await musicBrainzFetch(`/artist/${id}?fmt=json`)) as MusicBrainzArtist;
  return {
    id: payload.id,
    name: payload.name ?? "Unknown artist",
    sortName: payload["sort-name"] ?? null,
    country: payload.country ?? null,
    provider: "musicbrainz",
  };
}

export async function browseMusicBrainzArtistReleases(
  artistId: string,
  limit = 25,
  offset = 0,
): Promise<{ total: number; releases: NormalizedRelease[] }> {
  const params = new URLSearchParams({
    artist: artistId,
    fmt: "json",
    limit: String(limit),
    offset: String(offset),
    type: "album|ep|single",
    status: "official",
  });
  const payload = (await musicBrainzFetch(`/release?${params.toString()}`)) as {
    "release-count"?: number;
    releases?: MusicBrainzRelease[];
  };

  return {
    total: payload["release-count"] ?? payload.releases?.length ?? 0,
    releases: (payload.releases ?? []).map((item) => ({
      id: item.id,
      title: item.title ?? "Untitled release",
      artist: artistName(item["artist-credit"]),
      artistId,
      date: item.date ?? null,
      year: yearFromDate(item.date),
      country: item.country ?? null,
      barcode: item.barcode ?? null,
      albumType: item["release-group"]?.["primary-type"] ?? null,
      artworkUrl: coverArtUrl("release", item.id),
      tracks: [],
      provider: "musicbrainz" as const,
    })),
  };
}

export async function browseMusicBrainzArtistReleaseGroups(
  artistId: string,
  limit = 25,
  offset = 0,
): Promise<{ total: number; groups: Array<{ id: string; title: string; type: string | null; date: string | null }> }> {
  const params = new URLSearchParams({
    artist: artistId,
    fmt: "json",
    limit: String(limit),
    offset: String(offset),
    type: "album|ep|single",
  });
  const payload = (await musicBrainzFetch(`/release-group?${params.toString()}`)) as {
    "release-group-count"?: number;
    "release-groups"?: MusicBrainzReleaseGroup[];
  };

  return {
    total: payload["release-group-count"] ?? payload["release-groups"]?.length ?? 0,
    groups: (payload["release-groups"] ?? []).map((group) => ({
      id: group.id,
      title: group.title ?? "Untitled release group",
      type: group["primary-type"] ?? null,
      date: group["first-release-date"] ?? null,
    })),
  };
}
