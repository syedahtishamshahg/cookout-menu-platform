# Cook Out Menu Platform

Independent, unofficial Cook Out menu & price intelligence platform — menu, nutrition, location-aware
prices, location records, opening hours, correction submissions and an AI assistant.

> Not affiliated with, endorsed by, or operated by Cook Out Restaurants.
> The site is intentionally **pre-launch** until the gate in [docs/PRODUCTION-GATE.md](docs/PRODUCTION-GATE.md) passes.

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router) + React 19 + TypeScript |
| Hosting | Cloudflare Workers via `@opennextjs/cloudflare` |
| Database | Cloudflare D1 (SQLite), binding `DB` |
| AI | Cloudflare Workers AI, binding `AI` |
| Validation | Zod |
| Styling | One hand-written stylesheet (`src/app/globals.css`) |

## Quick start

```bash
npm ci                  # lockfile is committed; do not use `npm install`
npm run verify          # typecheck + lint + schema parity + link check
npm run preview         # local dev against the real Workers runtime
```

`npm run dev` alone is **not** enough for database pages: `getDatabase()` needs the Cloudflare
context, so `/menu`, `/nutrition`, `/menu/[slug]`, `/search` and every admin route require the
Workers runtime (`npm run preview`). Static pages render fine under `next dev`.

Set `NEXT_PUBLIC_SITE_URL` at build time to point canonical URLs, the sitemap and robots at your real
domain (it defaults to the `*.workers.dev` host in `src/lib/seo.ts`).

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Next dev server (no Cloudflare bindings) |
| `npm run preview` | Build + serve in the Workers runtime (use this for DB pages) |
| `npm run deploy` | Build + deploy to Cloudflare |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (flat config, `eslint-config-next`) |
| `npm run verify:db` | Applies all migrations to in-memory SQLite and asserts `schema.sql` parity + data rules |
| `npm run verify:links` | Fails if any internal `href` or sitemap path has no route |
| `npm run verify` | All of the above |
| `npm run cf-typegen` | Generate `CloudflareEnv` types from `wrangler.toml` |

## Architecture

```
src/app/**/page.tsx          routes (server components; DB pages are force-dynamic)
src/app/api/**/route.ts      public + admin JSON endpoints
src/lib/repository.ts        the only place that reads/writes D1
src/lib/db.ts                getCloudflareContext().env.DB accessor
src/lib/admin-auth.ts        sessions, password hashing, audit log
src/lib/rate-limit.ts        D1 fixed-window limiter (login, chat, submissions)
db/migrations/*.sql          schema source of truth
db/schema.sql                single-file snapshot of the migration result (parity-tested)
scripts/verify-db.cjs        parity + data-rule regression test
scripts/verify-links.cjs     broken internal link / sitemap regression test
```

Public reads are verified-only by construction:

- menu items: `status = 'active'`
- prices: `status = 'verified'` (unverified rows are stored but never rendered)
- locations: `status = 'active'` and always with a source + check date
- nutrition: joined to a `source_id`; unsourced rows are quarantined (migration 0011)

## Principles

- Independent/unofficial resource; never imply affiliation.
- Do not fabricate prices, nutrition, locations, reviews, authors, or sources.
- Location-specific data carries source/verification metadata.
- A missing value is shown as missing, never estimated.
- Build useful tools and structured information before scaling pages.

## Documentation

- [docs/STATUS.md](docs/STATUS.md) — current state and what changed
- [docs/DEPLOY-CHECKLIST.md](docs/DEPLOY-CHECKLIST.md) — exact deploy steps + smoke tests
- [docs/PRODUCTION-GATE.md](docs/PRODUCTION-GATE.md) — launch gate
- [docs/DATA-MODEL.md](docs/DATA-MODEL.md) — entities and trust rules
- [docs/NEXT-ACTION.md](docs/NEXT-ACTION.md) — what to do next
