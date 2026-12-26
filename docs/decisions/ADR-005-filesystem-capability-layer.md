# ADR-005: Explicit local filesystem capability layer

**Status:** Accepted  
**Date:** 2026-12-26

## Context

File System Access pickers work in Chromium, not in Firefox or Safari. The product must remain browser-only.

## Decision

Implement a capability layer:

- Chromium: directory picker, optional write, in-place organize.
- Other browsers: directory/file input, local processing, ZIP/download export, reimport.

Never scan without an explicit user selection. Persist handles only in IndexedDB.

## Consequences

- Feature parity across browsers is not promised.
- Compatibility UI is a first-class screen.
- Organizer execute is capability-gated.
