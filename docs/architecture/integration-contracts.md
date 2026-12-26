# Integration Contracts

All provider traffic from the browser goes through SongsDownload APIs. Adapters run on the server except for local file sources.

## Common adapter rules

- Timeouts on every outbound request.
- Retry only idempotent reads, with jitter, never on 4xx except 429.
- Map upstream errors to the application error taxonomy.
- Normalize to internal catalog types.
- Cache public catalog responses with provider-specific TTL.
- Identify the application with a descriptive User-Agent where required.
- Report `configured: false` when credentials are missing; do not fake results.

## CatalogProvider capabilities

```ts
type ProviderCapabilities = {
  search: boolean;
  lookupById: boolean;
  albums: boolean;
  artists: boolean;
  artistDiscography: boolean;
  playlists: boolean;
  playlistContents: "always" | "owner-only" | "public-only" | "none";
  isrcLookup: boolean;
  artwork: boolean;
  audioDownload: false | "licensed-conditional";
  userLibrary: boolean;
};
```

Streaming providers set `audioDownload: false`.

## URL parsing

Supported patterns (illustrative, validated in code):

- Spotify: `open.spotify.com/track|album|artist|playlist/{id}`
- Apple Music: `music.apple.com/{storefront}/album|playlist|artist/...`
- Deezer: `deezer.com/track|album|artist|playlist/{id}`
- TIDAL: `tidal.com/browse/track|album|artist|playlist/{id}`
- YouTube: `youtube.com/watch?v=`, `youtu.be/`, `youtube.com/playlist?list=`
- YouTube Music: same IDs when present; resolved via YouTube Data API
- MusicBrainz: `musicbrainz.org/recording|release|artist/{mbid}`
- Discogs: `discogs.com/release|master|artist/{id}`
- Internet Archive: `archive.org/details/{identifier}`
- Jamendo: `jamendo.com/track|album/{id}`

Unknown URLs fail validation. The server does not fetch arbitrary user URLs.

## AcquisitionSource contract

An offer is valid only if:

- The source permits download for this item.
- License or ownership is recorded.
- Format and quality come from the source, never invented.
- The user can see attribution requirements.

States: `not_checked`, `searching`, `source_found`, `available`, `requires_purchase`, `requires_authorization`, `not_available`, `failed`, `completed`, `skipped`.

## MusicBrainz

- Base: `https://musicbrainz.org/ws/2/`
- JSON via `fmt=json`
- User-Agent: `SongsDownload/<version> ( <contact> )`
- Client-side budget: 1 request per second per server IP, queued
- Search, lookup, browse, ISRC lookup

## Cover Art Archive

- `https://coverartarchive.org/release/{mbid}`
- Follow documented redirects
- Store references and hashes, not a permanent unlicensed mirror of the entire archive

## AcoustID

- Fingerprint generated locally
- Lookup sends fingerprint, duration, and client key
- Audio file is not uploaded

## Error mapping

| Upstream | Application code |
| --- | --- |
| 401/403 | `PROVIDER_AUTH` |
| 404 | `PROVIDER_NOT_FOUND` |
| 429 | `PROVIDER_RATE_LIMIT` |
| 5xx / 503 | `PROVIDER_UNAVAILABLE` |
| Timeout | `NETWORK` |
| Missing credentials | `PROVIDER_NOT_CONFIGURED` |
