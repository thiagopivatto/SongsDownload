# Vercel deployment

1. Create a Vercel project from this repository.
2. Provision managed PostgreSQL and set `DATABASE_URL` to the pooled connection string.
3. Set `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, and `NEXT_PUBLIC_APP_URL` to the production URL.
4. Set `MUSICBRAINZ_USER_AGENT` and `MUSICBRAINZ_CONTACT`.
5. Add commercial provider credentials only when those integrations should be enabled.
6. Run production migrations with `npx prisma migrate deploy` against the direct database URL.
7. Confirm `/api/v1/health` returns `database: up`.

Vercel Functions must not process audio libraries. Local scanning and tagging run in the browser.
