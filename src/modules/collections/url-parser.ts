import type { ParsedCatalogUrl } from "@/types/catalog";

const MBID =
  "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

function safeUrl(input: string): URL | null {
  try {
    return new URL(input.trim());
  } catch {
    return null;
  }
}

export function parseCatalogUrl(input: string): ParsedCatalogUrl | null {
  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }

  const mbidOnly = trimmed.match(new RegExp(`^(${MBID})$`, "i"));
  if (mbidOnly) {
    return {
      provider: "musicbrainz",
      type: "release",
      id: mbidOnly[1].toLowerCase(),
      sourceUrl: `https://musicbrainz.org/release/${mbidOnly[1].toLowerCase()}`,
    };
  }

  const url = safeUrl(trimmed);
  if (!url) {
    return null;
  }

  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  const path = url.pathname;

  if (host === "musicbrainz.org") {
    const match = path.match(new RegExp(`^/(recording|release|artist)/(${MBID})`, "i"));
    if (!match) {
      return null;
    }
    return {
      provider: "musicbrainz",
      type: match[1].toLowerCase() as ParsedCatalogUrl["type"],
      id: match[2].toLowerCase(),
      sourceUrl: url.toString(),
    };
  }

  if (host === "open.spotify.com") {
    const match = path.match(/^\/(track|album|artist|playlist)\/([A-Za-z0-9]+)/);
    if (!match) {
      return null;
    }
    const typeMap = {
      track: "recording",
      album: "release",
      artist: "artist",
      playlist: "playlist",
    } as const;
    return {
      provider: "spotify",
      type: typeMap[match[1] as keyof typeof typeMap],
      id: match[2],
      sourceUrl: url.toString(),
    };
  }

  if (host === "deezer.com" || host.endsWith(".deezer.com")) {
    const match = path.match(/\/(track|album|artist|playlist)\/(\d+)/);
    if (!match) {
      return null;
    }
    const typeMap = {
      track: "recording",
      album: "release",
      artist: "artist",
      playlist: "playlist",
    } as const;
    return {
      provider: "deezer",
      type: typeMap[match[1] as keyof typeof typeMap],
      id: match[2],
      sourceUrl: url.toString(),
    };
  }

  if (host === "tidal.com" || host === "listen.tidal.com") {
    const match = path.match(/\/(track|album|artist|playlist)\/([A-Za-z0-9-]+)/);
    if (!match) {
      return null;
    }
    const typeMap = {
      track: "recording",
      album: "release",
      artist: "artist",
      playlist: "playlist",
    } as const;
    return {
      provider: "tidal",
      type: typeMap[match[1] as keyof typeof typeMap],
      id: match[2],
      sourceUrl: url.toString(),
    };
  }

  if (host === "music.apple.com") {
    const album = path.match(/\/album\/[^/]+\/(\d+)/);
    if (album) {
      return { provider: "apple_music", type: "release", id: album[1], sourceUrl: url.toString() };
    }
    const playlist = path.match(/\/playlist\/[^/]+\/(pl\.[A-Za-z0-9-]+)/);
    if (playlist) {
      return {
        provider: "apple_music",
        type: "playlist",
        id: playlist[1],
        sourceUrl: url.toString(),
      };
    }
    const artist = path.match(/\/artist\/[^/]+\/(\d+)/);
    if (artist) {
      return { provider: "apple_music", type: "artist", id: artist[1], sourceUrl: url.toString() };
    }
    return null;
  }

  if (host === "youtube.com" || host === "music.youtube.com" || host === "youtu.be") {
    const playlistId = url.searchParams.get("list");
    if (playlistId) {
      return {
        provider: "youtube",
        type: "playlist",
        id: playlistId,
        sourceUrl: url.toString(),
      };
    }
    const videoId = host === "youtu.be" ? path.slice(1) : url.searchParams.get("v");
    if (videoId) {
      return {
        provider: "youtube",
        type: "recording",
        id: videoId,
        sourceUrl: url.toString(),
      };
    }
    return null;
  }

  if (host === "discogs.com") {
    const match = path.match(/\/(release|master|artist)\/(\d+)/);
    if (!match) {
      return null;
    }
    return {
      provider: "discogs",
      type: match[1] === "artist" ? "artist" : "release",
      id: match[2],
      sourceUrl: url.toString(),
    };
  }

  if (host === "archive.org") {
    const match = path.match(/^\/details\/([^/]+)/);
    if (!match) {
      return null;
    }
    return {
      provider: "internet_archive",
      type: "archive_item",
      id: decodeURIComponent(match[1]),
      sourceUrl: url.toString(),
    };
  }

  if (host === "jamendo.com" || host.endsWith(".jamendo.com")) {
    const match = path.match(/\/(track|album)\/(\d+)/);
    if (!match) {
      return null;
    }
    return {
      provider: "jamendo",
      type: match[1] === "album" ? "release" : "recording",
      id: match[2],
      sourceUrl: url.toString(),
    };
  }

  return null;
}
