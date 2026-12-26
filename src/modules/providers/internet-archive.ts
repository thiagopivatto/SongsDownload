import { licenseAllowsDownload } from "@/modules/acquisition/license";
import { archiveUploadLooksUnauthorized } from "@/modules/acquisition/unauthorized";

const AUDIO_EXTENSIONS = [".mp3", ".flac", ".ogg", ".opus", ".wav", ".m4a", ".aac"];

export type ArchiveAudioFile = {
  name: string;
  format: string | null;
  size: number | null;
  downloadUrl: string;
};

export type ArchiveItem = {
  identifier: string;
  title: string;
  creator: string | null;
  licenseUrl: string | null;
  downloadAllowed: boolean;
  artworkUrl: string | null;
  files: ArchiveAudioFile[];
};

function isAudioFile(name: string): boolean {
  const lower = name.toLowerCase();
  return AUDIO_EXTENSIONS.some((extension) => lower.endsWith(extension));
}

function escapeArchiveQuery(query: string) {
  return query.replace(/["\\]/g, " ").trim();
}

export async function searchInternetArchive(query: string, rows = 10): Promise<ArchiveItem[]> {
  const safeQuery = escapeArchiveQuery(query);
  const params = new URLSearchParams({
    q: `(title:(${safeQuery}) OR creator:(${safeQuery})) AND mediatype:audio`,
    "fl[]": "identifier,title,creator,licenseurl,collection,description",
    rows: String(rows),
    page: "1",
    output: "json",
  });
  const response = await fetch(`https://archive.org/advancedsearch.php?${params.toString()}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Internet Archive search failed with status ${response.status}.`);
  }
  const payload = (await response.json()) as {
    response?: { docs?: Array<Record<string, unknown>> };
  };

  return (payload.response?.docs ?? []).map((doc) => {
    const identifier = String(doc.identifier ?? "");
    const licenseUrl = typeof doc.licenseurl === "string" ? doc.licenseurl : null;
    const creator = typeof doc.creator === "string" ? doc.creator : null;
    const downloadAllowed =
      licenseAllowsDownload(licenseUrl) &&
      !archiveUploadLooksUnauthorized({
        collections: doc.collection,
        description: doc.description,
        creator,
        licenseUrl,
      });
    return {
      identifier,
      title: String(doc.title ?? doc.identifier ?? "Untitled item"),
      creator,
      licenseUrl,
      downloadAllowed,
      artworkUrl: null,
      files: [],
    };
  });
}

export async function lookupInternetArchiveItem(identifier: string): Promise<ArchiveItem> {
  const response = await fetch(`https://archive.org/metadata/${encodeURIComponent(identifier)}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Internet Archive lookup failed with status ${response.status}.`);
  }
  const payload = (await response.json()) as {
    metadata?: Record<string, unknown>;
    files?: Array<Record<string, unknown>>;
  };
  const metadata = payload.metadata ?? {};
  const licenseUrl =
    typeof metadata.licenseurl === "string"
      ? metadata.licenseurl
      : typeof metadata.license === "string"
        ? metadata.license
        : null;
  const creator = typeof metadata.creator === "string" ? metadata.creator : null;
  const audioFiles = (payload.files ?? []).filter(
    (file) => typeof file.name === "string" && isAudioFile(file.name),
  );
  const downloadAllowed =
    licenseAllowsDownload(licenseUrl) &&
    !archiveUploadLooksUnauthorized({
      collections: metadata.collection,
      description: metadata.description,
      creator,
      licenseUrl,
      files: audioFiles,
    });
  const files = audioFiles.map((file) => ({
    name: String(file.name),
    format: typeof file.format === "string" ? file.format : null,
    size: file.size ? Number(file.size) : null,
    downloadUrl: `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(String(file.name))}`,
  }));

  return {
    identifier,
    title: String(metadata.title ?? identifier),
    creator,
    licenseUrl,
    downloadAllowed,
    artworkUrl: null,
    files: downloadAllowed ? files : [],
  };
}
