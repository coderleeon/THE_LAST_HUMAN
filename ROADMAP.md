# Status

## Live

- Static React + Vite SPA on Cloudflare Pages.
- Supabase Postgres/Auth/RPC backend with the full survival engine: editions,
  rounds, atomic Human IDs, idempotent check-ins, eliminations, survivors,
  results snapshots, grace periods, audit events, optional X handle, forget
  device, Hall of Survivors, survivor certificate.
- GitHub auto-deploy: Cloudflare Pages builds on push to `main`; Supabase
  applies new `supabase/migrations/` files on push to `main`.
- First official edition seeded: **2027 Edition**, Dec 25–31, 2027 (UTC),
  registration open now.

## Deliberately out of scope for now

- Simulated players/bots in production.
- Next.js, Cloudflare Workers/Pages Functions, D1, local beta admin routes.
- Email/password or OAuth login flows.
- Paid services.
- The 2026 official edition (skipped; 2027 is the first official edition).
