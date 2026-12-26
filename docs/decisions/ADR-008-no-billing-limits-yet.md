# ADR-008: Subscription architecture without artificial limits

**Status:** Accepted  
**Date:** 2026-12-26

## Context

The product must be SaaS-ready, but billing requirements are not defined. Artificial free-tier caps would obstruct development and testing.

## Decision

Persist subscription records and enforce limits only through a server-side policy module. Until billing is activated, the policy allows authenticated usage and records the plan as `unrestricted_dev` or `free` without blocking core workflows.

## Consequences

- Schema and admin views can show plans.
- Frontend checks are never the only gate.
- Real quotas can be enabled later without rewriting modules.
