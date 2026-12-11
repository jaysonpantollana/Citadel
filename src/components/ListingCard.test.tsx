import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ListingCard from "./ListingCard";
import ListingCardSkeleton from "./ListingCardSkeleton";
import type { Listing } from "../types";

const listing: Listing = {
  id: "1",
  title: "Kiwalan Women's Boarding",
  location: "15 National Highway, Kiwalan, Iligan City",
  description: "Near MSU-IIT",
  price: 3800,
  rating: 4,
  image: "",
  gallery: [],
  category: "Boarding House",
  date: "3 available",
  amenities: ["WiFi", "Water"],
  reviews: [],
};

/** Classes shared by the compact (Maps) and full (Home) card variants. */
const BADGE_CLASSES = [
  "bg-black/55",
  "backdrop-blur-sm",
  "text-[11px]",
  "font-semibold",
  "leading-none",
  "rounded-full",
];
const RATING_CHIP_CLASSES = ["rounded-full", "bg-grouped", "tabular-nums"];

describe("ListingCard consistency (Home full vs Maps compact)", () => {
  it("formats the full-card price with peso sign and thousands separator, like compact", () => {
    render(<ListingCard listing={listing} onClick={vi.fn()} />);
    expect(screen.getByText("₱3,800")).toBeInTheDocument();
    expect(screen.queryByText("P3800")).not.toBeInTheDocument();
  });

  it("uses the same badge styling in both variants", () => {
    const { unmount } = render(
      <ListingCard listing={listing} onClick={vi.fn()} />,
    );
    expect(screen.getByText("3 available")).toHaveClass(...BADGE_CLASSES);
    unmount();

    render(<ListingCard listing={listing} onClick={vi.fn()} compact />);
    expect(screen.getByText("3 available")).toHaveClass(...BADGE_CLASSES);
  });

  it("uses the same rating chip in both variants", () => {
    const { container, unmount } = render(
      <ListingCard listing={listing} onClick={vi.fn()} />,
    );
    expect(container.querySelector(".bg-grouped")).toBeTruthy();
    expect(screen.getByText("4.00")).toHaveClass("tabular-nums");
    unmount();

    const compact = render(
      <ListingCard listing={listing} onClick={vi.fn()} compact />,
    );
    expect(screen.getByText("4.00")).toHaveClass(
      ...RATING_CHIP_CLASSES.slice(2),
    );
    expect(compact.container.querySelector(".bg-grouped")).toBeTruthy();
  });

  it("gives both variants the same accessible name", () => {
    const { unmount } = render(
      <ListingCard listing={listing} onClick={vi.fn()} />,
    );
    const full = screen.getByRole("button", {
      name: /View details for Kiwalan/,
    });
    expect(full.getAttribute("aria-label")).toContain("₱3,800");
    expect(full.getAttribute("aria-label")).toContain("4.00 stars");
    unmount();

    render(<ListingCard listing={listing} onClick={vi.fn()} compact />);
    expect(
      screen.getByRole("button", { name: /View details for Kiwalan/ }),
    ).toBeInTheDocument();
  });

  it("puts the availability badge in the same corner in both variants", () => {
    const { unmount } = render(
      <ListingCard listing={listing} onClick={vi.fn()} />,
    );
    expect(screen.getByText("3 available")).toHaveClass("top-2.5", "right-2.5");
    unmount();

    render(<ListingCard listing={listing} onClick={vi.fn()} compact />);
    expect(screen.getByText("3 available")).toHaveClass("top-2.5", "right-2.5");
  });

  it("shows a building fallback behind a broken image in both variants", () => {
    const broken = { ...listing, image: "https://example.com/broken.jpg" };
    const { container, unmount } = render(
      <ListingCard listing={broken} onClick={vi.fn()} />,
    );
    const img = container.querySelector("img");
    expect(img).toBeTruthy();
    fireEvent.error(img!);
    expect(img).toHaveStyle({ display: "none" });
    expect(
      container.querySelector('[data-testid="card-image-fallback"] svg'),
    ).toBeTruthy();
    unmount();

    const compact = render(
      <ListingCard listing={broken} onClick={vi.fn()} compact />,
    );
    const compactImg = compact.container.querySelector("img");
    fireEvent.error(compactImg!);
    expect(compactImg).toHaveStyle({ display: "none" });
    expect(
      compact.container.querySelector(
        '[data-testid="card-image-fallback"] svg',
      ),
    ).toBeTruthy();
  });

  it("compact skeleton reserves the same badge position as the compact card", () => {
    const { container } = render(<ListingCardSkeleton compact />);
    const badge = container.querySelector(".rounded-full");
    expect(badge).toBeTruthy();
    expect(badge).toHaveClass("top-2.5", "right-2.5");
  });

  it("does not render an empty availability pill when there is no date", () => {
    const { container } = render(
      <ListingCard listing={{ ...listing, date: "" }} onClick={vi.fn()} />,
    );
    const pills = container.querySelectorAll(
      '[aria-hidden="true"].rounded-full',
    );
    for (const pill of pills) expect(pill.textContent?.trim()).not.toBe("");
  });
});
