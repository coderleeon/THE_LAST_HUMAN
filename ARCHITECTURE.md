# Architecture

## Overview

```
Browser (static React SPA on Cloudflare Pages)
   │  supabase-js (publishable key)
   ▼
Supabase PostgREST
   │  RPC only (SECURITY DEFINER functions)
   ▼
Postgres tables (RLS enabled, no direct anon/authenticated access)
```

- **Frontend:** React 19 SPA built with Vite 8 and Tailwind CSS 4. Routing is a
  small History API client router (`src/lib/router.tsx`) covering `/`, `/play`,
  `/survivors`, `/certificate`, plus a 404 fallback. No server rendering.
- **Auth:** Supabase anonymous auth. A local session is read passively on the
  landing page; an anonymous user is only created when the visitor taps
  **Join the run**. `Forget this device` anonymizes the profile through
  `forget_device()` and signs out locally.
- **Backend:** one SQL migration defines all tables, constraints, triggers,
  views, and RPC functions. The SPA never queries tables directly.

## Data model

| Table | Role |
| --- | --- |
| `profiles` | Private player profile linked 1:1 to `auth.users.id`; optional X handle; soft-deleted/anonymized by `forget_device()` |
| `seasons` | Editions (official/experimental/beta) with lifecycle status and UTC timestamps (epoch ms) |
| `season_human_id_counters` | Atomic per-season Human ID allocator |
| `survival_rounds` | Seven rounds per edition with open/close times and status |
| `season_participants` | One entry per profile per edition: Human ID, alive/eliminated/survivor state, streak |
| `check_ins` | Idempotent one-per-participant-per-round check-ins |
| `eliminations` | Append-only record of missed-check-in eliminations |
| `round_finalizations` | Claim/lease rows making finalization safe to retry |
| `outage_grace_periods` | Append-only approved deadline extensions |
| `season_results` | Immutable final snapshot and survival rate (basis points) |
| `audit_events` | Append-only audit trail |
| `round_effective_deadlines` (view) | Round close time extended by any approved grace period |

## Server-authoritative behavior

All timestamps are generated inside Postgres with `clock_timestamp()`; client
clocks are only used to render countdowns. The key RPCs:

- `get_home_state` — finalizes due rounds, returns edition, counts, country
  counts (excluding `SY`/`KP`), recent joiners and check-ins.
- `get_run_dashboard` — ensures the caller's profile, finalizes due rounds,
  returns the current round/check-in position and full run state.
- `register_for_edition` — idempotent join; allocates the next Human ID under
  a row lock (`INSERT … ON CONFLICT DO UPDATE … RETURNING`); enforces
  registration deadline (for official editions: Round 1 start).
- `check_in` — validates alive status and an open round
  (`opens_at <= now < effective_closes_at`), inserts once, records audit.
- `get_today_check_ins` — finalizes due rounds, returns the currently open day
  and an ordered wall of everyone checked in that day (Human ID, country,
  check-in time, and `isMe` for the caller). It is public, like
  `list_survivors`; the `/play` UI polls it every 10 seconds and celebrates
  each successful check-in with the wall.
- Round finalization is idempotent and claim-based. It eliminates non-checked
  alive participants, promotes Round 7 finishers to survivors, writes the
  season result snapshot, and marks the season completed.

## Failure and abuse posture

- RLS + revoked privileges keep all tables private; only allowlisted RPCs are
  executable by `anon`/`authenticated`.
- Internal helpers (`_*`) have `EXECUTE` revoked from browser roles.
- Trusted server-side `SECURITY DEFINER` functions set `search_path`.
- No simulated players or local admin/beta endpoints exist in production.
