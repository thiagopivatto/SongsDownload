# Security and Privacy Model

## 1. Threat model (initial)

| Threat | Mitigation |
| --- | --- |
| Cross-user data access | Session required; every query filtered by `userId`; authorization tests |
| Stolen session | HTTP-only secure cookies, rotation, logout, optional MFA |
| Provider secret leakage | Secrets only in server env / encrypted DB columns; never `NEXT_PUBLIC_` |
| SSRF via import URL | Parse known provider URL patterns; server fetch allowlist; block private IPs |
| Path traversal in organizer | Sanitize path segments; reject `..`, absolute escapes, reserved names |
| XSS | React default escaping; CSP; no `dangerouslySetInnerHTML` for provider text |
| CSRF | SameSite cookies; Better Auth CSRF protections; origin checks on mutations |
| Injection | Prisma parameterized queries; Zod validation |
| Malicious filenames | Deterministic sanitizer; collision suffixes; no silent overwrite |
| Credential stuffing | Rate limits on auth routes; generic error messages |
| Local file exfiltration | Default local processing; explicit consent for any upload |
| Admin abuse | Role check on server; audit log |

## 2. Authentication

- Better Auth, database sessions.
- Email/password with verification.
- Password reset tokens, single use, expiry.
- OAuth only when client IDs are configured.
- Optional TOTP MFA.
- Account deletion cascades or anonymizes owned records.
- Data export produces a JSON archive of cloud-held personal data, not local audio.

## 3. Authorization

Roles:

- `user`
- `admin`

Policies:

- Users access only their rows.
- Admin routes live under `/admin` and `/api/v1/admin/*`.
- Integration credentials are readable only as redacted status, never as raw secrets, after save.

## 4. Tenant isolation

- UUID primary keys.
- `userId` on every private table.
- Composite unique constraints include `userId` where names can collide across users.
- Repository helpers require an authenticated actor.

Organization tenancy is reserved in the schema (`organizationId` nullable) but not activated in the first release.

## 5. Local file privacy

Default:

- Scan, hash, fingerprint, tag, organize: **local**.
- Cloud may receive: counts, job status, user-approved metadata records, optional relative paths if the user enables library sync.

Never default:

- Uploading audio bytes
- Uploading full directory listings with absolute OS paths
- Sending fingerprints to AcoustID without disclosing that a fingerprint (not the file) will be transmitted

The UI must state, for each operation, whether data stays on device.

## 6. Credential storage

- App-level provider keys: environment variables.
- User-connected OAuth tokens: encrypted at rest with `CREDENTIALS_ENCRYPTION_KEY` (AES-256-GCM).
- Logs redact tokens, cookies, and authorization headers.

## 7. Headers

Production responses include:

- `Content-Security-Policy`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Permissions-Policy` limiting unused powerful APIs
- HSTS on HTTPS deployments

Cross-origin isolation headers for multithreaded WASM are **not** enabled by default, because they break many third-party resources. Single-thread audio WASM is the baseline.

## 8. Rate limiting

- Auth endpoints: strict per IP + email.
- Search/import: per user.
- Provider adapters: honor upstream 429 and local budgets (MusicBrainz 1 req/s).

In-memory limits are acceptable for a single instance; production on Vercel should use a durable store (database or Vercel KV-compatible) once traffic requires it. The interface is abstracted from day one.

## 9. Audit

Audit events: login, logout, password change, integration connect/disconnect, library sync opt-in, metadata write confirmation, organization execute, account deletion, admin actions.

## 10. Secure development

- `.env.example` only; no real secrets in git.
- Dependency audit in CI.
- Security tests for IDOR, path traversal, XSS payloads in metadata fields, SSRF URL cases.
