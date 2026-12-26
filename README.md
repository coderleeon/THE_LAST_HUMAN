# The Last Human

**7 Days. One Life. Survive the Year.**

The Last Human is a free, global, annual survival experiment. Players join an
edition, receive a Human ID, and check in once per UTC day for seven days.
Missing a day permanently eliminates that player from that edition. Anyone who
completes all seven rounds becomes an official survivor.

- Production: <https://thelasthuman.pages.dev>
- Repository: <https://github.com/coderleeon/THE_LAST_HUMAN>

## Stack

- **Frontend:** static React 19 + Vite + Tailwind CSS 4 SPA, deployed on
  Cloudflare Pages (no Next.js server, no Pages Functions, no Worker runtime).
- **Backend:** Supabase (Postgres, anonymous Auth, `SECURITY DEFINER` RPC
  functions). All game rules and timestamps are server-authoritative.
- **Database changes:** SQL migrations in `supabase/migrations/`.

## Product principle: zero login headache

There is no login, signup, password, email, or OAuth screen. One tap on
**Join the run** creates an anonymous Supabase session and drops the player
straight into `/play`. Clearing site data or using **Forget this device** starts
a fresh run.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Landing page, live global counter, world map, rotating ticker, rules |
| `/play` | Join the edition, get a Human ID, daily check-in with celebration + live "still alive today" wall, share proof of life |
| `/survivors` | Hall of Survivors for the latest completed/playable edition |
| `/certificate` | Printable survivor certificate (survivors only) |

## Game rules (summary)

- Annual edition: Dec 25 00:00 UTC through Jan 1 00:00 UTC (7 × 24h rounds).
- Registration closes when Round 1 begins.
- One check-in per participant per round; check-ins use server UTC time.
- Missed round = permanent elimination. Round 7 finishers = survivors.
- Rounds are finalized lazily and idempotently by the RPC layer (plus the
  scheduled Supabase Cron job); results are snapshotted in `season_results`.
- No simulated players are seeded in production.

## Local development

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # typecheck + production build to dist/
npm run preview  # preview the production build
```

The production Supabase URL and publishable key are embedded in
`src/lib/supabase.ts`. Publishable keys are browser-safe: direct table access
is blocked by RLS and privileges, and the app only calls the RPC functions
documented in `supabase/migrations/20261226000001_initial_schema.sql`.
Override them locally with `VITE_SUPABASE_URL` and
`VITE_SUPABASE_PUBLISHABLE_KEY` (see `.env.example`).

## Backend

- Supabase project ref: `xweuywnywqfpjgqpezsn` (region `ap-northeast-2`).
- Anonymous sign-ins are enabled; no other auth providers are required.
- Tables live in schema `public`, have RLS enabled with no policies, and have
  all privileges revoked from `anon` and `authenticated`. Browser access is
  limited to `GRANT EXECUTE` on the public RPC functions.
- Seeded edition: **2027 Edition** (official), registration open now and
  closing when Round 1 starts on Dec 25, 2027 at 00:00 UTC.

### RPC API

| Function | Caller | Purpose |
| --- | --- | --- |
| `get_home_state(p_visitor_country)` | public | Edition, counts, country counts, recent joiners/check-ins |
| `get_run_dashboard()` | authenticated | Profile, edition, rounds, participant, check-ins, live counts |
| `register_for_edition()` | authenticated | Idempotent registration + atomic Human ID allocation |
| `check_in()` | authenticated | Idempotent daily check-in for the open round |
| `set_x_handle(p_x_handle)` | authenticated | Save/clear optional X handle |
| `forget_device()` | authenticated | Anonymize profile and end the run |
| `list_survivors()` | public | Hall of Survivors |
| `get_today_check_ins()` | public | Current open day and the ordered "still alive today" check-in wall |
| `get_certificate()` | authenticated | Survivor certificate data |

## Project layout

```
index.html                 static entry
src/                       React SPA (pages, components, Supabase client)
src/globals.css            Tailwind 4 theme and animations
public/_redirects          Cloudflare Pages SPA fallback
supabase/migrations/       Postgres schema, RPCs, RLS, seed edition
```

See [DEPLOYMENT.md](./DEPLOYMENT.md), [ARCHITECTURE.md](./ARCHITECTURE.md),
[GAME_RULES.md](./GAME_RULES.md), and [SECURITY.md](./SECURITY.md).
