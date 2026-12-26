# Security

## Access control

- **No direct table access.** Every table in `public` has RLS enabled with no
  policies, and all privileges are revoked from `anon` and `authenticated`.
- **RPC-only browser API.** Only the public RPC functions listed in the README
  are granted to `anon`/`authenticated`. Internal helper functions (`_*`,
  finalization, JSON mappers) are not executable by browser roles.
- **SECURITY DEFINER hardening.** Backend functions pin `search_path` and are
  owned by `postgres`.
- **Identity.** Anonymous Supabase Auth users are created only on an explicit
  **Join the run** action. Each profile is bound to `auth.uid()`; one profile
  per auth user (`profiles.auth_user_id` unique).
- **Optional X handle.** Validated server-side (`[A-Za-z0-9_]{1,15}`), never
  required, omitted everywhere if blank, cleared by `forget_device()`.
- **Forget this device.** Anonymizes the profile (clears optional fields, sets
  `deleted_at`) while preserving historical participation counts, then signs
  the browser out locally.
- **Country data.** Optional self-reported country codes; invalid codes and
  `SY`/`KP` are excluded from country counters.

## Secrets

- Only the Supabase publishable key and project URL are shipped to the
  browser. The database password, service-role key, and any Supabase access
  tokens are kept out of the repository and out of build output.
- Never commit `.env*` files other than `.env.example`.
- Cloudflare Pages and Supabase credentials are managed in their dashboards;
  no deployment credentials are stored in the repo.

## Abuse limits and game integrity

- Check-ins are idempotent per participant per round and only accepted while
  the round is open according to Postgres server time.
- Human IDs are allocated atomically, unique per season.
- Eliminations are permanent; the schema enforces consistency between status,
  survived count, and eliminated round.
- `outage_grace_periods` and `audit_events` are append-only (triggers reject
  updates/deletes).
- No bots, simulated players, or local admin routes exist in production.
- Supabase Auth provides built-in rate limiting for anonymous sign-ins; review
  `Authentication → Rate Limits` in the dashboard before large launches.

## Reporting

Report vulnerabilities privately to the repository owner rather than opening a
public issue with exploit details.
