# ADR-006: Local-first audio processing

**Status:** Accepted  
**Date:** 2026-12-26

## Context

Vercel Functions have duration, memory, and payload limits. Users require privacy for personal libraries. Browser APIs can read and process granted files.

## Decision

Scan, hash, fingerprint, tag, organize, and play locally in workers. The cloud stores coordination data and user-approved metadata. Audio upload requires a distinct, consented feature.

## Consequences

- Large libraries do not flow through Vercel request bodies.
- Browser memory and worker limits become product constraints.
- Server jobs coordinate; they do not replace the browser engine.
