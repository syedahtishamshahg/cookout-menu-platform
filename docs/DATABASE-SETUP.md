# Database Setup

The `db/migrations/` directory is the **source of truth** for the schema. `db/schema.sql` is a
single-file snapshot of the result of all migrations and is checked for parity by `npm run verify:db`.

## Production setup

1. Create a Cloudflare D1 database named `cookout-menu`.
2. Put its id in `wrangler.toml` (`database_id`) or inject it at deploy time.
3. Apply every migration in order:

   ```bash
   npx wrangler d1 migrations apply cookout-menu --remote
   ```

4. Optionally seed categories (`db/seed.sql`) — the migrations already insert them safely with
   `INSERT OR IGNORE`.
5. Configure the runtime `DB` binding (`wrangler.toml`).
6. Keep credentials and secrets out of Git.

Do **not** apply `db/schema.sql` to production: it is a review snapshot, not a migration step.

## Rules

- Do not insert prices, nutrition, locations or hours unless the record has a source and a
  capture/verification date.
- Schema changes go through a new numbered migration first, then `db/schema.sql` is updated to match.
  `npm run verify:db` fails the build if the two drift.
- Back up important data before a destructive change. Migration `0011` copies unsourced nutrition rows
  to `nutrition_quarantine` before removing them.
