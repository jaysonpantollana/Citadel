// @context: AuthService factory — returns the Supabase provider
import type { AuthService } from "./types";
import { createSupabaseAuthService } from "./supabaseAuth";

export function createAuthService(): AuthService {
  return createSupabaseAuthService();
}
