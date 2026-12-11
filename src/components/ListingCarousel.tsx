// @context: Horizontal listing carousel — scrollable row of ListingCards
// @purpose: Reusable carousel component with title, arrows, and skeleton loading; used on Home page for sections
// @behavior: Renders listings in horizontal scrollable container; uses sliceStart/sliceEnd for chunking
// @behavior: Shows skeleton cards during loading; prev/next scroll buttons for desktop
// @dependencies: ListingCard, ListingCardSkeleton, Listing type, lucide-react
// @code-template: Pattern for adding new listing sections: <ListingCarousel title="..." listings={...} loading={...} />

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Listing } from "../types";
import ListingCard from "./ListingCard";
import ListingCardSkeleton from "./ListingCardSkeleton";
import { ItemsPopup } from "./ItemsPopup";

interface ListingCarouselProps {
  title: string;
  listings: Listing[];
  loading: boolean;
  sliceStart: number;
  sliceEnd: number;
  skeletonPrefix: string;
  carouselItemClass: string;
  onListingClick: (id: string) => void;
  hideHeader?: boolean;
}

const CAROUSEL_SCROLLER_CLASS =
  "flex overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-smooth gap-3 pb-4";

export function ListingCarousel({
  title,
  listings,
  loading,
  sliceStart,
  sliceEnd,
  skeletonPrefix,
  carouselItemClass,
  onListingClick,
  hideHeader = false,
}: ListingCarouselProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [showPopup, setShowPopup] = React.useState(false);

  const scroll = (direction: "left" | "right") => {
    if (ref.current) {
      const scrollAmount = ref.current.clientWidth * 0.8;
      ref.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  const visibleListings = listings.slice(sliceStart, sliceEnd);

  // Empty slice (e.g. fewer listings than sliceStart): render nothing, so a
  // row without cards never leaves an orphan prev/next button behind.
  if (!loading && visibleListings.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2 md:gap-3">
      <div className="flex items-center justify-between">
        {!hideHeader ? (
          <h2 className="font-display font-bold text-[22px] leading-tight tracking-[-0.02em] text-[#1d1d1f] whitespace-nowrap truncate">
            <button
              type="button"
              onClick={() => setShowPopup(true)}
              className="cursor-pointer rounded-md transition-colors hover:text-[#17294F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17294F]"
            >
              {title}
            </button>
          </h2>
        ) : (
          <div className="hidden md:block" />
        )}

        <div className="hidden md:flex items-center gap-3">
          <button
            onClick={() => scroll("left")}
            className="w-11 h-11 flex items-center justify-center rounded-full border border-black/8 bg-white text-[#1d1d1f] shadow-card transition-[transform,box-shadow] hover:shadow-card-hover active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17294F]"
            aria-label={`Previous ${title}`}
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={() => scroll("right")}
            className="w-11 h-11 flex items-center justify-center rounded-full border border-black/8 bg-white text-[#1d1d1f] shadow-card transition-[transform,box-shadow] hover:shadow-card-hover active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17294F]"
            aria-label={`Next ${title}`}
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      <div
        ref={ref}
        role="status"
        aria-busy={loading || undefined}
        aria-label={loading ? `Loading ${title}` : undefined}
        className={CAROUSEL_SCROLLER_CLASS}
        style={{ msOverflowStyle: "none", scrollbarWidth: "none" }}
      >
        {loading
          ? Array.from({ length: 5 }).map((_, i) => (
              <div
                key={`skeleton-${skeletonPrefix}-${i}`}
                className={carouselItemClass}
              >
                <ListingCardSkeleton />
              </div>
            ))
          : visibleListings.map((listing) => (
              <div key={listing.id} className={carouselItemClass}>
                <ListingCard
                  listing={listing}
                  onClick={() => onListingClick(listing.id)}
                />
              </div>
            ))}
      </div>

      <ItemsPopup
        isOpen={showPopup}
        onClose={() => setShowPopup(false)}
        title={title}
        items={visibleListings}
        onItemClick={(listing) => onListingClick(listing.id)}
        renderItem={(listing, onSelect) => (
          <ListingCard listing={listing} onClick={onSelect} />
        )}
        emptyText="No listings available."
      />
    </div>
  );
}
