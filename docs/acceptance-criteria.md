# Acceptance Criteria

A criterion is met only when demonstrated with real behavior. Interface-only work does not count.

## Product criteria

| # | Criterion | Phase | Evidence |
| --- | --- | --- | --- |
| 1 | User can register and authenticate | 1 | Auth integration test + manual flow |
| 2 | User can search supported catalogs | 3 | Live MusicBrainz search |
| 3 | User can import a single track | 4 | Persisted collection |
| 4 | User can import a complete album | 4 | Album tracks normalized |
| 5 | User can import an artist discography where provider data permits | 4 | MusicBrainz browse/release groups |
| 6 | User can import supported playlists | 4 | Provider-dependent; Spotify owner-only contents documented |
| 7 | User can review a complete preview | 4 | Preview UI with real fields |
| 8 | User can identify tracks with authorized audio sources | 9 | Acquisition state independent of catalog |
| 9 | User can select a local music directory | 5 | Picker or fallback |
| 10 | Browser can scan supported files within granted permissions | 7 | Real file walk |
| 11 | Application can identify missing metadata | 7 | Scan issues from extracted tags |
| 12 | Application can suggest metadata corrections | 6–7 | Provider-backed suggestions |
| 13 | User can preview metadata changes | 6 | Diff before write |
| 14 | User can apply approved changes to supported files | 6 | In-place or exported tagged files |
| 15 | Application can detect potential duplicates | 7 | Hash/fingerprint/metadata groups |
| 16 | Application can organize files using configurable rules | 8 | Preview + execute |
| 17 | Application can create local playlist files | 8 | M3U8 output |
| 18 | Application can generate a detailed scan report | 7 | Report from scan results |
| 19 | Application can recover interrupted operations where supported | 5–7 | Checkpoint resume |
| 20 | Application does not upload local audio without explicit consent | 5–7 | Network review / code path |
| 21 | Application works through supported browser capabilities | 5 | Capability detection |
| 22 | Unsupported capabilities have documented fallbacks | 5 | Compatibility screen |
| 23 | Application can be deployed on Vercel | 11 | Build + docs |
| 24 | Application has automated tests | 1–11 | CI |
| 25 | Application has no fake core functionality | all | Review |

## Phase 0 acceptance

- Requirements validated against official APIs and browser limits.
- Unsupported capabilities documented.
- Architecture, schema, security model, contracts, ADRs, plan, and criteria exist.

## Phase 1 acceptance

- Repository builds with TypeScript strict mode.
- Environment variables validated.
- Database schema migrates.
- Auth pages function against a real database.
- Dashboard shell is reachable only when authenticated.
- Health endpoint works.
- Unit tests run in CI configuration.
