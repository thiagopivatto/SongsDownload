# Technical Feasibility Assessment

**Date:** 2026-12-26  
**Method:** Official provider documentation, browser compatibility data, and Vercel platform limits. Unofficial or reverse-engineered APIs were excluded.

## 1. Verdict

A production SongsDownload SaaS is feasible as a **browser-first modular monolith** if the product respects these hard limits:

1. Streaming-platform APIs provide **catalog metadata**, not downloadable commercial audio.
2. Full local folder read/write is available in **Chromium desktop browsers**, with documented fallbacks elsewhere.
3. Audio scanning, tagging, hashing, and fingerprinting can run **in the browser**.
4. Vercel can host the SaaS control plane, not bulk audio processing.
5. Authorized acquisition is limited to user-owned files, public-domain archives, and sources whose licenses and APIs explicitly allow download.

The product is **not** feasible as a universal downloader for Spotify, YouTube, Deezer, TIDAL, or Apple Music. Implementing that would violate platform terms, copyright restrictions, and this project's own product principle.

## 2. Provider feasibility

| Provider | Official API | Catalog search | Playlist/album import | Audio download | Credentials | Feasibility |
| --- | --- | --- | --- | --- | --- | --- |
| MusicBrainz | Yes, `musicbrainz.org/ws/2` | Yes | Release/recording lookup | No | User-Agent required; ~1 req/s per IP | **Primary metadata source. Implement first.** |
| Cover Art Archive | Yes | Artwork by MBID | N/A | Images, not audio | None for public reads | **Implement.** Respect CAA terms. |
| AcoustID | Yes | Fingerprint lookup | N/A | No | Client API key | **Implement** after local Chromaprint. |
| Discogs | Yes | Yes | Releases | No | Consumer key/secret or token | **Implement.** Auth required on every request. |
| Spotify Web API | Yes | Yes | Albums yes; playlists restricted | **Forbidden** | Client ID/secret; OAuth for user data | **Catalog only.** Feb 2026: search `limit` max 10; playlist items only for the user's own playlists. `external_ids` (ISRC/UPC) restored March 2026. |
| YouTube Data API v3 | Yes | Video/playlist search | Public playlists | **No** | API key / OAuth | **Video catalog only.** No official YouTube Music API. Do not use unofficial `ytmusicapi` or InnerTube. |
| Deezer API | Yes | Yes | Yes | **Forbidden**; 30s previews only | App credentials | **Catalog only.** Terms prohibit local copies of Deezer content and commercial use without a separate agreement. |
| TIDAL API | Yes | Yes | Yes | **Forbidden** | OAuth client | **Catalog only.** Playback only via official SDK; downloads prohibited. Developer terms currently describe non-commercial offerings. |
| Apple Music API | Yes | Yes | Yes | **No**; DRM playback via MusicKit only | Developer token (ES256 JWT) | **Catalog only.** Requires Apple Developer Program membership. |
| Jamendo API | Yes | Yes | Yes | **Yes, when `audiodownload_allowed`** | Client ID | **Authorized CC acquisition source.** Commercial SaaS use requires Jamendo licensing contact. |
| Internet Archive | Yes | Advanced Search | Items | **Yes, per item license** | None for public items | **Authorized source** only when item license permits download (public domain / CC). License must be checked per item. |
| Musixmatch | Yes, partner | Lyrics match | N/A | N/A | Partner API key | **Licensed lyrics adapter.** Commercial use needs a Musixmatch agreement. |
| Genius | Yes | Metadata/annotations | N/A | N/A | Token | **Not a lyrics source.** Official API does not return full lyrics. |
| LRCLIB / lyrics.ovh | Community / unofficial | Yes | N/A | N/A | Varies | **Not used as a licensed provider.** |

### Spotify-specific import limits (as of 2026)

- Search page size is small (`limit` 1–10). Imports must paginate.
- `GET /playlists/{id}` returns item contents only for the authenticated user's playlists. Other playlists expose metadata without contents.
- Client Credentials can read public catalog data. User playlists require Authorization Code.
- Spotify content may not be downloaded; stream ripping is prohibited.

### YouTube Music

There is no official YouTube Music API. SongsDownload will:

- Parse `music.youtube.com` URLs when they map to YouTube playlist or video IDs.
- Resolve those IDs through YouTube Data API v3.
- Label results as YouTube video/playlist references, not as a first-party YouTube Music catalog.
- Never extract audio from YouTube.

## 3. Browser filesystem feasibility

| Capability | Chrome / Edge | Firefox | Safari | Fallback |
| --- | --- | --- | --- | --- |
| File System Access pickers (`showDirectoryPicker`) | Supported (desktop 86+, Android Chrome 132+) | Not supported | Not supported | `<input webkitdirectory>` / multi-file import |
| Read files from granted directory | Yes | Via file input snapshot | Via file input snapshot | Read-only import |
| Write / rename / move in place | Yes, with write permission | No | No | ZIP / downloadable organization package + reimport |
| Persist directory handles | IndexedDB | N/A | N/A | User re-selects files |
| OPFS | Yes | Yes | Yes | Local app cache only, not user music library |
| Recursive scan of granted folder | Yes | Yes, for selected tree snapshot | Yes, for selected tree snapshot | Same, read-only |

**Product rule:** identical filesystem behavior across browsers is not promised. A compatibility screen explains capabilities before any permission request.

The browser cannot:

- Scan the whole computer.
- Access SMB/NAS protocols directly.
- Bypass the sandbox.
- Keep unrestricted work running after the tab/browser closes.

NAS folders work only when the OS has already mounted them and the browser picker can see that mount.

## 4. Local audio processing feasibility

| Task | Approach | Feasible in browser | Notes |
| --- | --- | --- | --- |
| Format detection | Magic bytes + `music-metadata` | Yes | Do not trust extension alone |
| Tag read | `music-metadata` `parseBlob` / streams | Yes | MP3, FLAC, OGG/Opus, M4A/AAC, WAV, AIFF and others |
| Tag write | `music-metadata` writers where supported | Yes for major formats | Unsupported formats reported, original preserved |
| Technical probe | `music-metadata` format block; optional ffmpeg.wasm probe | Yes | Duration, codec, bitrate, sample rate, channels, bit depth |
| File hash | Web Crypto SHA-256 over streams | Yes | Incremental, bounded memory |
| Fingerprint | Chromaprint-compatible WASM + Web Audio / decoder | Yes, with CPU cost | AcoustID lookup sends fingerprint + duration, not the audio file |
| Duplicate detection | Hash, fingerprint, ISRC, metadata similarity | Yes | Never auto-delete |
| Conversion | Single-thread ffmpeg.wasm | Partial | Slow; preserve original; never label lossy-from-lossy as lossless |
| Multithread ffmpeg.wasm | Needs COOP/COEP + SharedArrayBuffer | Optional later | Conflicts with some third-party embeds; not required for v1 |
| WebGPU acceleration | Opportunistic | Partial | Chrome/Edge broad; Firefox/Safari OS-dependent. CPU fallback mandatory. No CUDA. |
| Playback | HTMLMediaElement / Web Audio | Yes for browser-supported codecs | FLAC/Opus support varies; show unsupported codec clearly |

Workers are mandatory for scan, hash, fingerprint, and tag write. The UI thread must stay responsive.

## 5. Vercel / hosting feasibility

| Constraint | Current platform fact | Design response |
| --- | --- | --- |
| Function duration | Default 300s; Hobby max 300s; Pro/Enterprise higher | Keep handlers short. Browser does audio work. |
| Request body | Default 4.5 MB | Never POST audio libraries through Functions. |
| Response body | 4.5 MB unless streamed | Paginate APIs. Stream only when needed. |
| Memory | 2 GB default | No bulk audio decode on server. |
| PostgreSQL connections | Serverless connection churn | Use pooled `DATABASE_URL` (Neon/Vercel Postgres). |
| Background jobs | No always-on workers on Vercel Functions | Job records + browser execution + optional Vercel Queues/Workflows later for short cloud tasks. |
| Blob storage | Suitable for avatars, exported reports, optional artwork cache | Not the user's music collection. |

Local development currently has Node 22 and npm. Docker is not installed on this machine; local PostgreSQL must be provided by a connection string (Neon, local Postgres, or another managed instance).

## 6. Authentication feasibility

Better Auth on Next.js supports:

- Email/password
- Email verification
- Password recovery
- Secure cookie sessions
- OAuth providers when configured
- Optional TOTP MFA via plugin

This satisfies Module A without building a custom session stack. Email delivery requires a configured provider (Resend, SMTP, etc.). Until configured, verification and recovery flows are implemented and marked as awaiting email credentials.

## 7. What will not be implemented

- YouTube / Spotify / Deezer / TIDAL / Apple Music audio extraction.
- Unofficial YouTube Music APIs.
- DRM circumvention or token harvesting.
- Silent overwrite of user files.
- Automatic deletion of duplicates.
- Claiming lossless quality after lossy conversion.
- Fabricated download availability.
- Desktop companion apps.

## 8. Credential-gated integrations

These adapters will be fully implemented and remain **awaiting credentials** until environment variables are set:

- Spotify
- YouTube Data API
- Deezer
- TIDAL
- Apple Music
- Discogs
- AcoustID
- Jamendo
- Musixmatch
- OAuth login providers
- Transactional email
- Sentry DSN

MusicBrainz and Cover Art Archive can operate without API keys if a compliant User-Agent is configured. Internet Archive public reads do not require a key.

## 9. Performance targets

Engineering targets, not guarantees on every device:

- 1,000 tracks: interactive scan on a typical laptop.
- 10,000 tracks: incremental scan with workers and virtualized lists.
- 50,000–100,000 tracks: possible with IndexedDB indexes, pagination, and bounded concurrency; UI never holds the full collection in React state.

## 10. Phase 0 conclusion

Proceed with implementation under these documented constraints. Catalog integrations, local library tools, metadata repair, and authorized acquisition from permitting sources are in scope. Commercial streaming downloads are out of scope.
