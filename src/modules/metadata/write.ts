import { updateBuffer } from "music-metadata";

export type MetadataPatch = {
  title?: string;
  artist?: string;
  album?: string;
  albumArtist?: string;
  year?: number;
  trackNumber?: number;
  genre?: string;
};

export async function applyMetadataPatch(file: Blob, patch: MetadataPatch): Promise<Blob> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const updated = await updateBuffer(bytes, {
    title: patch.title,
    artists: patch.artist ? [patch.artist] : undefined,
    album: patch.album,
    albumArtist: patch.albumArtist,
    year: patch.year,
    track: patch.trackNumber ? { no: patch.trackNumber, of: null } : undefined,
    genres: patch.genre ? [patch.genre] : undefined,
  });
  return new Blob([updated as BlobPart], { type: file.type || "application/octet-stream" });
}
