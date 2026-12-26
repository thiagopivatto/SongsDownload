import { prisma } from "@/lib/prisma";
import { isProviderConfigured } from "@/lib/env";
import { fetchCoverArt } from "@/modules/providers/coverartarchive";
import { lookupInternetArchiveItem } from "@/modules/providers/internet-archive";
import {
  browseMusicBrainzArtistReleases,
  lookupMusicBrainzArtist,
  lookupMusicBrainzRecording,
  lookupMusicBrainzRelease,
} from "@/modules/providers/musicbrainz";
import { lookupSpotifyAlbum, lookupSpotifyTrack } from "@/modules/providers/spotify";
import { parseCatalogUrl } from "@/modules/collections/url-parser";
import { toTrackSnapshot } from "@/modules/collections/snapshot";
import type { CollectionType } from "@/generated/prisma/client";
import type { NormalizedTrack, ParsedCatalogUrl, TrackSnapshot } from "@/types/catalog";

export type ImportRequest = {
  input: string;
  type?: "recording" | "release" | "artist" | "playlist" | "archive_item";
  provider?: ParsedCatalogUrl["provider"];
  id?: string;
};

export type ImportPreview = {
  collectionId: string;
  title: string;
  type: CollectionType;
  source: string;
  sourceUrl: string | null;
  artworkUrl: string | null;
  notes: string[];
  items: TrackSnapshot[];
};

function collectionTypeFor(resource: ParsedCatalogUrl["type"]): CollectionType {
  if (resource === "recording") return "track";
  if (resource === "release") return "album";
  if (resource === "artist") return "artist";
  if (resource === "playlist") return "playlist";
  return "url";
}

async function persistCatalog(
  userId: string,
  tracks: NormalizedTrack[],
  album?: {
    title: string;
    artist: string | null;
    year: number | null;
    releaseDate: string | null;
    artworkUrl: string | null;
    releaseId: string | null;
  },
) {
  const artistCache = new Map<string, string>();

  async function artistIdFor(name: string) {
    const existing = artistCache.get(name);
    if (existing) return existing;
    const found = await prisma.artist.findFirst({
      where: { userId, name, deletedAt: null },
    });
    if (found) {
      artistCache.set(name, found.id);
      return found.id;
    }
    const created = await prisma.artist.create({
      data: { userId, name },
    });
    artistCache.set(name, created.id);
    return created.id;
  }

  let albumId: string | null = null;
  if (album) {
    const createdAlbum = await prisma.album.create({
      data: {
        userId,
        title: album.title,
        releaseYear: album.year,
        releaseDate: album.releaseDate ? new Date(album.releaseDate) : null,
      },
    });
    albumId = createdAlbum.id;
    if (album.artist) {
      const albumArtistId = await artistIdFor(album.artist);
      await prisma.albumArtist.create({
        data: { albumId, artistId: albumArtistId },
      });
    }
    if (album.releaseId) {
      await prisma.trackIdentifier.create({
        data: {
          type: "musicbrainz_release",
          value: album.releaseId,
          albumId,
        },
      });
    }
    if (album.artworkUrl) {
      await prisma.artwork.create({
        data: {
          albumId,
          kind: "front",
          url: album.artworkUrl,
          source: "coverartarchive",
        },
      });
    }
  }

  const persisted: Array<{ trackId: string; snapshot: TrackSnapshot }> = [];
  for (const track of tracks) {
    const created = await prisma.track.create({
      data: {
        userId,
        albumId,
        title: track.title,
        durationMs: track.durationMs,
        trackNumber: track.trackNumber,
        discNumber: track.discNumber,
        explicit: track.explicit,
        version: track.version,
      },
    });
    for (const credit of track.artists) {
      const id = await artistIdFor(credit.name);
      await prisma.trackArtist.create({
        data: { trackId: created.id, artistId: id, role: credit.role ?? "primary" },
      });
    }
    if (track.recordingId && track.provider === "musicbrainz") {
      await prisma.trackIdentifier.create({
        data: { type: "musicbrainz_recording", value: track.recordingId, trackId: created.id },
      });
    }
    if (track.isrc) {
      await prisma.trackIdentifier.create({
        data: { type: "isrc", value: track.isrc, trackId: created.id },
      });
    }
    persisted.push({ trackId: created.id, snapshot: toTrackSnapshot(track) });
  }

  return persisted;
}

async function resolveImport(request: ImportRequest): Promise<{
  parsed: ParsedCatalogUrl;
  title: string;
  artworkUrl: string | null;
  notes: string[];
  tracks: NormalizedTrack[];
}> {
  const parsed =
    request.provider && request.id && request.type
      ? {
          provider: request.provider,
          type: request.type,
          id: request.id,
          sourceUrl: request.input,
        }
      : parseCatalogUrl(request.input);

  if (!parsed) {
    throw new Error("Could not identify a supported catalog URL or identifier.");
  }

  if (parsed.provider === "musicbrainz") {
    if (parsed.type === "recording") {
      const track = await lookupMusicBrainzRecording(parsed.id);
      if (track.releaseId) {
        const art = await fetchCoverArt(track.releaseId).catch(() => null);
        track.artworkUrl = art?.frontUrl ?? track.artworkUrl;
      }
      return {
        parsed,
        title: track.title,
        artworkUrl: track.artworkUrl,
        notes: ["Catalog metadata only. Audio availability is a separate check."],
        tracks: [track],
      };
    }

    if (parsed.type === "release") {
      const release = await lookupMusicBrainzRelease(parsed.id);
      const art = await fetchCoverArt(release.id).catch(() => null);
      const artworkUrl = art?.frontUrl ?? release.artworkUrl;
      return {
        parsed,
        title: `${release.artist ?? "Unknown artist"} — ${release.title}`,
        artworkUrl,
        notes: ["Catalog metadata only. Audio availability is a separate check."],
        tracks: release.tracks.map((track) => ({ ...track, artworkUrl })),
      };
    }

    if (parsed.type === "artist") {
      const artist = await lookupMusicBrainzArtist(parsed.id);
      const discography = await browseMusicBrainzArtistReleases(parsed.id, 25, 0);
      const tracks: NormalizedTrack[] = discography.releases.map((release, index) => ({
        title: release.title,
        artists: [{ name: artist.name, musicbrainzId: artist.id, role: "primary" }],
        albumTitle: release.title,
        albumArtist: artist.name,
        durationMs: null,
        trackNumber: index + 1,
        discNumber: 1,
        year: release.year,
        releaseDate: release.date,
        isrc: null,
        recordingId: release.id,
        releaseId: release.id,
        version: release.albumType,
        explicit: null,
        artworkUrl: release.artworkUrl,
        provider: "musicbrainz",
        acquisitionState: "NOT_CHECKED",
      }));
      return {
        parsed,
        title: artist.name,
        artworkUrl: tracks[0]?.artworkUrl ?? null,
        notes: [
          `Showing ${tracks.length} of ${discography.total} official releases.`,
          "Open an album to see its tracks. Catalog import does not download audio.",
        ],
        tracks,
      };
    }
  }

  if (parsed.provider === "spotify") {
    if (!isProviderConfigured("spotify")) {
      throw new Error("Spotify catalog import is awaiting client credentials.");
    }
    if (parsed.type === "recording") {
      const track = await lookupSpotifyTrack(parsed.id);
      return {
        parsed,
        title: track.title,
        artworkUrl: track.artworkUrl,
        notes: ["Spotify provides catalog metadata only. Downloads are not available."],
        tracks: [track],
      };
    }
    if (parsed.type === "release") {
      const album = await lookupSpotifyAlbum(parsed.id);
      return {
        parsed,
        title: `${album.artist ?? "Unknown artist"} — ${album.title}`,
        artworkUrl: album.artworkUrl,
        notes: ["Spotify provides catalog metadata only. Downloads are not available."],
        tracks: album.tracks,
      };
    }
    throw new Error("Spotify artist and playlist import require additional configured scopes.");
  }

  if (parsed.provider === "internet_archive") {
    const item = await lookupInternetArchiveItem(parsed.id);
    const tracks: NormalizedTrack[] = (item.files.length ? item.files : [{ name: item.title }]).map(
      (file, index) => ({
        title: "name" in file ? file.name : item.title,
        artists: [{ name: item.creator ?? "Unknown artist", role: "primary" }],
        albumTitle: item.title,
        albumArtist: item.creator,
        durationMs: null,
        trackNumber: index + 1,
        discNumber: 1,
        year: null,
        releaseDate: null,
        isrc: null,
        recordingId: item.identifier,
        releaseId: item.identifier,
        version: null,
        explicit: null,
        artworkUrl: null,
        provider: "internet_archive",
        acquisitionState: item.downloadAllowed ? "AVAILABLE" : "REQUIRES_AUTHORIZATION",
      }),
    );
    return {
      parsed,
      title: item.title,
      artworkUrl: null,
      notes: [
        item.downloadAllowed
          ? `License ${item.licenseUrl} permits download of listed audio files.`
          : "This Internet Archive item does not expose a license that permits download.",
      ],
      tracks,
    };
  }

  if (!isProviderConfigured(parsed.provider)) {
    throw new Error(
      `${parsed.provider} is awaiting credentials. The URL was recognized, but catalog lookup is disabled.`,
    );
  }

  throw new Error(
    `${parsed.provider} ${parsed.type} import is recognized, but this adapter does not yet expose lookup for that resource.`,
  );
}

export async function importCollection(userId: string, request: ImportRequest): Promise<ImportPreview> {
  const resolved = await resolveImport(request);
  const persisted = await persistCatalog(userId, resolved.tracks, {
    title: resolved.title,
    artist: resolved.tracks[0]?.albumArtist ?? resolved.tracks[0]?.artists[0]?.name ?? null,
    year: resolved.tracks[0]?.year ?? null,
    releaseDate: resolved.tracks[0]?.releaseDate ?? null,
    artworkUrl: resolved.artworkUrl,
        releaseId: resolved.parsed.type === "release" ? resolved.tracks[0]?.releaseId ?? resolved.parsed.id : null,
  });

  const collection = await prisma.collection.create({
    data: {
      userId,
      type: collectionTypeFor(resolved.parsed.type),
      title: resolved.title,
      source: resolved.parsed.provider,
      sourceUrl: resolved.parsed.sourceUrl,
      items: {
        create: persisted.map((item, index) => ({
          trackId: item.trackId,
          position: index + 1,
          selected: true,
          snapshot: item.snapshot,
          acquisitionState: item.snapshot.acquisitionState,
        })),
      },
    },
    include: { items: { orderBy: { position: "asc" } } },
  });

  return {
    collectionId: collection.id,
    title: collection.title,
    type: collection.type,
    source: collection.source ?? resolved.parsed.provider,
    sourceUrl: collection.sourceUrl,
    artworkUrl: resolved.artworkUrl,
    notes: resolved.notes,
    items: collection.items.map((item) => item.snapshot as TrackSnapshot),
  };
}
