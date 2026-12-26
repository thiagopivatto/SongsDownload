import { getEnv, isProviderConfigured } from "@/lib/env";
import { jamendoDownloadAllowed } from "@/modules/acquisition/license";

export type JamendoTrack = {
  id: string;
  title: string;
  artist: string;
  album: string | null;
  durationMs: number | null;
  downloadAllowed: boolean;
  downloadUrl: string | null;
  licenseUrl: string | null;
};

export async function searchJamendo(query: string, limit = 10): Promise<JamendoTrack[]> {
  if (!isProviderConfigured("jamendo")) {
    throw new Error("Jamendo is awaiting a client ID.");
  }
  const env = getEnv();
  const params = new URLSearchParams({
    client_id: env.JAMENDO_CLIENT_ID as string,
    format: "json",
    limit: String(limit),
    search: query,
    audioformat: "mp32",
    include: "licenses",
  });
  const response = await fetch(`https://api.jamendo.com/v3.0/tracks/?${params.toString()}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Jamendo search failed with status ${response.status}.`);
  }
  const payload = (await response.json()) as {
    results?: Array<Record<string, unknown>>;
  };

  return (payload.results ?? []).map((item) => {
    const downloadAllowed = jamendoDownloadAllowed(item.audiodownload_allowed);
    return {
      id: String(item.id ?? ""),
      title: String(item.name ?? "Untitled track"),
      artist: String(item.artist_name ?? "Unknown artist"),
      album: typeof item.album_name === "string" ? item.album_name : null,
      durationMs: item.duration ? Number(item.duration) * 1000 : null,
      downloadAllowed,
      downloadUrl:
        downloadAllowed && typeof item.audiodownload === "string" ? item.audiodownload : null,
      licenseUrl: typeof item.license_ccurl === "string" ? item.license_ccurl : null,
    };
  });
}
