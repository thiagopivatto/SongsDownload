# Provider Capabilities

This document records official capabilities as of 2026-12-26. Adapters must follow official docs if they change.

## MusicBrainz

- Docs: https://musicbrainz.org/doc/MusicBrainz_API
- Search, lookup, browse, ISRC.
- Rate limit: about 1 request/second per IP; meaningful User-Agent required.
- No audio download.

## Cover Art Archive

- Docs: https://musicbrainz.org/doc/Cover_Art_Archive/API
- Front/back/thumbnails by release MBID.

## AcoustID

- Docs: https://acoustid.org/webservice
- Lookup by Chromaprint fingerprint. Client key required.

## Discogs

- Docs: https://www.discogs.com/developers
- Authenticated requests required. Catalog metadata, not audio files.

## Spotify

- Docs: https://developer.spotify.com/documentation/web-api
- Catalog search, albums, artists, tracks.
- No downloads. Stream ripping prohibited.
- Search `limit` max 10 (February 2026).
- Playlist item contents: user's playlists only.
- `external_ids` available again (March 2026).

## YouTube Data API v3

- Docs: https://developers.google.com/youtube/v3/getting-started
- Videos, channels, playlists. Quota-limited.
- No official YouTube Music API. No audio download.

## Deezer

- Docs: https://developers.deezer.com
- Catalog and 30-second previews. Local audio storage forbidden.
- Default API terms restrict commercial use.

## TIDAL

- Docs: https://developer.tidal.com
- Catalog metadata. Downloads prohibited. Playback via official SDK only.

## Apple Music

- Docs: https://developer.apple.com/documentation/applemusicapi
- Catalog with developer token. No audio file download.

## Jamendo

- Docs: https://developer.jamendo.com/v3.0/docs
- Download only if `audiodownload_allowed` is true.
- Commercial use requires Jamendo licensing.

## Internet Archive

- Search: https://archive.org/advancedsearch.php
- Download: `https://archive.org/download/{identifier}/{filename}`
- Permit acquisition only when the item license allows it.

## Lyrics

- Musixmatch: licensed partner API.
- Genius official API: no full lyrics.
- Unlicensed scrapers are out of scope.
