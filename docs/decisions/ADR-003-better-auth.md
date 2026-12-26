# ADR-003: Better Auth for authentication

**Status:** Accepted  
**Date:** 2026-12-26

## Context

The product needs email/password, sessions, verification, recovery, optional OAuth, and optional MFA, compatible with Next.js and Vercel.

## Decision

Use Better Auth with the Prisma adapter and HTTP-only cookie sessions. OAuth providers activate only when credentials exist. Email verification and recovery require a configured mail sender.

## Consequences

- Less custom security code.
- Auth tables follow Better Auth's schema, extended with application fields such as `role`.
- Local development without email still allows sign-in if verification is not required; production requires verification.
