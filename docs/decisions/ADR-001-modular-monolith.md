# ADR-001: Modular monolith on Next.js

**Status:** Accepted  
**Date:** 2026-12-26

## Context

The product needs auth, catalog integrations, jobs, and a rich UI, deployed on Vercel. Microservices would add operational cost without a current scaling need.

## Decision

Build a TypeScript modular monolith with Next.js App Router. Modules live under `src/modules` with explicit ports. Extract services later only if measured load requires it.

## Consequences

- Single deployable unit.
- Shared database transactions remain simple.
- Discipline is required to keep module boundaries intact.
