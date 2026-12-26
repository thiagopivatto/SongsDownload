# ADR-004: Separate catalog identity from audio acquisition

**Status:** Accepted  
**Date:** 2026-12-26

## Context

Spotify, YouTube, Deezer, TIDAL, and Apple Music expose catalog APIs and prohibit or omit audio download. Equating catalog hits with downloadable files would be false and unlawful.

## Decision

Model discovery, metadata, source identification, and acquisition as separate states. Streaming providers are catalog adapters with `audioDownload: false`. Acquisition sources are limited to user-owned files, public-domain/CC archives with per-item license checks, and other explicitly permitting sources.

Unofficial extraction APIs are rejected.

## Consequences

- Preview UI always shows acquisition independently.
- Many imported commercial tracks will correctly show `not_available` or `requires_purchase`.
- The product remains a library and metadata system even when no download exists.
