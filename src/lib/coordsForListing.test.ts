import { describe, it, expect } from "vitest";
import { coordsForListing } from "./constants";
import type { Listing } from "../types";

const bare = (id: string): Listing =>
  ({
    id,
    title: "T",
    location: "Tibanga, Iligan City, Lanao del Norte",
    description: "",
    price: 1000,
    rating: 0,
    image: "",
    gallery: [],
    category: "Apartment",
    date: "",
    amenities: [],
    reviews: [],
  }) as Listing;

describe("coordsForListing", () => {
  it("returns the listing's own coordinates when present", () => {
    expect(coordsForListing({ ...bare("a"), lat: 8.1, lng: 124.2 })).toEqual([
      124.2, 8.1,
    ]);
  });

  it("falls back to a deterministic Iligan-area point when missing", () => {
    const [lng, lat] = coordsForListing(bare("listing-1"));
    expect(lat).toBeGreaterThanOrEqual(8.2);
    expect(lat).toBeLessThanOrEqual(8.27);
    expect(lng).toBeGreaterThanOrEqual(124.21);
    expect(lng).toBeLessThanOrEqual(124.29);
    // same id -> same pin every render
    expect(coordsForListing(bare("listing-1"))).toEqual([lng, lat]);
  });

  it("different listings don't all stack on one point", () => {
    const pts = ["a1", "b2", "c3", "d4", "e5"].map((id) =>
      coordsForListing(bare(id)).join(","),
    );
    expect(new Set(pts).size).toBeGreaterThan(1);
  });
});
