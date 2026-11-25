# Production Gate

Status as of 2026-11-03. Evidence commands: `npm run verify`, plus the smoke tests in
[DEPLOY-CHECKLIST.md](DEPLOY-CHECKLIST.md).

## Engineering gate

- [x] CI typecheck passes.
- [x] CI production build passes.
- [x] Real D1 binding configured (`DB`, verified by `/api/health/db`).
- [ ] Migrations `0010`–`0014` applied to the intended database. **← required before deploying this code**
- [x] No secrets committed (`wrangler.toml` holds a database id, not a credential; `.dev.vars` ignored).
- [x] Admin authentication and server-side authorization enabled.
- [x] Public submissions persisted server-side and rate-limited.
- [ ] Turnstile enabled where appropriate (rate limiting + honeypot are active instead).
- [ ] Verified sources attached to every published price / nutrition / location record
      (migrations now enforce the rules; the existing catalog still needs a source review).
- [ ] Backup/export procedure tested.

## SEO gate

- [x] Sitemap generated from published data; internal links checked in CI.
- [x] Canonical URLs are per-route (the blanket homepage canonical was removed).
- [x] `robots.txt` excludes `/admin/` and `/api/`.
- [x] Canonical base URL centralized in one constant (`NEXT_PUBLIC_SITE_URL` override available).
- [ ] Production domain set via `NEXT_PUBLIC_SITE_URL` before launch (currently defaults to the `*.workers.dev` host).
- [ ] Search Console and Bing Webmaster configured.
- [ ] Sitemap submitted after the first production deploy.

## Content gate

- [ ] `/shakes/` per-flavor calories and prices either sourced or removed (live code, not in this repo).
- [ ] Product imagery replaced with licensed, correct, self-hosted assets.
- [ ] Legal/privacy copy reviewed for the actual production stack.

## Quality gate

- [ ] Mobile, accessibility and Core Web Vitals QA against the real deployment.
- [ ] One real end-to-end data entry (location → hours → verified price) confirmed in production.

A green GitHub build alone does not mean the site is production-ready.
