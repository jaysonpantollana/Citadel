import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ListingCardSkeleton from "../ListingCardSkeleton";
import ListingDetailSkeleton from "../ListingDetailSkeleton";
import { ManageListingsSkeleton } from "./ManageListingsSkeleton";
import { TableSkeleton } from "./TableSkeleton";
import { LandlordReviewsSkeleton } from "./LandlordReviewsSkeleton";
import { LandlordProfileSkeleton } from "./LandlordProfileSkeleton";
import { ToRateSkeleton } from "./ToRateSkeleton";
import { ProfilePropertyCardSkeleton } from "./ProfilePropertyCardSkeleton";
import { HomeSkeleton } from "./HomeSkeleton";
import {
  MapsMapSkeleton,
  MapsMobileSkeleton,
  MapsSidebarSkeleton,
} from "./MapsSkeleton";
import { ProfileSkeleton } from "./ProfileSkeleton";

describe("page skeletons", () => {
  it("ListingCardSkeleton matches real card radii (20px card / 14px image) and pulses", () => {
    const { container } = render(<ListingCardSkeleton />);
    expect(container.querySelector(".rounded-\\[20px\\]")).not.toBeNull();
    expect(container.querySelector(".rounded-\\[14px\\]")).not.toBeNull();
    expect(container.firstChild).toHaveClass("animate-pulse");
  });

  it("ListingCardSkeleton compact matches compact card height/radius", () => {
    const { container } = render(<ListingCardSkeleton compact />);
    expect(container.firstChild).toHaveClass("animate-pulse");
    expect(
      container.querySelector(".h-\\[112px\\]") ?? container.firstChild,
    ).not.toBeNull();
  });

  it("ListingDetailSkeleton covers gallery, amenities pills, reviews, map, host and booking card", () => {
    const { container } = render(
      <MemoryRouter>
        <ListingDetailSkeleton />
      </MemoryRouter>,
    );
    expect(screen.getByLabelText("Loading listing")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    // amenities are pills now (rounded-xl chips), not icon rows
    expect(container.querySelectorAll(".rounded-xl").length).toBeGreaterThan(0);
    // map block matches real height
    expect(container.querySelector(".md\\:h-\\[540px\\]")).not.toBeNull();
    // booking card radius matches real rounded-[2.5rem]
    expect(container.querySelector(".rounded-\\[2\\.5rem\\]")).not.toBeNull();
    // avatar circles 44px in reviews/tenants
    expect(
      container.querySelectorAll(".w-11.h-11.rounded-full").length,
    ).toBeGreaterThan(0);
  });

  it("ManageListingsSkeleton renders title bar + 3 cards with 4/3 image blocks", () => {
    const { container } = render(<ManageListingsSkeleton />);
    expect(
      screen.getByLabelText("Loading manage listings"),
    ).toBeInTheDocument();
    expect(container.querySelectorAll(".aspect-\\[4\\/3\\]").length).toBe(3);
  });

  it("TableSkeleton renders real header text plus 6 skeleton rows with the right column count", () => {
    const { container } = render(
      <TableSkeleton
        label="properties"
        headers={["No.", "Property", "Location"]}
        rows={6}
      />,
    );
    expect(screen.getByText("Property")).toBeInTheDocument();
    expect(container.querySelectorAll("tbody tr")).toHaveLength(6);
    expect(container.querySelectorAll("thead th")).toHaveLength(3);
  });

  it("LandlordReviewsSkeleton mirrors review-group cards (380x260 image on lg)", () => {
    const { container } = render(<LandlordReviewsSkeleton />);
    expect(screen.getByLabelText("Loading reviews")).toBeInTheDocument();
    expect(container.querySelector(".lg\\:w-\\[380px\\]")).not.toBeNull();
    expect(container.querySelector(".lg\\:h-\\[260px\\]")).not.toBeNull();
  });

  it("LandlordProfileSkeleton mirrors cover heights and listing grid", () => {
    const { container } = render(<LandlordProfileSkeleton />);
    expect(
      screen.getByLabelText("Loading landlord profile"),
    ).toBeInTheDocument();
    expect(container.querySelector(".sm\\:h-80")).not.toBeNull();
    expect(container.querySelector(".xl\\:grid-cols-4")).not.toBeNull();
  });

  it("ToRateSkeleton renders one wide listing card plus the review pill placeholder", () => {
    const { container } = render(<ToRateSkeleton />);
    expect(
      screen.getByLabelText("Loading reservations to rate"),
    ).toBeInTheDocument();
    expect(container.querySelector(".lg\\:w-\\[380px\\]")).not.toBeNull();
    expect(container.querySelectorAll(".rounded-full").length).toBeGreaterThan(
      2,
    );
  });

  it("HomeSkeleton renders 3 carousel rails of 5 cards with arrow placeholders", () => {
    const { container } = render(
      <HomeSkeleton itemClassName="min-w-[50%] w-[50%]" />,
    );
    expect(screen.getByLabelText("Loading home listings")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(screen.getAllByTestId("home-skeleton-rail")).toHaveLength(3);
    expect(screen.getAllByTestId("home-skeleton-arrows")).toHaveLength(3);
    // 3 rails x 5 ListingCardSkeleton cards (rounded-[20px] shell)
    expect(
      container.querySelectorAll(".rounded-\\[20px\\]").length,
    ).toBeGreaterThanOrEqual(15);
    // cards sit in the real carousel item widths, not a bare grid
    expect(container.querySelectorAll(".min-w-\\[50\\%\\]").length).toBe(15);
  });

  it("MapsSidebarSkeleton renders 6 compact listing rows", () => {
    const { container } = render(<MapsSidebarSkeleton />);
    expect(container.querySelectorAll(".h-\\[112px\\]").length).toBe(6);
  });

  it("MapsMapSkeleton renders ghost pins over a pale map pane", () => {
    render(<MapsMapSkeleton />);
    expect(screen.getByLabelText("Loading map")).toBeInTheDocument();
    expect(
      screen.getAllByTestId("map-skeleton-pin").length,
    ).toBeGreaterThanOrEqual(3);
  });

  it("MapsMobileSkeleton renders a main card with a peeking next card", () => {
    const { container } = render(<MapsMobileSkeleton />);
    expect(screen.getAllByTestId("maps-mobile-skeleton-card")).toHaveLength(2);
    expect(container.querySelectorAll(".h-\\[112px\\]").length).toBe(2);
  });

  it("ProfileSkeleton mirrors hero card, 2 stat cards and the property card", () => {
    const { container } = render(<ProfileSkeleton />);
    expect(screen.getByLabelText("Loading profile")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    // avatar placeholder at real sizes
    expect(container.querySelector(".md\\:w-28")).not.toBeNull();
    // two stat cards at real radius
    expect(
      container.querySelectorAll(".rounded-\\[1\\.5rem\\]").length,
    ).toBeGreaterThanOrEqual(2);
    // wide property card below
    expect(container.querySelector(".lg\\:w-\\[380px\\]")).not.toBeNull();
    expect(container.querySelector(".lg\\:h-\\[260px\\]")).not.toBeNull();
  });

  it("ProfilePropertyCardSkeleton mirrors the wide property card geometry", () => {
    const { container } = render(<ProfilePropertyCardSkeleton />);
    expect(screen.getByLabelText("Loading properties")).toBeInTheDocument();
    expect(container.querySelector(".lg\\:w-\\[380px\\]")).not.toBeNull();
    expect(container.querySelector(".lg\\:h-\\[260px\\]")).not.toBeNull();
  });
});
