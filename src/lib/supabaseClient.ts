// @context: Supabase client — single instance for the whole app
// @purpose: Reads VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY; throws a clear
//           error when unset so callers can surface it instead of silently
//           falling back to fake data.

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Supabase = SupabaseClient<any, any, any>;

let client: Supabase | null = null;

export function getSupabase(): Supabase {
  if (client) return client;
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error(
      "Supabase is not configured: set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env",
    );
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  client = createClient<any>(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return client;
}

/** Public storage URL for a cover/gallery storage_path, or the path itself when already a URL. */
export function storageUrl(path: string | null | undefined): string {
  if (!path) return "";
  if (/^https?:\/\//.test(path)) return path;
  try {
    return getSupabase().storage.from("property-images").getPublicUrl(path).data
      .publicUrl;
  } catch {
    return path;
  }
}
