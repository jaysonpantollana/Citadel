import { describe, it, expect, vi } from "vitest";

vi.mock("../supabaseClient", () => ({
  getSupabase: () => {
    throw new Error(
      "Supabase is not configured: set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env",
    );
  },
}));

import { createSupabaseAuthService } from "./supabaseAuth";

describe("createSupabaseAuthService without Supabase configured", () => {
  it("does not throw at construction time", () => {
    // Construction happens during AuthProvider render; throwing here crashes
    // the whole page (ErrorBoundary replaces the app, navigation included).
    expect(() => createSupabaseAuthService()).not.toThrow();
  });

  it("rejects getSession instead of throwing synchronously", async () => {
    const svc = createSupabaseAuthService();
    await expect(svc.getSession()).rejects.toThrow(/not configured/);
  });

  it("onAuthChange returns a no-op unsubscribe instead of throwing", () => {
    const svc = createSupabaseAuthService();
    let unsubscribe: () => void = () => {};
    expect(() => {
      unsubscribe = svc.onAuthChange(() => {});
    }).not.toThrow();
    expect(() => unsubscribe()).not.toThrow();
  });
});
