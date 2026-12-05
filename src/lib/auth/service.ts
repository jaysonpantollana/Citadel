// @context: AuthService factory — the single VITE_USE_MOCK switch point
// @purpose: AuthProvider calls createAuthService() once; nothing else reads the
//           env var, so swapping mock for Supabase is a one-file change (ADR-002).
// @behavior: VITE_USE_MOCK unset or anything but "false" -> mock (safe default,
//           runs with zero Supabase env vars). "false" -> fail fast until the
//           Supabase provider lands in Phase 9, which replaces the throw below.
// @invariant: Never import supabaseAuth from here before Phase 9 — the mock
//             path must stay dependency-free or every test needs env vars.

import type { AuthService } from "./types";
import { createMockAuthService } from "./mockAuth";

/**
 * Builds the auth service for this build.
 *
 * @throws Error when VITE_USE_MOCK=false and the Supabase provider is not
 *   wired yet (Phase 9), or when required Supabase env vars are missing.
 */
export function createAuthService(): AuthService {
  const useMock = import.meta.env.VITE_USE_MOCK !== "false";

  if (useMock) {
    return createMockAuthService();
  }

  // Phase 9 replaces this branch with createSupabaseAuthService().
  throw new Error(
    "Supabase auth is not enabled yet: set VITE_USE_MOCK=true, or complete " +
      "Phase 9 (src/lib/auth/supabaseAuth.ts) to run against Supabase.",
  );
}
