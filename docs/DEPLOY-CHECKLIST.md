# Deploy Checklist

Run these steps in order before deploying. Everything here has been verified
locally with `typecheck`, `lint` and a production compile.

## 0. One-time

```bash
npm ci
```

## 1. Apply the new migrations (REQUIRED before deploying this code)

```bash
npx wrangler d1 migrations apply cookout-menu --remote
```

| Migration | What it does |
|---|---|
| `0010_rate_limits.sql` | Adds the `rate_limits` table used by the login and AI-chat limiters |
| `0011_unsourced_data_quarantine.sql` | Clears estimated `price_text` strings, quarantines nutrition rows with no `source_id`, archives 9 duplicate shake rows **only** when the richer `-milkshake` twin is active |
| `0012_location_hours.sql` | Creates `location_hours`, which `schema.sql` declared but no migration ever created |
| `0013_submissions.sql` | Creates `submissions` so the contact form persists corrections (previously it stored nothing) |
| `0014_location_hours_unique.sql` | Makes weekday hours a unique upsert key instead of allowing duplicate schedules |

If 0010 is skipped the rate limiters fail **open** (they log a warning and allow
the request) — login and chat keep working, but brute-force protection is not
active. Apply the migration anyway.

`0011` is the only data-changing migration. It copies unsourced nutrition into
`nutrition_quarantine` before deleting, and the price/status changes are
reversible by hand.

## 2. Verify locally

```bash
npm run typecheck   # expect: no output, exit 0
npm run lint        # expect: no output, exit 0
npm run verify:db   # schema/migration parity + quarantine rules
npm run build
```

## 3. Deploy

```bash
npm run deploy
```

## 4. Post-deploy smoke test

| Check | Expected |
|---|---|
| `/api/health/db` | `{"ok":true,"database":"connected"}` — no D1 internals |
| `/sitemap.xml` | item URLs present, every listed URL returns 200 |
| `/search/` | shows "N items indexed" (same N as `/menu/`), and finds an item that was never in the old hardcoded list — e.g. search "quesadilla" |
| `/methodology/` | 200 (was a 404 linked from the homepage) |
| `/menu/` | `inactive` items no longer listed; duplicate `*-shake` items archived |
| `/menu/banana-milkshake` | 200; `/menu/banana-shake` now 404 (duplicate archived) |
| `/robots.txt` | `Disallow: /admin/` and `Disallow: /api/` |
| `/admin/` | redirects to login; sends `noindex` |
| `/contact/` → submit a correction | 200 `{"ok":true}` and the row appears in `/admin/reviews` (logged in) |
| `/contact/` → submit 6 times within an hour | 6th response is 429 with `Retry-After` |
| `/menu/prices/` | shows the verified-only policy; no "Approx. $…" estimates |
| `/locations/` | honest empty state (no fabricated addresses) |
| Item page with no verified price | still says "not published here until source-verified" |
| `/admin/prices` (logged in) | price form loads; adding a price **with** a verification date makes it appear on `/menu/prices/` |
| `/admin/prices` → save with blank "Verified on" | saved as `unverified` and stays off the public page |
| `/admin/reviews` → Accept / Reject | status changes and is recorded in `admin_audit_log` |
| `/hours/` | honest empty state until a verified schedule exists |
| `/admin/locations` → add a location with a source | appears on `/locations/` immediately |
| `/admin/locations` → save the same weekday twice | one row per weekday; values update instead of duplicating |
| `/admin/prices` after adding a location | the new location appears in the price form dropdown |
| Item page `<title>` | single `| Cook Out Menu` suffix |
| View source `/menu/` | canonical is `/menu/`, not `/` |
| 5 bad logins in a row | 429 with `Retry-After` |

## Rollback

Worker: redeploy the previous deployment from the Cloudflare dashboard.
Database: migration 0010 is additive (`CREATE TABLE IF NOT EXISTS`), so leaving
the `rate_limits` table in place after a code rollback is harmless.
