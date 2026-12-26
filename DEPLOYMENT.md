# Deployment

## Production

| Piece | Where | Details |
| --- | --- | --- |
| Frontend | Cloudflare Pages | Project `thelasthuman`, production URL <https://thelasthuman.pages.dev> |
| Source | GitHub | <https://github.com/coderleeon/THE_LAST_HUMAN> (`main`) |
| Backend | Supabase | Project `the-last-human`, ref `xweuywnywqfpjgqpezsn`, region `ap-northeast-2` |
| Database migrations | GitHub → Supabase integration | `supabase/migrations/*.sql` |

Every push to `main` rebuilds and redeploys the static frontend on Cloudflare
Pages and applies new SQL migrations to Supabase automatically.

## Cloudflare Pages build settings

| Setting | Value |
| --- | --- |
| Framework preset | None / Vite |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Production branch | `main` |
| Node version | `22` (from `.nvmrc`) |

`public/_redirects` contains `/* /index.html 200`, so `/play`, `/survivors`,
and `/certificate` resolve to the SPA. The app is 100% static: no Pages
Functions, no Workers, no server-side runtime env vars.

The Supabase URL and publishable key are compiled into the bundle from
`src/lib/supabase.ts` defaults (overridable with `VITE_SUPABASE_URL` and
`VITE_SUPABASE_PUBLISHABLE_KEY` in the Pages build environment). Publishable
keys are safe to expose; table privileges are revoked and only RPC functions
are callable.

## Supabase configuration

- Anonymous sign-ins: **enabled** (`Authentication → Sign In / Providers`).
- No email confirmation flow or OAuth providers are needed by the app.
- Site URL is set to `https://thelasthuman.pages.dev` (no email or OAuth
  redirects are used by the SPA).
- The Supabase GitHub integration watches `supabase/migrations/` on `main` and
  runs pending migrations.
- Applied migrations are tracked in `supabase_migrations.schema_migrations`.
  The initial schema and seed migration were applied manually before the
  integration was connected and recorded in that table; migration `0003` was
  applied automatically by the integration on push.

## Migrations

| File | Purpose |
| --- | --- |
| `20261226000001_initial_schema.sql` | Tables, constraints, triggers, views, RPC functions, RLS/privileges |
| `20261226000002_seed_2027_edition.sql` | First official edition: Dec 25–31, 2027, registration open |
| `20261226000003_schedule_finalization.sql` | Enables `pg_cron` and schedules `_finalize_playable_edition()` every 5 minutes |

Finalization is also triggered lazily by every public/authenticated RPC, so
missed cron runs never block or reopen rounds. Cron is an optimization only.

## Manual operations

```bash
npm ci
npm run build           # typecheck + build dist/
npx vite preview        # preview production build locally
```

Database changes must go through a new SQL file in `supabase/migrations/`.
Use the Supabase SQL editor or the pooler connection when applying a migration
by hand; never edit an applied migration.

To activate a future edition, add a new migration with the next year's
`seasons` row and its seven `survival_rounds` rows. Only one non-cancelled
official edition per year is allowed, and only one edition is surfaced at a
time (registration open → active → completed, newest first).
