import { describe, expect, it } from "vitest";

import { galleryStoragePaths, toStoragePath } from "./listings";

describe("toStoragePath", () => {
  it("strips the public bucket URL prefix back to the storage path", () => {
    expect(
      toStoragePath(
        "https://x.supabase.co/storage/v1/object/public/property-images/u1/a.jpg",
      ),
    ).toBe("u1/a.jpg");
  });

  it("leaves plain storage paths and external URLs untouched", () => {
    expect(toStoragePath("u1/a.jpg")).toBe("u1/a.jpg");
    expect(toStoragePath("https://images.unsplash.com/p.jpg")).toBe(
      "https://images.unsplash.com/p.jpg",
    );
  });
});

describe("galleryStoragePaths", () => {
  it("prefers the gallery, dedupes, and drops empties", () => {
    expect(
      galleryStoragePaths(["u1/a.jpg", "u1/a.jpg", "", "u1/b.jpg"], "u1/a.jpg"),
    ).toEqual(["u1/a.jpg", "u1/b.jpg"]);
  });

  it("falls back to the cover image when there is no gallery", () => {
    expect(galleryStoragePaths([], "u1/cover.jpg")).toEqual(["u1/cover.jpg"]);
    expect(galleryStoragePaths(undefined, undefined)).toEqual([]);
  });
});
