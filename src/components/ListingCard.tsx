// @context: Listing card — property preview card used in grids and carousels
// @purpose: Displays listing image, title, location, price, rating, amenities, and host badge
// @behavior: Supports compact layout (map sidebar) and full layout (grid); keyboard accessible (Enter/Space)
// @consistency: Both variants render price, rating chip, availability badge, and
//   image from the shared sub-components below, so Home, Category, and Maps
//   cards can never drift apart again (badge corner/colour, peso formatting,
//   rating pill, broken-image fallback). Variants differ only in density:
//   compact is a fixed-height row without the amenities footer.
// @dependencies: Listing type, lucide-react

import React from "react";
import { Building, Star } from "lucide-react";
import { Listing } from "../types";

interface ListingCardProps {
  listing: Listing;
  onClick: () => void;
  compact?: boolean;
}

const SHELL_CLASSES =
  "col-span-1 cursor-pointer bg-white rounded-card shadow-card ring-1 ring-black/6 group outline-none transition-[transform,box-shadow] duration-300 hover:shadow-card-hover hover:-translate-y-0.5 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-[#17294F] focus-visible:ring-offset-2";

function listingAriaLabel(listing: Listing): string {
  return `View details for ${listing.title} at ${listing.location}. Price ₱${listing.price.toLocaleString()} per month. Rating ${listing.rating.toFixed(2)} stars.`;
}

function AvailabilityBadge({ date }: { date: string }) {
  if (!date) return null;
  return (
    <div
      aria-hidden="true"
      className="absolute top-2.5 right-2.5 z-10 px-2.5 py-1 bg-black/55 backdrop-blur-sm text-white text-[11px] font-semibold leading-none rounded-full"
    >
      {date}
    </div>
  );
}

function RatingChip({ rating }: { rating: number }) {
  return (
    <span className="flex items-center gap-1 rounded-full bg-grouped px-2 py-1 text-label shrink-0">
      <Star
        size={12}
        className="fill-[#ff9500] text-[#ff9500]"
        aria-hidden="true"
      />
      <span className="text-[12px] leading-none font-semibold tabular-nums">
        {rating.toFixed(2)}
      </span>
    </span>
  );
}

function PriceLabel({ price }: { price: number }) {
  return (
    <div className="flex items-baseline gap-1 min-w-0">
      <span className="font-display font-bold text-[#17294F] text-[15px] sm:text-[17px] leading-tight tracking-[-0.01em] tabular-nums">
        ₱{price.toLocaleString()}
      </span>
      <span className="text-[11px] font-medium text-label-2">/month</span>
    </div>
  );
}

function CardImage({
  listing,
  className,
}: {
  listing: Listing;
  className: string;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-[14px] bg-grouped ${className}`}
    >
      {/* Fallback sits under the photo: a broken image hides itself and
          reveals the building glyph instead of leaving an empty box. */}
      <div
        aria-hidden="true"
        data-testid="card-image-fallback"
        className="absolute inset-0 flex items-center justify-center text-label-2"
      >
        <Building size={22} />
      </div>
      {listing.image && (
        <img
          src={listing.image}
          alt={listing.title}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = "none";
          }}
          className="absolute inset-0 object-cover h-full w-full"
        />
      )}
      <AvailabilityBadge date={listing.date} />
    </div>
  );
}

function useCardKeys(onClick: () => void) {
  return (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick();
    }
  };
}

export default React.memo(function ListingCard({
  listing,
  onClick,
  compact,
}: ListingCardProps) {
  const handleKeyDown = useCardKeys(onClick);
  const ariaLabel = listingAriaLabel(listing);

  if (compact) {
    return (
      <div
        onClick={onClick}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        role="button"
        aria-label={ariaLabel}
        className={`${SHELL_CLASSES} p-2.5 flex flex-row gap-3 h-28 sm:h-30`}
      >
        <CardImage listing={listing} className="aspect-4/3 h-full shrink-0" />

        <div className="flex-1 min-w-0 py-0.5 flex flex-col justify-between">
          <div>
            <h3 className="font-display font-semibold text-[15px] sm:text-base leading-snug tracking-[-0.01em] truncate text-label mb-0.5">
              {listing.title}
            </h3>
            <div className="text-[12px] sm:text-[13px] text-label-2 truncate">
              {listing.location}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 mt-auto">
            <PriceLabel price={listing.price} />
            <RatingChip rating={listing.rating} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-label={ariaLabel}
      className={`${SHELL_CLASSES} h-full p-2 sm:p-3`}
    >
      <div className="flex flex-col gap-2 sm:gap-2.5 w-full">
        <CardImage listing={listing} className="aspect-4/3" />

        <div className="px-1 sm:px-1 flex flex-col gap-0.5">
          <h3 className="font-display font-semibold text-[15px] sm:text-base leading-snug tracking-[-0.01em] line-clamp-2 text-label">
            {listing.title}
          </h3>

          <div className="flex items-center gap-1 mt-0.5">
            <div className="text-[12px] sm:text-[13px] text-label-2 truncate flex-1 min-w-0">
              {listing.location}
            </div>
          </div>

          <div className="flex items-center justify-between mt-0.5 sm:mt-1">
            <PriceLabel price={listing.price} />
            <RatingChip rating={listing.rating} />
          </div>

          <div
            aria-hidden="true"
            className="flex items-center mt-1.5 sm:mt-2 pt-1.5 sm:pt-2 border-t border-gray-50"
          >
            <div className="flex gap-1 sm:gap-1.5 flex-wrap">
              {listing.amenities.slice(0, 2).map((amenity) => (
                <span
                  key={amenity}
                  className="px-2 py-0.5 bg-black/4 rounded-full text-[11px] text-label-2 border border-black/6 font-medium"
                >
                  {amenity}
                </span>
              ))}
              {listing.amenities.length > 2 && (
                <span className="px-2 py-0.5 bg-black/4 rounded-full text-[11px] text-label-2 border border-black/6 font-medium">
                  +{listing.amenities.length - 2}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
