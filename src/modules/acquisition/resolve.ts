import { archiveItemMatchesQuery } from "@/modules/acquisition/match";
import { isProviderConfigured } from "@/lib/env";
import { lookupInternetArchiveItem, searchInternetArchive } from "@/modules/providers/internet-archive";
import { searchJamendo } from "@/modules/providers/jamendo";

export type DownloadableFile = {
  id: string;
  title: string;
  artist: string | null;
  fileName: string;
  downloadUrl: string;
  artworkUrl: string | null;
  source: "internet_archive" | "jamendo";
};

export async function findDownloadableFiles(query: string, limit = 8): Promise<DownloadableFile[]> {
  const files: DownloadableFile[] = [];
  const archive = (await searchInternetArchive(query, 20)).filter(
    (item) => item.downloadAllowed && archiveItemMatchesQuery(item, query),
  );

  for (const item of archive.slice(0, 8)) {
    const detailed = await lookupInternetArchiveItem(item.identifier);
    const file = detailed.files[0];
    if (!detailed.downloadAllowed || !file) {
      continue;
    }
    if (!archiveItemMatchesQuery({ title: detailed.title, creator: detailed.creator }, query)) {
      continue;
    }
    files.push({
      id: detailed.identifier,
      title: detailed.title,
      artist: detailed.creator,
      fileName: file.name,
      downloadUrl: file.downloadUrl,
      artworkUrl: detailed.artworkUrl,
      source: "internet_archive",
    });
    if (files.length >= limit) {
      return files;
    }
  }

  if (isProviderConfigured("jamendo")) {
    const jamendo = await searchJamendo(query, limit);
    for (const track of jamendo) {
      if (!track.downloadAllowed || !track.downloadUrl) {
        continue;
      }
      files.push({
        id: track.id,
        title: track.title,
        artist: track.artist,
        fileName: `${track.artist} - ${track.title}.mp3`,
        downloadUrl: track.downloadUrl,
        artworkUrl: null,
        source: "jamendo",
      });
    }
  }

  return files.slice(0, limit);
}
