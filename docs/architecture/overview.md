# SongsDownload — Architecture Overview

**Status:** Phase 0 complete  
**Date:** 2026-12-26  
**Product:** SongsDownload  
**Deployment target:** Vercel (Next.js App Router) + managed PostgreSQL

## 1. Purpose

SongsDownload is a browser-based music ecosystem for discovery, catalog import, metadata intelligence, local library scanning, authorized acquisition, and NAS-ready organization.

The product keeps four operations strictly separate:

1. **Discover** a recording in a catalog.
2. **Identify** its metadata and identifiers.
3. **Find** an authorized audio source, if one exists.
4. **Acquire** an audio file only when the source explicitly permits it.

Catalog presence on Spotify, YouTube Music, Deezer, TIDAL, or Apple Music is never treated as download availability.

## 2. Architectural style

SongsDownload is a **modular monolith**:

- One Next.js application on Vercel.
- Clear module boundaries under `src/modules`.
- Shared kernel for auth, tenancy, errors, logging, and API envelopes.
- Provider adapters isolated from business logic.
- Browser workers for local audio work.
- PostgreSQL for cloud-coordinated state.

Microservices are deferred until measured scale requires extraction. Module interfaces are designed so extraction remains possible.

## 3. Runtime split

```
┌─────────────────────────────────────────────────────────────────┐
│ Browser (primary execution environment)                         │
│  UI · File System Access / fallbacks · Web Workers · WASM       │
│  IndexedDB (handles, scan state, local indexes)                  │
│  Local audio files never uploaded by default                    │
└──────────────────────────────┬──────────────────────────────────┘
                               │ HTTPS, authenticated APIs
┌──────────────────────────────▼──────────────────────────────────┐
│ Vercel Next.js modular monolith                                 │
│  Auth · Catalog proxy · Jobs coordination · Metadata records    │
│  Provider secrets stay server-side                              │
│  Short-lived Route Handlers only                                │
└───────────────┬───────────────────────────────┬─────────────────┘
                │                               │
        PostgreSQL (Neon/Vercel)         External official APIs
        catalog, jobs, prefs             MusicBrainz, Spotify, etc.
```

### Cloud responsibilities

- Authentication, sessions, tenant isolation.
- Catalog search and import orchestration.
- Persistence of collections, metadata records, scan reports, jobs, audit logs.
- Provider credential storage (encrypted).
- Rate limiting, health checks, administration.

### Browser responsibilities

- Directory selection and permission prompts.
- Recursive scan of granted folders only.
- Metadata extraction and writing.
- Hashing, fingerprinting, duplicate analysis.
- Organization, renaming, playlist file generation.
- Local playback of user-selected files.
- Recoverable local job state.

### Explicit non-responsibilities

- No desktop agent, daemon, Electron, Tauri, or mandatory local service.
- No DRM circumvention, stream ripping, or undocumented extraction.
- No unrestricted computer-wide scan.
- No default upload of local audio to Vercel Blob or the database.
- No long-running audio processing inside Vercel Functions.

## 4. Layering

| Layer | Location | Responsibility |
| --- | --- | --- |
| Presentation | `src/app`, `src/components` | Routes, UI, accessibility |
| Application | `src/modules/*/application` | Use cases, orchestration |
| Domain | `src/modules/*/domain` | Entities, rules, confidence, naming |
| Ports | `src/modules/*/ports` | Provider, storage, job interfaces |
| Adapters | `src/integrations`, `src/modules/*/adapters` | Official APIs, browser FS, IndexedDB |
| Infrastructure | `src/lib`, Prisma, workers | DB, crypto, logging, workers |

UI components do not contain business rules. Provider response shapes never leak into domain models; adapters normalize them.

## 5. Core domain operations

| Operation | Input | Output | Availability is independent |
| --- | --- | --- | --- |
| Discovery | Query, identifiers | Normalized catalog hits | Catalog only |
| Import | URL, ID, playlist, album | Internal collection | Catalog only |
| Preview | Collection | Reviewable track list | Shows acquisition state separately |
| Acquisition check | Track identity | Source + license + state | May be unavailable |
| Local scan | Granted directory | File index + issues | Local files only |
| Metadata repair | Scan + catalogs | Previewable suggestions | Never auto-applies ambiguous matches |
| Organization | Rules + files | Preview, then execute | Never silent overwrite |
| Playback | User-selected local file | Browser media playback | Permission-bound |

## 6. Data ownership

- Every private cloud record is owned by a `userId` (and optionally `organizationId` later).
- Local file paths are **not** globally meaningful to the server.
- Browser file handles live in IndexedDB, not as portable server references.
- Cloud records store: display names, relative paths when the user opts in, hashes, fingerprints, scan summaries, and job results.
- Full audio bytes stay on the user's device unless the user explicitly requests an upload feature and consents.

## 7. Provider independence

Business logic talks to:

- `CatalogProvider`
- `MetadataProvider`
- `ArtworkProvider`
- `LyricsProvider`
- `AcquisitionSource`
- `StorageProvider`

Adapters implement those ports. If a provider cannot legally or technically support a capability, the adapter reports `unsupported` with a documented reason. The UI surfaces that limitation.

## 8. Job model

Long work is modeled as jobs with:

- Job ID, type, owner, idempotency key
- States: `queued`, `running`, `paused`, `cancelled`, `failed`, `partial`, `completed`
- Per-item states
- Progress, error classification, retry policy
- Local execution for audio/filesystem work
- Server persistence of coordination records and results the user chooses to sync

Vercel Functions coordinate and persist. They do not decode thousands of audio files.

## 9. Security posture

- Secure-by-default sessions (Better Auth).
- Authorization on every private operation.
- Tenant isolation in queries and unique constraints.
- Zod validation on all inputs.
- Provider secrets never shipped to the browser.
- CSP, security headers, CSRF protections for cookie sessions.
- SSRF allowlists for any server-side fetch of user-supplied URLs.
- Path sanitization for generated filenames.
- Encrypted integration credentials.
- Audit logging for sensitive actions.

## 10. Related documents

- [Feasibility assessment](./feasibility.md)
- [Module boundaries](./module-boundaries.md)
- [Database design](./database.md)
- [Security model](./security-model.md)
- [Integration contracts](./integration-contracts.md)
- [Browser capabilities](./browser-capabilities.md)
- [Implementation plan](../implementation-plan.md)
- [Acceptance criteria](../acceptance-criteria.md)
- [ADRs](../decisions/)
