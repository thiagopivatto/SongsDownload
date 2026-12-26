# ADR-002: Prisma and PostgreSQL

**Status:** Accepted  
**Date:** 2026-12-26

## Context

The schema has many related entities, tenant constraints, and migrations. The stack allows Prisma or Drizzle. Hosting is Vercel-compatible managed PostgreSQL.

## Decision

Use PostgreSQL with Prisma. Use a pooled connection string at runtime. Keep JSONB for justified unstructured payloads only.

## Consequences

- Schema-first migrations and a generated client.
- Serverless deployments must use pooling (Neon/Vercel pooler).
- Drizzle remains a possible later optimization, not a v1 requirement.
