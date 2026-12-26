function asList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).toLowerCase());
  }
  if (typeof value === "string" && value.trim()) {
    return [value.toLowerCase()];
  }
  return [];
}

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function stripHtml(value: string) {
  return value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export type ArchiveUploadSignals = {
  collections?: unknown;
  description?: unknown;
  creator?: string | null;
  licenseUrl?: string | null;
  files?: Array<{
    album?: unknown;
    artist?: unknown;
    creator?: unknown;
    track?: unknown;
  }>;
};

export function archiveUploadLooksUnauthorized(input: ArchiveUploadSignals): boolean {
  const collections = asList(input.collections);
  if (collections.some((name) => name.includes("folksoundomy"))) {
    return true;
  }

  const description = stripHtml(String(input.description ?? ""));
  if (/song by the band|where you can get mp3|mp3\s*&\s*mp4|video download/i.test(description)) {
    return true;
  }

  const itemCreator = normalize(input.creator ?? "");
  const license = (input.licenseUrl ?? "").toLowerCase();
  const publicDomainMark = license.includes("publicdomain/mark");

  for (const file of input.files ?? []) {
    const album = typeof file.album === "string" ? file.album.trim() : "";
    const fileArtist = normalize(String(file.artist ?? file.creator ?? ""));
    if (album && fileArtist && itemCreator && fileArtist !== itemCreator) {
      return true;
    }
    if (album && publicDomainMark) {
      return true;
    }
  }

  return false;
}
