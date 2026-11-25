# Cloudflare Setup

## 1. Create D1
Create a D1 database named `cookout-menu` in the intended Cloudflare account.

## 2. Configure binding
The binding lives in `wrangler.toml`:

```toml
[[d1_databases]]
binding = "DB"
database_name = "cookout-menu"
database_id = "<your database id>"
migrations_dir = "db/migrations"
```

`wrangler.toml` is committed in this repository and contains the database **id** (not a credential).
If you prefer environment-specific config, keep the real `database_id` out of Git and inject it at
deploy time.

## 3. Apply migrations
The `db/migrations/` directory is the source of truth. Do **not** apply `db/schema.sql` to production —
it exists so the schema can be reviewed in one file and is parity-tested against the migrations.

```bash
npx wrangler d1 migrations apply cookout-menu --remote
```

Migrations `0010`–`0014` are required before deploying the current code. See
[DEPLOY-CHECKLIST.md](DEPLOY-CHECKLIST.md).

## 4. Runtime
The Worker exposes the D1 binding as `DB` (see `wrangler.toml` and `src/lib/db.ts`). All database
access goes through `src/lib/repository.ts`, server-side only.

## 5. Secrets
Set these as Worker secrets (never in source or client code):

| Secret | Purpose |
|---|---|
| `OWNER_EMAIL` | allowlist for owner registration and login |
| `RESEND_API_KEY` | sends the registration verification code |
| `RESEND_FROM_EMAIL` | sender address for that code |

`ADMIN_AUTH_SECRET` is not used by the current code. Turnstile is not enabled; the correction form is
protected by rate limiting and a honeypot instead.

## 6. Pre-launch verification
Confirm:

- D1 queries succeed (`/api/health/db`).
- all migrations are applied (`wrangler d1 migrations list cookout-menu --remote`).
- admin registration/login works server-side.
- public forms are rate-limited (submit 6 corrections within an hour → the 6th returns 429).
- the production domain is configured and canonical URLs point at it.
