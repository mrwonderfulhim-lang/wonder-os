import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let authClient: SupabaseClient | null | undefined;

/**
 * Browser Supabase client dedicated to Auth (admin gate).
 * Unlike the dashboard data client, this one persists the session
 * (localStorage) and auto-refreshes tokens so the login survives reloads.
 * Uses only the public URL + anon key.
 */
export function getSupabaseAuthClient(): SupabaseClient | null {
  if (authClient !== undefined) return authClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    authClient = null;
    return authClient;
  }

  authClient = createClient(url, anonKey, {
    auth: { persistSession: true, autoRefreshToken: true },
  });
  return authClient;
}
