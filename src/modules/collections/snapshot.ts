import type { NormalizedTrack, TrackSnapshot } from "@/types/catalog";

export function missingMetadataFields(track: NormalizedTrack): string[] {
  const missing: string[] = [];
  if (!track.title) missing.push("title");
  if (!track.artists.length) missing.push("artist");
  if (!track.albumTitle) missing.push("album");
  if (!track.year && !track.releaseDate) missing.push("year");
  if (!track.trackNumber) missing.push("trackNumber");
  if (!track.isrc && !track.recordingId) missing.push("identifier");
  if (!track.artworkUrl) missing.push("artwork");
  return missing;
}

export function metadataConfidence(track: NormalizedTrack): number {
  if (track.isrc) return 0.95;
  if (track.recordingId) return 0.9;
  if (track.title && track.artists.length && track.albumTitle && track.durationMs) return 0.75;
  if (track.title && track.artists.length) return 0.55;
  return 0.3;
}

export function toTrackSnapshot(track: NormalizedTrack, selected = true): TrackSnapshot {
  return {
    ...track,
    selected,
    missingFields: missingMetadataFields(track),
    metadataConfidence: metadataConfidence(track),
  };
}
