import { createClient } from "@supabase/supabase-js";

/**
 * Supabase project config. The publishable key is safe to ship in a browser:
 * all table access is blocked by RLS and the app only calls SECURITY DEFINER
 * RPC functions (see supabase/migrations).
 */
const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ?? "https://xweuywnywqfpjgqpezsn.supabase.co";
const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  "sb_publishable_Tp9hyx-_4qTOTclI7tbIsw_QkNlDJ1g";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});
