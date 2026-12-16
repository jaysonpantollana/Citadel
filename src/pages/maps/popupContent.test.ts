import { describe, expect, it } from "vitest";
import type { MapsListing } from "./types";
import { buildMarkerElement, buildPopupHtml, escapeHtml } from "./popupContent";

const listing: MapsListing = {
  id: "l1",
  title: `<script>"x"</script> & 'y'`,
  location: "Tibanga <b>",
  price: 2500,
  rating: 4.5,
  image: "https://example.com/a.jpg?x=1&y=2",
  gallery: [],
  category: "Solo Room",
  date: "2026-01-01",
  amenities: [],
  description: "",
  reviews: [],
  lat: 8.23,
  lng: 124.25,
};

describe("escapeHtml", () => {
  it("escapes &, <, >, quotes and apostrophes", () => {
    expect(escapeHtml(`<a href="x">&'y'</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;&amp;&#39;y&#39;&lt;/a&gt;",
    );
  });
});

describe("buildPopupHtml", () => {
  it("escapes listing text interpolated into the popup HTML", () => {
    const html = buildPopupHtml(listing);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("Tibanga &lt;b&gt;");
    expect(html).toContain("x=1&amp;y=2");
  });

  it("renders price, rating and image when present", () => {
    const html = buildPopupHtml(listing);
    expect(html).toContain("₱2,500");
    expect(html).toContain("★ 4.50");
    expect(html).toContain("<img src=");
    expect(html).not.toContain("onerror");
  });

  it("shows the No photo fallback and omits rating when unrated", () => {
    const html = buildPopupHtml({ ...listing, image: "", rating: 0 });
    expect(html).toContain("No photo");
    expect(html).not.toContain("★");
  });
});

describe("buildMarkerElement", () => {
  it("creates a focusable button pin with an aria-label", () => {
    const el = buildMarkerElement(listing);
    expect(el.className).toBe("custom-marker");
    expect(el.getAttribute("role")).toBe("button");
    expect(el.getAttribute("tabindex")).toBe("0");
    expect(el.getAttribute("aria-label")).toContain("₱2,500/month");
  });
});
