import { sanitizePathSegment, buildTrackFileName } from "@/modules/organizer/filename";

export type OrganizationInput = {
  artist?: string | null;
  albumArtist?: string | null;
  album?: string | null;
  year?: number | null;
  title?: string | null;
  trackNumber?: number | null;
  discNumber?: number | null;
  extension: string;
  compilation?: boolean;
};

export function buildOrganizedRelativePath(input: OrganizationInput): string {
  const artist = input.compilation
    ? "Various Artists"
    : sanitizePathSegment(input.albumArtist || input.artist || "Unknown Artist");
  const year = input.year && input.year > 0 ? String(input.year) : "Unknown Year";
  const album = sanitizePathSegment(input.album || "Unknown Album");
  const fileName = buildTrackFileName({
    trackNumber: input.trackNumber,
    title: input.title || "Untitled",
    extension: input.extension,
  });
  const discPrefix =
    input.discNumber && input.discNumber > 1 ? `Disc ${input.discNumber}/` : "";
  return `Music/${artist}/${year} - ${album}/${discPrefix}${fileName}`;
}

export function collisionSafePath(desired: string, existing: Set<string>): string {
  if (!existing.has(desired.toLowerCase())) {
    existing.add(desired.toLowerCase());
    return desired;
  }
  const dot = desired.lastIndexOf(".");
  const base = dot >= 0 ? desired.slice(0, dot) : desired;
  const extension = dot >= 0 ? desired.slice(dot) : "";
  let index = 2;
  let candidate = `${base} (${index})${extension}`;
  while (existing.has(candidate.toLowerCase())) {
    index += 1;
    candidate = `${base} (${index})${extension}`;
  }
  existing.add(candidate.toLowerCase());
  return candidate;
}
