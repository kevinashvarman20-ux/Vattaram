import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { env } from "@/utils/env";

/**
 * Browser-safe Supabase client initialized solely with the public anon key.
 * Returns null when VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are unconfigured,
 * allowing Phase 2 Demo Mode to operate cleanly without credentials.
 */
export const supabase: SupabaseClient | null = env.supabaseConfigured
  ? createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function isSupabaseEnabled(): boolean {
  return supabase !== null;
}
