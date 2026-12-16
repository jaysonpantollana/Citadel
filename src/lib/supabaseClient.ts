// @context: Supabase client — single instance for the whole app
// @purpose: Reads VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY; throws a clear
//           error when unset so callers can surface it instead of silently
//           falling back to fake data.

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { authStorage } from "./auth/storage";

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
      // Route session persistence through authStorage so "Remember me"
      // actually chooses the store (local = persistent, session = tab-only).
      // supabaseAuth stamps the remember flag at sign-in before supabase-js
      // writes the session through this adapter.
      storage: {
        getItem: (key) => authStorage.getItem(key),
        setItem: (key, value) =>
          authStorage.setItem(
            key,
            value,
            authStorage.getRemember() ? "local" : "session",
          ),
        removeItem: (key) => authStorage.removeItem(key),
      },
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

/** Uploads a file to the property-images bucket; returns its storage path. */
export async function uploadPropertyImage(
  file: File,
  userId: string,
): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await getSupabase()
    .storage.from("property-images")
    .upload(path, file);
  if (error) throw error;
  return path;
}
