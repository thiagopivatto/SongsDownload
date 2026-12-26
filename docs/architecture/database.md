# Database Design

**Engine:** PostgreSQL  
**ORM:** Prisma  
**IDs:** UUID  
**Tenancy:** `userId` on private records  
**Local files:** metadata and references only; no audio blobs

Better Auth owns `user`, `session`, `account`, and `verification` tables. Application tables reference `user.id`.

## Design rules

- Foreign keys everywhere relationships exist.
- Unique constraints for provider identities and per-user natural keys.
- Indexes for owner + status, owner + updated time, and lookup identifiers (ISRC, MBID).
- JSONB only for provider raw snapshots, job payloads, and preference documents that are not queried relationally.
- Soft delete only for user-facing catalog collections where undo matters; otherwise hard delete with audit.
- Transactions for import confirmation, metadata apply, and organization job completion.
- No raw `FileSystemHandle` persisted server-side.

## Entity groups

### Identity and SaaS

- **User** — Better Auth user; `role` (`user` \| `admin`)
- **Account** — OAuth / credential accounts
- **Session**
- **Verification**
- **UserPreference** — language, time zone, theme, quality profile, organization template, cloud sync flags
- **Subscription** — plan, status, period; limits enforced server-side when billing is activated
- **Integration** — provider connection status per user
- **IntegrationCredential** — encrypted tokens
- **MusicProvider** — registry of known providers and capability flags
- **Notification**
- **AuditLog**
- **FeatureFlag** — admin configuration

### Catalog

- **Artist**, **ArtistAlias**
- **Album**, **AlbumArtist**
- **Track**, **TrackArtist**, **TrackIdentifier**
- **Genre**, **TrackGenre**
- **Artwork**
- **LyricsReference**
- **MetadataSource**
- **TrackMetadata** — field-level value, source, confidence, retrievedAt, verified, userOverride
- **MetadataConflict**

Catalog rows imported by a user are user-owned copies/snapshots, not a global shared writeable catalog in v1. A later shared cache table may store public provider payloads keyed by provider + external ID.

### Collections and playlists

- **Collection**, **CollectionItem**
- **Playlist**, **PlaylistTrack**

### Local library (cloud index)

- **LocalLibrary** — user library definition, capability mode, last scan
- **StorageLocation** — abstract target: local, external, mounted network
- **LocalFolder** — relative path labels the user chose to sync
- **LocalFile** — display name, relative path (optional), size, hash, format, duration
- **LocalFileMetadata** — extracted tags snapshot

Absolute OS paths are stored only if the user opts in. Default is relative path + filename.

### Jobs and operations

- **ScanJob**, **ScanResult**
- **MetadataRepairJob**, **MetadataRepairSuggestion**
- **DuplicateGroup** (+ members)
- **AcquisitionSource**, **AcquisitionJob**
- **ProcessingJob**, **ProcessingTask**
- **DownloadHistory** — authorized acquisitions only
- **FileOperation**, **FileOperationHistory** — organizer transaction log

## Key relationships

```
User 1──* Collection 1──* CollectionItem *──1 Track
User 1──* LocalLibrary 1──* LocalFile 1──1 LocalFileMetadata
User 1──* ScanJob 1──* ScanResult *──1 LocalFile
Track 1──* TrackMetadata *──1 MetadataSource
Track 1──* TrackIdentifier
Album 1──* Track
Playlist 1──* PlaylistTrack *──1 Track
ProcessingJob 1──* ProcessingTask
```

## Acquisition state

Stored on collection items and acquisition jobs:

`NOT_CHECKED | SEARCHING | SOURCE_FOUND | AVAILABLE | REQUIRES_PURCHASE | REQUIRES_AUTHORIZATION | NOT_AVAILABLE | FAILED | COMPLETED | SKIPPED`

## Indexes (minimum)

- `TrackIdentifier (type, value)`
- `LocalFile (libraryId, contentHash)`
- `LocalFile (libraryId, relativePath)` unique when path present
- `Collection (userId, createdAt)`
- `ProcessingJob (userId, status, createdAt)`
- `AuditLog (userId, createdAt)`
- `Integration (userId, providerId)` unique

## What is not stored

- Full audio files
- Browser filesystem handles
- Provider client secrets in plaintext
- Fabricated quality or download URLs
