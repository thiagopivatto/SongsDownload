# ADR-007: MusicBrainz as the primary open metadata source

**Status:** Accepted  
**Date:** 2026-12-26

## Context

Commercial catalog APIs require credentials and have restrictive terms. MusicBrainz provides official search, lookup, ISRC resolution, and MBIDs without an API key, with a documented rate limit and User-Agent requirement.

## Decision

Implement MusicBrainz and Cover Art Archive as the first live providers. Use them for discovery, identifier resolution, and metadata repair. Commercial providers enrich results when configured.

## Consequences

- The product can search real catalogs before commercial keys exist.
- All MusicBrainz traffic is queued at ~1 request/second with a compliant User-Agent.
- Cover art use follows Cover Art Archive terms.
