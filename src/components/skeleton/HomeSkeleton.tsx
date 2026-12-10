// @context: Home page skeleton — mirrors the loaded Home main content
// @purpose: Three carousel rails (Recommended / Top Listing / Near MSU-IIT) at the real
//   carousel item widths, with the desktop prev/next arrow placeholders the real
//   ListingCarousel header row keeps — so listings swap in without vertical shift.
// @behavior: Hero + category bar render for real above this; only the listing rails
//   are placeholdered while useListings loads. Bars use the pale --skeleton-bg token.
// @dependencies: ListingCardSkeleton, SkeletonPrimitives

import ListingCardSkeleton from "../ListingCardSkeleton";
import { SkeletonCircle, SkeletonRegion } from "./SkeletonPrimitives";

export function HomeSkeleton({ itemClassName }: { itemClassName: string }) {
  return (
    <SkeletonRegion label="home listings" className="flex flex-col gap-8">
      {[0, 1, 2].map((rail) => (
        <div
          key={rail}
          data-testid="home-skeleton-rail"
          className="flex flex-col gap-2 md:gap-3"
        >
          {/* Real header row: title hidden on Home, arrows remain on md+ */}
          <div className="flex items-center justify-between" aria-hidden="true">
            <div className="hidden md:block" />
            <div
              data-testid="home-skeleton-arrows"
              className="hidden md:flex items-center gap-3"
            >
              <SkeletonCircle className="w-10 h-10" />
              <SkeletonCircle className="w-10 h-10" />
            </div>
          </div>

          <div className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-3 pb-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className={itemClassName}>
                <ListingCardSkeleton />
              </div>
            ))}
          </div>
        </div>
      ))}
    </SkeletonRegion>
  );
}
