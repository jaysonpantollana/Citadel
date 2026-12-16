import { describe, it, expect } from "vitest";
import {
  resolveMockFlag,
  filterMockListings,
  MOCK_LISTINGS,
  MOCK_PROFILE,
  MOCK_TENANTS,
} from "./mockData";
import { BARANGAY_LOCATIONS, CATEGORIES } from "./constants";

describe("resolveMockFlag", () => {
  it("enables on ?mock=1 and ?mock=profile (search, or legacy hash)", () => {
    expect(resolveMockFlag("?mock=1", "", null)).toBe(true);
    expect(resolveMockFlag("?mock=profile", "", null)).toBe(true);
    // Legacy HashRouter links carried the flag inside the hash.
    expect(resolveMockFlag("", "#/profile?mock=1", null)).toBe(true);
  });

  it("prefers search over a conflicting legacy hash param", () => {
    expect(resolveMockFlag("?mock=0", "#/profile?mock=1", "1")).toBe(false);
    expect(resolveMockFlag("?mock=1", "#/profile?mock=0", null)).toBe(true);
  });

  it("disables on ?mock=0 even if previously stored", () => {
    expect(resolveMockFlag("?mock=0", "", "1")).toBe(false);
  });

  it("falls back to stored flag when no param present", () => {
    expect(resolveMockFlag("", "", "1")).toBe(true);
    expect(resolveMockFlag("", "", null)).toBe(false);
  });
});

describe("mock dataset", () => {
  it("has enough listings across real categories to fill grids", () => {
    expect(MOCK_LISTINGS.length).toBeGreaterThanOrEqual(3);
    const labels = CATEGORIES.map((c) => c.label);
    for (const l of MOCK_LISTINGS) {
      expect(labels).toContain(l.category);
      expect(l.price).toBeGreaterThan(0);
      expect(l.gallery.length).toBeGreaterThan(0);
      expect(l.amenities.length).toBeGreaterThan(0);
      expect(l.reviews.length).toBeGreaterThan(0);
    }
    expect(new Set(MOCK_LISTINGS.map((l) => l.id)).size).toBe(
      MOCK_LISTINGS.length,
    );
  });

  it("every mock listing address is an Iligan City barangay with Iligan coords", () => {
    // Iligan City bounding box (approx. city proper extent).
    const ILIGAN = { latMin: 8.0, latMax: 8.4, lngMin: 124.1, lngMax: 124.4 };
    for (const l of MOCK_LISTINGS) {
      const parts = l.location.split(",").map((s) => s.trim());
      const [barangay, city] = parts;
      expect(city).toBe("Iligan City");
      expect(parts.at(-1)).toBe("Lanao del Norte");
      expect(BARANGAY_LOCATIONS).toContain(barangay);
      expect(l.lat).toBeGreaterThanOrEqual(ILIGAN.latMin);
      expect(l.lat).toBeLessThanOrEqual(ILIGAN.latMax);
      expect(l.lng).toBeGreaterThanOrEqual(ILIGAN.lngMin);
      expect(l.lng).toBeLessThanOrEqual(ILIGAN.lngMax);
      expect(l.host?.location.endsWith(", Iligan City, Lanao del Norte")).toBe(
        true,
      );
    }
  });

  it("profile mock fills every header field + tags + bio", () => {
    expect(MOCK_PROFILE.details).not.toBe("");
    expect(MOCK_PROFILE.location).not.toBe("");
    expect(MOCK_PROFILE.bio.length).toBeGreaterThan(40);
    expect(MOCK_PROFILE.tags.length).toBeGreaterThanOrEqual(4);
  });

  it("tenants reference a mock listing so avatar stacks render", () => {
    const ids = new Set(MOCK_LISTINGS.map((l) => l.id));
    expect(MOCK_TENANTS.length).toBeGreaterThan(4);
    expect(MOCK_TENANTS.every((t) => ids.has(t.propertyId ?? ""))).toBe(true);
  });
});

describe("filterMockListings", () => {
  it("respects category and search like the API would", () => {
    const first = MOCK_LISTINGS[0];
    expect(
      filterMockListings({ category: first.category }).map((l) => l.id),
    ).not.toContain(
      MOCK_LISTINGS.find((l) => l.category !== first.category)?.id ?? "",
    );
    expect(
      filterMockListings({ search: first.location.split(",")[0] }),
    ).toContainEqual(first);
    expect(filterMockListings({ search: "zzzz-no-match" })).toEqual([]);
  });
});
