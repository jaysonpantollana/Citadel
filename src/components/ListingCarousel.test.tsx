import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ListingCarousel } from "./ListingCarousel";
import type { Listing } from "../types";

vi.mock("./ListingCard", () => ({
  default: ({ listing }: { listing: Listing }) => <div>{listing.title}</div>,
}));

vi.mock("./ItemsPopup", () => ({ ItemsPopup: () => null }));

const listings = [{ id: "1", title: "Test Listing" }] as unknown as Listing[];

const baseProps = {
  title: "Recommended",
  listings,
  loading: false,
  sliceStart: 0,
  sliceEnd: 1,
  skeletonPrefix: "test",
  carouselItemClass: "",
  onListingClick: vi.fn(),
};

describe("ListingCarousel controls", () => {
  it("shows prev/next buttons above the row by default", () => {
    render(<ListingCarousel {...baseProps} />);
    expect(screen.getByLabelText("Next Recommended")).toBeInTheDocument();
    expect(screen.getByLabelText("Previous Recommended")).toBeInTheDocument();
  });

  it("renders nothing (no orphan buttons) when its slice is empty", () => {
    const { container } = render(
      <ListingCarousel {...baseProps} sliceStart={14} sliceEnd={35} />,
    );
    expect(screen.queryByLabelText("Next Recommended")).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("Previous Recommended"),
    ).not.toBeInTheDocument();
    expect(container).toBeEmptyDOMElement();
  });

  it("still shows buttons while loading, even before listings arrive", () => {
    render(<ListingCarousel {...baseProps} listings={[]} loading />);
    expect(screen.getByLabelText("Next Recommended")).toBeInTheDocument();
  });
});
