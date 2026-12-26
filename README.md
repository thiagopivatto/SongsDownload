# SongsDownload

Browser-based music discovery, metadata intelligence, and local library management.

SongsDownload treats catalog discovery, metadata identification, authorized source checks, and audio acquisition as separate operations. A track on Spotify, YouTube, Deezer, TIDAL, or Apple Music is not treated as a downloadable file.

## Current status

- Phase 0 architecture documents are in `docs/`.
- Authentication, dashboard, live MusicBrainz search, catalog import/preview, local scanning, metadata repair, duplicate detection, organization preview, playlist export, authorized-source search, and local playback are implemented.
- Streaming providers remain catalog-only. Spotify import works when credentials are set. Other commercial APIs stay disabled until configured.
- Local audio is processed in the browser and is not uploaded by default.

## Requirements

- Node.js 22+
- PostgreSQL connection string
- npm

## Setup

```bash
cp .env.example .env.local
```

Set `DATABASE_URL`, `BETTER_AUTH_SECRET`, and `BETTER_AUTH_URL`. Prisma CLI also reads `DATABASE_URL` from `.env`.

```bash
npm install
npx prisma migrate dev
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

- `npm run dev` — development server
- `npm test` — unit tests
- `npm run lint` — ESLint
- `npm run db:migrate` — create/apply migrations
- `npm run build` — production build

## Documentation

- [Architecture overview](docs/architecture/overview.md)
- [Feasibility assessment](docs/architecture/feasibility.md)
- [Local development](docs/deployment/local-development.md)
- [Provider capabilities](docs/integrations/provider-capabilities.md)
- [Browser and privacy](docs/user-guides/browser-and-privacy.md)

## Deployment

The app is designed for Vercel plus managed PostgreSQL. Do not upload local music libraries to Vercel Blob. See `docs/deployment/local-development.md`.
