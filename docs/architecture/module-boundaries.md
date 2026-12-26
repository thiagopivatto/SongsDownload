# Module Boundaries

SongsDownload is a modular monolith. Modules communicate through typed application services and ports. Cross-module imports of adapters or UI are forbidden.

## Shared kernel

`src/lib`, `src/config`, `src/types`

- Environment validation
- API envelope and error taxonomy
- Auth session helpers
- Tenant-scoped database access
- Logging, request IDs, rate limiting
- Crypto helpers for credentials

## Module map

| Module | Owns | Depends on | Must not |
| --- | --- | --- | --- |
| Authentication | Users, sessions, verification, MFA, account deletion/export | Shared kernel, email adapter | Provider catalog logic |
| Discovery | Search queries, history, suggestions | Providers port, catalog cache | Acquisition decisions |
| Providers | Adapter registry, health, rate limits | Official HTTP APIs | UI, local files |
| Collections | Import normalization, collection CRUD | Providers, catalog entities | Filesystem writes |
| Artists / Albums / Tracks | Canonical catalog records | Providers | Local scan |
| Metadata | Field model, provenance, reconciliation, confidence | Providers, tracks | Direct FS access |
| Artwork | Artwork records, embed/export plans | Cover Art Archive, local files via library port | Unlicensed redistribution |
| Lyrics | Licensed lyrics references | Lyrics providers | Scraping |
| Acquisition | Source adapters, availability states | Jamendo, Internet Archive, user files | Streaming-platform extraction |
| Library | Local library indexes, dashboard metrics | Scanner results, collections | Fabricated stats |
| Scanner | Recursive scan orchestration | Filesystem port, metadata extraction, workers | Cloud upload of audio |
| Duplicates | Grouping and comparison | Hashes, fingerprints, identifiers | Automatic deletion |
| Organizer | Naming, preview, execute, rollback log | Filesystem port, metadata | Silent overwrite |
| Playlists | Import, M3U/M3U8 generation, path repair | Collections, library | Duplicate audio files by default |
| Player | Queue and local playback | Library file access | Streaming DRM catalogs |
| Storage | Capability detection, directory grants | Browser APIs, IndexedDB | Server-side raw handles |
| Jobs | Job/task state, progress, recovery | All long-running modules | Running audio decode on Vercel |
| Subscriptions | Plan records and limit checks | Users | Frontend-only enforcement |
| Administration | Users, health, flags, audit | All modules via services | Unauthenticated access |

## Ports

```ts
interface CatalogProvider {
  id: ProviderId;
  capabilities: ProviderCapabilities;
  health(): Promise<ProviderHealth>;
  search(query: CatalogSearchQuery): Promise<CatalogSearchPage>;
  getTrack(id: string): Promise<NormalizedTrack | null>;
  getAlbum(id: string): Promise<NormalizedAlbum | null>;
  getArtist(id: string): Promise<NormalizedArtist | null>;
  getPlaylist(id: string): Promise<NormalizedPlaylist | null>;
  parseUrl(url: string): ParsedProviderUrl | null;
}

interface AcquisitionSource {
  id: AcquisitionSourceId;
  check(track: NormalizedTrack): Promise<AcquisitionOffer[]>;
  acquire(offer: AcquisitionOffer): Promise<AcquisitionResult>;
}

interface LocalStorageProvider {
  detectCapabilities(): BrowserCapabilities;
  pickDirectory(): Promise<DirectoryGrant>;
  listAudioFiles(grant: DirectoryGrant, options: ScanOptions): AsyncIterable<LocalFileRef>;
}
```

## Internal collection model

All imports normalize to:

- `Collection` (source, type, title, owner)
- `CollectionItem` (position, selected, normalized track snapshot)
- `TrackIdentity` (title, artists, duration, ISRC, provider IDs)
- `AcquisitionState` independent of catalog match

## Dependency rule

`app` → `modules/*/application` → `domain` + `ports` → `adapters`

`components` may call application hooks. They may not import provider HTTP clients.
