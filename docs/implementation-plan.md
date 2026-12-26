# Implementation Plan

Work proceeds phase by phase. A phase is complete only when its acceptance criteria pass.

## Phase 0 — Architecture and feasibility

**Deliverables:** this document set, ADRs, schema design, contracts, security model.  
**Status:** complete (documentation).  
**Limitations:** credentials for commercial providers are not present in the repository.

## Phase 1 — Foundation

**Deliverables:** Next.js app, TypeScript strict, Tailwind, shadcn/ui, Prisma schema, Better Auth, env validation, dashboard shell, health check, Vitest, CI.  
**Acceptance:** app boots; unauthenticated users redirected; register/login pages exist; `/api/v1/health` reports app and database status; tests run.  
**Depends on:** `DATABASE_URL`, `BETTER_AUTH_SECRET`.  
**Status:** complete for local development. Email delivery, MFA, and production OAuth still need provider configuration.

## Phase 2 — Design system and dashboard

**Deliverables:** navigation, tokens, responsive shell, empty/loading/error states, music presentational components, dashboard metrics from real queries (zeros when empty).  
**Acceptance:** all primary nav routes render; no fake statistics.  
**Status:** complete. Dashboard counts come from the database and the local browser index.

## Phase 3 — Provider integration

**Deliverables:** provider registry, MusicBrainz + Cover Art Archive live adapters, credential-gated adapters for other providers, diagnostics page.  
**Acceptance:** search returns real MusicBrainz results; unconfigured providers show configuration state, not mock catalogs.  
**Status:** MusicBrainz, Cover Art Archive, Internet Archive, and credential-gated Spotify lookup are live. Deezer, TIDAL, Apple Music, YouTube, Discogs, AcoustID, and Jamendo stay disabled until keys exist.

## Phase 4 — Collection import and preview

**Deliverables:** URL/ID import, normalization, preview, selection, filters.  
**Acceptance:** album/track import from a configured catalog provider produces a persisted collection and accurate preview; acquisition column is independent.  
**Status:** MusicBrainz album, recording, and artist release-group import persists and previews. Artist discography import lists release groups; expanding every release into tracks is a follow-up.

## Phase 5 — Local filesystem engine

**Deliverables:** capability detection, pickers, fallbacks, IndexedDB, workers.  
**Acceptance:** Chromium can grant a directory; Firefox/Safari get documented fallbacks; no scan without user selection.  
**Status:** capability detection, directory picker, file fallback, IndexedDB, and bounded local scanning are implemented. A user must still grant a folder in their own browser.

## Phase 6 — Metadata engine

**Deliverables:** format detection, extraction, provenance, reconciliation, confidence, write path.  
**Acceptance:** local files show real extracted tags; writes preview before apply.  
**Status:** browser tag extraction and approved writes are implemented. Chromaprint and WebGPU analysis are not implemented.

## Phase 7 — Library scanner

**Deliverables:** incremental scan, missing metadata, artwork flags, reports, cancel/resume.  
**Acceptance:** scan of a user folder produces real counts and a report; files are not uploaded.  
**Status:** local scan, missing-metadata flags, cancel, and local job history are implemented. Cloud sync of the index is off by default.

## Phase 8 — Organization engine

**Deliverables:** templates, sanitizer, preview, execute, collision handling, transaction log, rollback where possible, M3U8 export.  
**Acceptance:** preview matches planned paths; existing files are not silently overwritten.  
**Status:** preview, collision suffixes, in-place copy when write permission exists, and ZIP fallback are implemented. Full rollback of every move is not yet stored as a server transaction.

## Phase 9 — Acquisition workflows

**Deliverables:** user-file import, Jamendo and Internet Archive adapters with license checks, availability states.  
**Acceptance:** streaming catalogs never show as downloadable; permitted sources can be acquired in-browser.  
**Status:** Internet Archive search checks licenses before offering files. Jamendo waits for a client ID. Streaming catalogs stay non-downloadable.

## Phase 10 — Personal music player

**Deliverables:** local playback, queue, shortcuts.  
**Acceptance:** user-selected local files play with standard controls.  
**Status:** local file and indexed-library playback, queue, and keyboard shortcuts are implemented. NAS streaming is a future adapter, not a live connection.

## Phase 11 — Hardening and production

**Deliverables:** security tests, CI, Sentry wiring, deployment docs, accessibility pass, production readiness review.  
**Acceptance:** product acceptance criteria reviewed honestly; known gaps listed.  
**Status:** unit tests, lint, health checks, and security headers are in place. Playwright, Sentry, admin UI, MFA, and production email delivery remain open.

## Sequencing notes

MusicBrainz is the first live catalog because it needs no commercial API key. Streaming providers are implemented as real adapters that activate when credentials exist. Local library features do not depend on those credentials.
