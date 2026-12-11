// @context: Listing card skeleton — loading placeholder matching ListingCard geometry
// @purpose: Default variant mirrors ListingCard (rounded-card, 4/3 image rounded-[14px],
//   date badge, title/location/price rows); compact variant mirrors the h-28 row card.
// @behavior: Pure divs on shared skeleton primitives; pulse via animate-pulse on root.

import React from "react";
import { SkeletonBox } from "./skeleton/SkeletonPrimitives";

interface ListingCardSkeletonProps {
  key?: string | number;
  compact?: boolean;
}

export default React.memo(function ListingCardSkeleton({
  compact,
}: ListingCardSkeletonProps) {
  if (compact) {
    return (
      <div className="col-span-1 animate-pulse bg-(--skeleton-surface) rounded-card p-2.5 shadow-card ring-1 ring-black/6 flex flex-row gap-3 h-28 sm:h-30">
        <div className="aspect-4/3 h-full relative shrink-0">
          <SkeletonBox className="absolute inset-0 rounded-[14px]" />
          <SkeletonBox className="absolute top-2.5 right-2.5 h-4 w-12 rounded-full" />
        </div>
        <div className="flex-1 min-w-0 py-0.5 flex flex-col justify-between">
          <div>
            <SkeletonBox className="h-4 rounded-md w-3/4 mb-1.5" />
            <SkeletonBox className="h-3 rounded-md w-1/2" />
          </div>
          <div className="flex items-center justify-between mt-auto">
            <SkeletonBox className="h-4 rounded-md w-12" />
            <SkeletonBox className="h-4 rounded-md w-9" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="col-span-1 h-full animate-pulse bg-(--skeleton-surface) rounded-card p-2 sm:p-3 shadow-card border border-black/6 group">
      <div className="flex flex-col gap-2 sm:gap-2.5 w-full">
        <div className="aspect-4/3 relative rounded-[14px]">
          <SkeletonBox className="absolute inset-0 rounded-[14px]" />
          <SkeletonBox className="absolute top-2.5 right-2.5 h-5 w-12 rounded-full" />
        </div>
        <div className="px-1.5 sm:px-1 flex flex-col gap-1">
          <SkeletonBox className="h-5 rounded-md w-4/5 mb-1" />
          <div className="flex items-center justify-between gap-1.5 mt-0.5">
            <SkeletonBox className="h-3 rounded-md w-1/2" />
            <SkeletonBox className="h-4 rounded-md w-12" />
          </div>
          <div className="flex items-center justify-between mt-1 sm:mt-1.5">
            <SkeletonBox className="h-5 rounded-md w-16" />
            <SkeletonBox className="h-4 rounded-md w-8" />
          </div>
          <div className="flex items-center justify-end mt-2 pt-2 border-t border-black/6">
            <div className="flex gap-1.5">
              <SkeletonBox className="h-4 rounded-full w-10" />
              <SkeletonBox className="h-4 rounded-full w-10" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
