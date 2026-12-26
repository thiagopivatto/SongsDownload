import { parseBlob } from "music-metadata";
import { classifyLossless } from "@/modules/library/audio-formats";

export type ExtractedMetadata = {
  title: string | null;
  artist: string | null;
  album: string | null;
  albumArtist: string | null;
  year: number | null;
  trackNumber: number | null;
  discNumber: number | null;
  genre: string | null;
  isrc: string | null;
  durationMs: number | null;
  codec: string | null;
  container: string | null;
  bitrate: number | null;
  sampleRate: number | null;
  bitDepth: number | null;
  channels: number | null;
  lossless: boolean;
  hasArtwork: boolean;
  artworkMime: string | null;
};

export async function extractMetadataFromBlob(blob: Blob): Promise<ExtractedMetadata> {
  const metadata = await parseBlob(blob, { duration: true, skipCovers: false });
  const picture = metadata.common.picture?.[0];
  const codec = metadata.format.codec ?? null;
  const container = metadata.format.container ?? null;
  return {
    title: metadata.common.title ?? null,
    artist: metadata.common.artist ?? null,
    album: metadata.common.album ?? null,
    albumArtist: metadata.common.albumArtist ?? null,
    year: metadata.common.year ?? null,
    trackNumber: metadata.common.trackNumber ?? null,
    discNumber: metadata.common.discNumber ?? null,
    genre: metadata.common.genres?.[0] ?? null,
    isrc: metadata.common.isrcs?.[0] ?? null,
    durationMs: metadata.format.duration ? Math.round(metadata.format.duration * 1000) : null,
    codec,
    container,
    bitrate: metadata.format.bitrate ? Math.round(metadata.format.bitrate) : null,
    sampleRate: metadata.format.sampleRate ?? null,
    bitDepth: metadata.format.bitsPerSample ?? null,
    channels: metadata.format.numberOfChannels ?? null,
    lossless: Boolean(metadata.format.lossless) || classifyLossless(codec, container),
    hasArtwork: Boolean(picture),
    artworkMime: picture?.format ?? null,
  };
}

export function missingLocalFields(metadata: ExtractedMetadata): string[] {
  const missing: string[] = [];
  if (!metadata.title) missing.push("title");
  if (!metadata.artist) missing.push("artist");
  if (!metadata.album) missing.push("album");
  if (!metadata.year) missing.push("year");
  if (!metadata.trackNumber) missing.push("trackNumber");
  if (!metadata.genre) missing.push("genre");
  if (!metadata.hasArtwork) missing.push("artwork");
  return missing;
}
