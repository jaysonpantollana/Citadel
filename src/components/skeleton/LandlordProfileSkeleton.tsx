// @context: Public landlord profile skeleton — mirrors LandlordProfile cover layout
// @purpose: Cover block (h-64 sm:h-80 md:h-96) with the bottom-offset glass profile card
//   (w-24/sm:w-28 avatar), stats card grid, and the 1/2/3/4-col listings grid — the shape
//   the real page swaps into, so the swap no longer shifts.

import ListingCardSkeleton from "../ListingCardSkeleton";
import {
  SkeletonBox,
  SkeletonCircle,
  SkeletonRegion,
} from "./SkeletonPrimitives";

export function LandlordProfileSkeleton() {
  return (
    <SkeletonRegion label="landlord profile">
      {/* Cover + bottom-offset profile card (real: absolute bottom-0 overlay) */}
      <div className="relative w-full h-64 sm:h-80 md:h-96">
        <SkeletonBox className="absolute inset-0" />
        <div className="absolute bottom-0 left-0 right-0 px-4 sm:px-6 md:px-12 pb-6">
          <div className="max-w-7xl mx-auto">
            <div className="bg-(--skeleton-surface) border border-black/6 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5 max-w-2xl">
              <SkeletonCircle className="w-24 h-24 sm:w-28 sm:h-28 shrink-0" />
              <div className="flex-1 min-w-0 w-full">
                <SkeletonBox className="h-8 rounded-md w-3/4 mb-2" />
                <SkeletonBox className="h-4 rounded-md w-1/3" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
        {/* Stats card */}
        <div className="bg-(--skeleton-surface) rounded-2xl p-5 sm:p-6 mb-6 shadow-[0_0_2px_rgb(0,0,0,0.04),0_0_30px_rgb(0,0,0,0.05)] border border-black/6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex flex-col gap-2">
                <SkeletonBox className="h-7 rounded-md w-14" />
                <SkeletonBox className="h-3 rounded-md w-20" />
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between mb-5">
          <SkeletonBox className="h-6 rounded-md w-32" />
        </div>

        {/* Listings grid — same breakpoints as the real grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="relative">
              <ListingCardSkeleton />
            </div>
          ))}
        </div>
      </div>
    </SkeletonRegion>
  );
}
