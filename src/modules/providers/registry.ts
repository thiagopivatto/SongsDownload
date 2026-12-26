import { isProviderConfigured } from "@/lib/env";

export type ProviderRegistryItem = {
  id: string;
  name: string;
  kind: "catalog" | "metadata" | "artwork" | "fingerprint" | "acquisition";
  audioDownload: boolean;
  configured: boolean;
  notes: string;
};

export function getProviderRegistry(): ProviderRegistryItem[] {
  return [
    {
      id: "musicbrainz",
      name: "MusicBrainz",
      kind: "metadata",
      audioDownload: false,
      configured: isProviderConfigured("musicbrainz"),
      notes: "Live catalog search. Rate limited to about one request per second.",
    },
    {
      id: "coverartarchive",
      name: "Cover Art Archive",
      kind: "artwork",
      audioDownload: false,
      configured: isProviderConfigured("coverartarchive"),
      notes: "Artwork by MusicBrainz release ID.",
    },
    {
      id: "spotify",
      name: "Spotify",
      kind: "catalog",
      audioDownload: false,
      configured: isProviderConfigured("spotify"),
      notes: "Catalog metadata only. Downloads are prohibited by Spotify terms.",
    },
    {
      id: "youtube",
      name: "YouTube Data API",
      kind: "catalog",
      audioDownload: false,
      configured: isProviderConfigured("youtube"),
      notes: "No official YouTube Music API. Video and playlist metadata only.",
    },
    {
      id: "deezer",
      name: "Deezer",
      kind: "catalog",
      audioDownload: false,
      configured: isProviderConfigured("deezer"),
      notes: "Catalog and 30-second previews. Local copies of Deezer audio are forbidden.",
    },
    {
      id: "tidal",
      name: "TIDAL",
      kind: "catalog",
      audioDownload: false,
      configured: isProviderConfigured("tidal"),
      notes: "Catalog metadata only. Downloads are prohibited.",
    },
    {
      id: "apple_music",
      name: "Apple Music",
      kind: "catalog",
      audioDownload: false,
      configured: isProviderConfigured("apple_music"),
      notes: "Catalog metadata with a developer token. No audio file download.",
    },
    {
      id: "discogs",
      name: "Discogs",
      kind: "metadata",
      audioDownload: false,
      configured: isProviderConfigured("discogs"),
      notes: "Authenticated catalog metadata.",
    },
    {
      id: "acoustid",
      name: "AcoustID",
      kind: "fingerprint",
      audioDownload: false,
      configured: isProviderConfigured("acoustid"),
      notes: "Lookup by fingerprint. The audio file is not uploaded.",
    },
    {
      id: "jamendo",
      name: "Jamendo",
      kind: "acquisition",
      audioDownload: true,
      configured: isProviderConfigured("jamendo"),
      notes: "Creative Commons downloads only when the artist allows download. Commercial use needs Jamendo licensing.",
    },
    {
      id: "internet_archive",
      name: "Internet Archive",
      kind: "acquisition",
      audioDownload: true,
      configured: isProviderConfigured("internet_archive"),
      notes: "Downloads only when the item license permits it.",
    },
  ];
}
