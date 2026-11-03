# Next Action

The repository side is done and verified. What remains is external configuration and deployment.

## 1. Apply migrations (required before deploying this code)

```bash
npx wrangler d1 migrations apply cookout-menu --remote
```

This applies `0010`–`0014`. See [DEPLOY-CHECKLIST.md](DEPLOY-CHECKLIST.md) for what each one does.

## 2. Confirm Worker secrets

| Secret | Used for |
|---|---|
| `OWNER_EMAIL` | allowlist for owner registration / login |
| `RESEND_API_KEY` | sending the registration verification code |
| `RESEND_FROM_EMAIL` | sender address for that code |

`ADMIN_AUTH_SECRET` is **not used** by the current code — do not add it.

## 3. Exercise the data chain once (logged in as owner)

1. `/admin/locations` → add one location with a source and today's check date.
2. `/admin/locations` → add its weekday hours.
3. `/admin/prices` → add one price **with** a verification date.
4. Confirm it appears on `/menu/prices/`, `/locations/`, `/hours/` and the item page.

## 4. Deploy and smoke test

```bash
npm run deploy
```

Run the smoke-test table in [DEPLOY-CHECKLIST.md](DEPLOY-CHECKLIST.md).

## 5. Reconcile the live code with this repository

Production currently serves `/shakes/` and `/guides/*`, which do not exist in this snapshot, and a
catalog of ~147 items. Until that code is merged back into a repository state:

- the shake nutrition and price claims on `/shakes/` remain unsourced and must be fixed or removed;
- future deploys from this snapshot will **remove** those routes and the extra catalog rows from the
  rendered site (the rows stay in the database).

Decide which direction wins before the next deploy.

## 6. Then (post-launch readiness)

- Search Console + Bing Webmaster verification, submit the sitemap.
- Replace hotlinked stock imagery with licensed, self-hosted assets.
- Move the canonical base URL to the real production domain.
- Optional: enable Cloudflare Turnstile on the correction form.
- Accessibility, Core Web Vitals and legal/privacy review against the real deployment.
