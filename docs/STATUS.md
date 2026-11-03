# Status

_Last verified: 2026-11-03. Companion to [PRODUCTION-GATE.md](PRODUCTION-GATE.md)._

The repository is a **pre-launch** implementation. Everything below is checked by
`npm run verify` or by the deploy smoke tests, not by assertion.

## Verified locally

| Check | Command | Result |
|---|---|---|
| TypeScript | `npm run typecheck` | 0 errors |
| ESLint | `npm run lint` | 0 errors, 0 warnings |
| Schema/migration parity | `npm run verify:db` | 16 checks pass, 14 migrations apply cleanly |
| Internal links + sitemap | `npm run verify:links` | 42 hrefs, 29 routes, no dead paths |
| Production build | `next build` | compiles + prerenders (30 static routes) |

## What changed in this work session

### SEO / metadata
- Removed the blanket `alternates.canonical: "/"` from the root layout — it made every page claim to be
  the homepage. Canonicals are now set per route (including `layout.tsx` files for client-only routes).
- Fixed duplicated title suffixes (`… | Cook Out Menu | Cook Out Menu`).
- Added the missing `/methodology/` route that the homepage, footer, nutrition page and sitemap all
  linked to (it was a 404).
- `robots.txt` now disallows `/admin/` and `/api/`; admin/health/launch-check are `noindex`.
- Sitemap is generated from D1 and includes every published item with `lastModified`.

### Data honesty
- `0011_unsourced_data_quarantine.sql`: clears `Approx. $…` estimate strings, quarantines nutrition
  rows with no `source_id` (copied to `nutrition_quarantine` before deletion), and archives duplicate
  shake rows only when their richer `-milkshake` twin is active.
- Public reads are verified-only: `menu_items.status='active'`, `prices.status='verified'`.
- Every admin data entry (location, hours, price) requires a source and a check date.

### Schema
- `db/schema.sql` regenerated from the migrations and now parity-tested (`0012` closed the
  `location_hours` gap; `0014` made weekday hours unique so saves are upserts).
- `db/seed.sql` sort orders aligned with migrations `0004`/`0005`.

### Security
- D1-backed rate limiting: login (20/10min per IP, 8/15min per email), AI chat (40/hour per IP),
  submissions (5/hour per IP). Limiters fail open on infrastructure errors to avoid owner lockout.
- Login brute-force protection, honeypot on the correction form, hashed IPs (no raw IP stored).
- `/api/health/db` no longer exposes D1 internals.
- Every cookie-authenticated mutation rejects cross-origin requests (Origin check in addition to
  `SameSite=Lax`) — login, logout, products, articles, prices, locations and submission reviews.
- `.dev.vars`, `.wrangler/`, `.open-next/`, `cloudflare-env.d.ts` are gitignored.

### Features that were stubs and now work
| Feature | Before | Now |
|---|---|---|
| Contact / corrections | claimed to save, saved nothing | `POST /api/submissions` → `submissions` table → `/admin/reviews` |
| Review queue | in-memory array, always empty | real D1 list with accept / reject / in-review + audit log |
| Prices | static copy, no data path | verified-only public page + item cards + `/admin/prices` entry |
| Locations | hardcoded empty array | D1-backed `/locations` + `/admin/locations` entry |
| Hours | static text | D1-backed `/hours` from `location_hours` |

### Repo hygiene
- `package-lock.json` committed, dependency versions pinned (was all `"latest"`, no lockfile).
- `npm run lint` fixed for Next 16 (`next lint` was removed) via a flat ESLint config.
- CI now runs `npm ci`, lint, typecheck, `verify:db`, `verify:links`, build.
- Deleted dead code: `home-motion.tsx`, `data-repository.ts`, `lib/locations.ts`, `lib/admin.ts`.

## Migrations 0010–0014 (must be applied before deploying this code)

| Migration | Effect |
|---|---|
| `0010_rate_limits.sql` | creates `rate_limits` |
| `0011_unsourced_data_quarantine.sql` | **data-changing**: clears estimates, quarantines unsourced nutrition, archives duplicates |
| `0012_location_hours.sql` | creates `location_hours` |
| `0013_submissions.sql` | creates `submissions` |
| `0014_location_hours_unique.sql` | unique weekday hours (upsert) |

## Known gaps / risks

1. **The live deployment is ahead of this snapshot.** Production serves routes that do not exist here
   (`/shakes/`, `/guides/*`) and ~147 menu items versus ~95 created by the migrations. The `/shakes/`
   page publishes per-flavor calories and `$3.99–$4.69` prices with no source metadata — a direct
   violation of this project's own trust rule. That code must be reconciled or removed.
2. **Product imagery is hotlinked third-party stock** (Unsplash / Wikimedia) and several images are
   visibly wrong (e.g. a McDonald's nuggets photo on a Cook Out item). Licensing and accuracy need a
   pass; self-hosting is recommended.
3. **Canonical base URL** is now a single constant in `src/lib/seo.ts` (used by metadata, sitemap and
   robots), with a `NEXT_PUBLIC_SITE_URL` build-time override. It still defaults to the `*.workers.dev`
   host, so set the real domain before launch.
4. **Turnstile is not enabled** — rate limiting + honeypot only. Optional, but noted in the gate.
5. **No automated UI/e2e tests.** Logic is covered by typecheck, lint, schema and link checks.
6. **No per-form CSRF token.** SameSite=Lax plus the same-origin check on every mutation is the current
   model; a token would be needed only if the cookie policy changes.
7. `ADMIN_AUTH_SECRET` in `.dev.vars.example` is not read by the code (session tokens are random and
   stored hashed). Remove it from local env to avoid confusion.

## Merge note (2026-11-03)

This branch combines two diverged lines of work on top of the 21 Oct snapshot:

- **Production line (kept):** `/shakes`, `/guides/how-to-order`, `/menu/category/[slug]`, the expanded
  `src/lib/menu.ts` catalog, the verified-photo registry and the Google site-verification files.
- **Hardening line (added on top):** canonical/title/sitemap fixes, migrations `0010`-`0014`, rate
  limiting, same-origin checks, submissions, admin price/location/hour tools, verification scripts,
  pinned dependencies and the docs.

Data-honesty changes applied to the production line during the merge:

- `/shakes/` no longer prints per-flavor calories, protein or prices (they had no source).
- `/menu/prices/`, `/locations/` and `/hours/` render from D1 with a verified-only / empty-state policy
  instead of published benchmark numbers.
- `repository.ts` no longer stamps `verified_at` / `last_checked` with a hardcoded date, and publishes
  only `status = 'active'` rows.
- `/guides/allergens/` removed from the sitemap (no such page existed; it returned 404).

Verified after the merge: `typecheck`, `lint`, `verify:db` (18 checks) and `verify:links`
(32 routes / 49 hrefs) pass; `next build` compiles.
