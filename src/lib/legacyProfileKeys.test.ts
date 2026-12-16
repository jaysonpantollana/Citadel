import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  LEGACY_PROFILE_KEYS,
  purgeLegacyProfileKeys,
} from "./legacyProfileKeys";

describe("legacyProfileKeys", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it("purges all 15 legacy keys and leaves theme/search history untouched", () => {
    expect(LEGACY_PROFILE_KEYS).toHaveLength(15);

    for (const key of LEGACY_PROFILE_KEYS) {
      window.localStorage.setItem(key, "legacy-value");
    }
    window.localStorage.setItem("citadel-theme", "dark");
    window.localStorage.setItem("home_search_history", '["tibanga"]');

    purgeLegacyProfileKeys();

    for (const key of LEGACY_PROFILE_KEYS) {
      expect(window.localStorage.getItem(key)).toBeNull();
    }
    expect(window.localStorage.getItem("citadel-theme")).toBe("dark");
    expect(window.localStorage.getItem("home_search_history")).toBe(
      '["tibanga"]',
    );
  });
});
