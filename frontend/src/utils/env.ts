const DEFAULT_API_BASE_URL = "http://127.0.0.1:8000/api/v1";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || "";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || "";

/** Public client-side runtime configuration derived from Vite environment variables. */
export const env = {
  apiBaseUrl: (
    import.meta.env.VITE_API_BASE_URL?.trim() || DEFAULT_API_BASE_URL
  ).replace(/\/+$/, ""),
  supabaseUrl,
  supabaseAnonKey,
  supabaseConfigured: Boolean(supabaseUrl && supabaseAnonKey),
} as const;
