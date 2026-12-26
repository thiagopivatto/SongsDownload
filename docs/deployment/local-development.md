# Local Development

## Prerequisites

- Node.js 22+
- npm 10+
- PostgreSQL 16+ reachable through `DATABASE_URL` (Neon, Prisma Postgres, local install, or another host)
- Docker is optional and is not required

## Setup

1. Copy `.env.example` to `.env.local`.
2. Set `DATABASE_URL`, `BETTER_AUTH_SECRET`, and `BETTER_AUTH_URL`. Prisma CLI also reads `.env`.
3. Install dependencies: `npm install`
4. Generate Prisma client: `npx prisma generate`
5. Apply schema: `npx prisma migrate dev`
6. Start: `npm run dev`

## NAS / network-share note

Turbopack creates junction points under `.next`. Some NAS and UNC shares reject those junctions (`os error 4390`). If `next dev` fails with a junction error, run the development server from a local disk copy of the repository, or use a local clone. Production `next build` on Vercel is unaffected.

## Provider credentials

MusicBrainz works with `MUSICBRAINZ_USER_AGENT` and `MUSICBRAINZ_CONTACT`. Other providers remain disabled until their keys are set. See `.env.example`.

## Tests

- Unit: `npm test`
- E2E: add Playwright later; current suite is Vitest unit tests

## Notes

This machine did not have Docker or a local PostgreSQL server at Phase 0. Development currently uses a temporary Prisma Postgres database. Claim it if the data should be kept.
