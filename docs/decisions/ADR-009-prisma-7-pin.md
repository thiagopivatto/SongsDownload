# ADR-009: Pin Prisma ORM 7

**Status:** Accepted  
**Date:** 2026-12-26

## Context

npm `latest` for Prisma is 8.x, which replaces `schema.prisma` with a contract format and a different client runtime. The product specification requires `prisma/schema.prisma`. Better Auth's Prisma adapter currently supports Prisma Client and documents Prisma 8 as unsupported.

## Decision

Pin `prisma`, `@prisma/client`, and `@prisma/adapter-pg` to the Prisma 7 line (`7.10.1` at the time of writing). Keep `prisma/schema.prisma` and Prisma Migrate.

## Consequences

- Auth, schema, and migrations follow the specified project structure.
- Prisma 8 can be reconsidered after Better Auth supports it and a migration path exists.
- This is a documented substitution required by auth compatibility and the specified schema layout.
