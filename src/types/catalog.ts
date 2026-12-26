export type AcquisitionState =
  | "NOT_CHECKED"
  | "SEARCHING"
  | "SOURCE_FOUND"
  | "AVAILABLE"
  | "REQUIRES_PURCHASE"
  | "REQUIRES_AUTHORIZATION"
  | "NOT_AVAILABLE"
  | "FAILED"
  | "COMPLETED"
  | "SKIPPED";

export type CatalogProviderId =
  | "musicbrainz"
  | "spotify"
  | "youtube"
  | "deezer"
  | "tidal"
  | "apple_music"
  | "discogs"
  | "jamendo"
  | "internet_archive";

export type CatalogResourceType = "recording" | "release" | "artist" | "playlist" | "archive_item";

export type NormalizedArtistCredit = {
  name: string;
  musicbrainzId?: string | null;
  role?: "primary" | "featured";
};

export type NormalizedTrack = {
  title: string;
  artists: NormalizedArtistCredit[];
  albumTitle: string | null;
  albumArtist: string | null;
  durationMs: number | null;
  trackNumber: number | null;
  discNumber: number | null;
  year: number | null;
  releaseDate: string | null;
  isrc: string | null;
  recordingId: string | null;
  releaseId: string | null;
  version: string | null;
  explicit: boolean | null;
  artworkUrl: string | null;
  provider: CatalogProviderId;
  acquisitionState: AcquisitionState;
};

export type NormalizedRelease = {
  id: string;
  title: string;
  artist: string | null;
  artistId: string | null;
  date: string | null;
  year: number | null;
  country: string | null;
  barcode: string | null;
  albumType: string | null;
  artworkUrl: string | null;
  tracks: NormalizedTrack[];
  provider: CatalogProviderId;
};

export type NormalizedArtist = {
  id: string;
  name: string;
  sortName: string | null;
  country: string | null;
  provider: CatalogProviderId;
};

export type ParsedCatalogUrl = {
  provider: CatalogProviderId;
  type: CatalogResourceType;
  id: string;
  sourceUrl: string;
};

export type TrackSnapshot = NormalizedTrack & {
  selected: boolean;
  missingFields: string[];
  metadataConfidence: number;
};
