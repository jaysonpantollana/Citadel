import { describe, it, expect } from "vitest";
import { mapAuthError } from "./errors";

describe("mapAuthError", () => {
  it("surfaces a missing-Supabase-configuration error instead of the generic message", () => {
    const err = new Error(
      "Supabase is not configured: set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env",
    );
    expect(mapAuthError(err)).toMatch(/not configured/i);
    expect(mapAuthError(err)).not.toBe(
      "Something went wrong. Please try again.",
    );
  });

  it("keeps the generic message for unrelated errors", () => {
    expect(mapAuthError(new Error("boom"))).toBe(
      "Something went wrong. Please try again.",
    );
  });
});
