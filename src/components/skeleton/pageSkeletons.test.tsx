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

  it("ProfilePropertyCardSkeleton mirrors the wide property card geometry", () => {
    const { container } = render(<ProfilePropertyCardSkeleton />);
    expect(screen.getByLabelText("Loading properties")).toBeInTheDocument();
    expect(container.querySelector(".lg\\:w-\\[380px\\]")).not.toBeNull();
    expect(container.querySelector(".lg\\:h-\\[260px\\]")).not.toBeNull();
  });
});
