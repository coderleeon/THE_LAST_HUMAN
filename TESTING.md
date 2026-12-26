# Testing

## Automated checks available in the repo

```bash
npm run typecheck   # tsc --noEmit
npm run build       # typecheck + Vite production build
```

## Backend smoke check

1. Confirm anonymous sign-in is enabled in Supabase (`Authentication → Sign In
   / Providers`).
2. On the deployed site open `/`, then click **Join the run**.
3. `/play` should show the active edition and a **Join edition — get my Human
   ID** button.
4. Joining should assign the next Human ID, show it on the dashboard, and
   increase the live counts on `/` and `/play`.
5. Saving an X handle should display `Sharing as @handle` and include it on
   `/certificate` once a survivor.
6. **Forget this device** should return to `/?reset=1` with a wiped run and
   the homepage showing **Join the run** again.

## RPC checks

The public RPC surface can be exercised directly with `@supabase/supabase-js`:

- `get_home_state`, `list_survivors`, and `get_today_check_ins` work with the
  publishable key and no session.
- All other RPCs return a not-authenticated result without a session.
- Direct `select`/`insert` on tables returns a permission error for `anon` and
  `authenticated`.

## Manual UI checklist

- Landing page: header, countdown days, live counter, world map (hover/tap),
  rotating ticker, how-it-works, footer.
- `/play`: pre-registration, joined, checked-in, eliminated, survivor, and
  no-edition states; check-in celebration dialog and live "still alive today"
  wall; countdowns; share button; X handle; forget device.
- `/survivors`: empty state and survivor list.
- `/certificate`: redirects away for non-survivors; prints/saves for
  survivors.
- 404 fallback and SPA deep-link reloads (`/play`, `/survivors`,
  `/certificate`) on Cloudflare Pages.
- Mobile width (360px) and keyboard focus visibility.
