// @context: Listing card — property preview card used in grids and carousels
// @purpose: Displays listing image, title, location, price, rating, amenities, and host badge
// @behavior: Supports compact layout (map sidebar) and full layout (grid); keyboard accessible (Enter/Space)
// @behavior: Entrance animation via motion (opacity + y translate); optional disableInitialAnimation
// @dependencies: Listing type, motion, lucide-react
// @code-template: Pattern for listing display items: forward onClick + keyboard handlers

import React from "react";
import { Building, Star } from "lucide-react";
import { Listing } from "../types";

interface ListingCardProps {
  listing: Listing;
  onClick: () => void;
  compact?: boolean;
}

export default React.memo(function ListingCard({
  listing,
  onClick,
  compact,
}: ListingCardProps) {
  if (compact) {
    return (
      <div
        onClick={onClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClick();
          }
        }}
        tabIndex={0}
        role="button"
        className="col-span-1 cursor-pointer bg-white rounded-[20px] p-2.5 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-[transform,box-shadow] duration-300 ring-1 ring-black/[0.06] group outline-none focus-visible:ring-2 focus-visible:ring-[#17294F] flex flex-row gap-3 h-28 sm:h-30"
      >
        <div className="aspect-4/3 h-full relative overflow-hidden rounded-[14px] bg-[#f5f5f7] shrink-0">
          {listing.image ? (
            <img
              src={listing.image}
              alt={listing.title}
              loading="lazy"
              decoding="async"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
              className="object-cover h-full w-full"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#86868b]">
              <Building size={22} />
            </div>
          )}
          {listing.date && (
            <div
              aria-hidden="true"
              className="absolute bottom-1.5 left-1.5 z-10 px-2 py-1 bg-black/55 backdrop-blur-sm text-white text-[10px] font-semibold leading-none rounded-full"
            >
              {listing.date}
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0 py-0.5 flex flex-col justify-between">
          <div>
            <h3 className="font-display font-semibold text-[15px] sm:text-base leading-snug tracking-[-0.01em] truncate text-[#1d1d1f] mb-0.5">
              {listing.title}
            </h3>
            <div className="text-[12px] sm:text-[13px] text-[#6e6e73] truncate">
              {listing.location}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 mt-auto">
            <div className="flex items-baseline gap-1 min-w-0">
              <span className="font-display font-bold text-[#17294F] text-[15px] tabular-nums">
                ₱{listing.price.toLocaleString()}
              </span>
              <span className="text-[11px] font-medium text-[#86868b]">
                /month
              </span>
            </div>

            <span className="flex items-center gap-1 rounded-full bg-[#f5f5f7] px-2 py-1 text-[#1d1d1f] shrink-0">
              <Star
                size={11}
                className="fill-[#ff9500] text-[#ff9500]"
                aria-hidden="true"
              />
              <span className="text-[11px] leading-none font-semibold tabular-nums">
                {listing.rating.toFixed(2)}
              </span>
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`View details for ${listing.title} at ${listing.location}. Price P${listing.price} per month. Rating ${listing.rating.toFixed(2)} stars.`}
      className="col-span-1 h-full cursor-pointer bg-white rounded-card p-2 sm:p-3 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-[transform,box-shadow] duration-300 border border-black/6 group outline-none focus-visible:ring-2 focus-visible:ring-[#17294F] focus-visible:ring-offset-2"
    >
      <div className="flex flex-col gap-2 sm:gap-2.5 w-full">
        <div className="aspect-4/3 relative overflow-hidden rounded-[14px]">
          {listing.image ? (
            <img
              src={listing.image}
              alt={listing.title}
              loading="lazy"
              decoding="async"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
              className="object-cover h-full w-full"
            />
          ) : (
            <div className="w-full h-full bg-neutral-100 flex items-center justify-center text-neutral-400">
              <Building size={22} />
            </div>
          )}
          <div
            aria-hidden="true"
            className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 z-10 px-2 py-0.5 sm:px-2.5 sm:py-1 bg-black/60 backdrop-blur-sm rounded-full text-white text-[8px] sm:text-[10px] font-bold"
          >
            {listing.date}
          </div>
        </div>

        <div className="px-1 sm:px-1 flex flex-col gap-0.5">
          <h3 className="font-display font-bold text-[13px] sm:text-[16px] leading-snug line-clamp-2 text-[#1a1a1a]">
            {listing.title}
          </h3>

          <div className="flex items-center gap-1 mt-0.5">
            <div className="text-[10px] sm:text-[12px] text-gray-500 font-medium truncate flex-1 min-w-0">
              {listing.location}
            </div>
          </div>

          <div className="flex items-center justify-between mt-0.5 sm:mt-1">
            <div className="flex items-baseline gap-0.5">
              <div className="font-display font-bold text-[#17294F] text-[14px] sm:text-[17px]">
                P{listing.price}
              </div>
              <div className="text-[9px] sm:text-[11px] text-gray-500 font-medium">
                /month
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Star size={14} className="fill-amber-400 text-amber-400" />
              <span className="text-[13px] sm:text-[15px] font-bold text-gray-700">
                {listing.rating.toFixed(2)}
              </span>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="flex items-center mt-1.5 sm:mt-2 pt-1.5 sm:pt-2 border-t border-gray-50"
          >
            <div className="flex gap-1 sm:gap-1.5 flex-wrap">
              {listing.amenities.slice(0, 2).map((amenity, i) => (
                <span
                  key={amenity}
                  className="px-1.5 py-0.5 sm:px-2 bg-black/4 rounded-full text-[7px] sm:text-[9px] text-gray-500 border border-gray-100 font-medium"
                >
                  {amenity}
                </span>
              ))}
              {listing.amenities.length > 2 && (
                <span className="px-1.5 py-0.5 sm:px-2 bg-black/4 rounded-full text-[7px] sm:text-[9px] text-gray-500 border border-gray-100 font-medium">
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
