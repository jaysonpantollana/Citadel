// @context: Landlord Reviews page skeleton — mirrors review-group card geometry
// @purpose: 3 cards with the real wide-card shape (lg:w-[380px] lg:h-[260px] image,
//   title/rating header, amenity pills, price row, reviews toggle bar).

import { SkeletonBox, SkeletonRegion } from "./SkeletonPrimitives";

export function LandlordReviewsSkeleton() {
  return (
    <SkeletonRegion label="reviews">
      <div className="flex flex-col gap-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-[var(--skeleton-surface)] rounded-[1.5rem] md:rounded-[2rem] p-3 md:p-4 flex flex-col border border-black/[0.06] shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden"
          >
            <div className="w-full flex flex-col lg:flex-row gap-4 md:gap-6">
              <SkeletonBox className="w-full lg:w-[380px] aspect-[4/3] lg:aspect-auto h-auto lg:h-[260px] rounded-2xl md:rounded-[1.5rem] shrink-0" />
              <div className="flex-1 flex flex-col justify-between py-1 px-1 md:py-2 md:px-2 md:pr-4 min-w-0">
                <div>
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <SkeletonBox className="h-6 md:h-7 rounded-md w-1/2" />
                    <SkeletonBox className="h-6 rounded-full w-16 shrink-0" />
                  </div>
                  <div className="flex flex-wrap gap-2 mb-4">
                    <SkeletonBox className="h-7 rounded-full w-24" />
                    <SkeletonBox className="h-7 rounded-full w-20" />
                    <SkeletonBox className="h-7 rounded-full w-28" />
                  </div>
                  <SkeletonBox className="h-4 rounded-md w-2/5" />
                </div>
                <div className="flex items-baseline gap-1 mt-8 lg:mt-0 pt-4 border-t border-black/[0.06] lg:border-none lg:pt-0">
                  <SkeletonBox className="h-8 rounded-md w-36" />
                </div>
              </div>
            </div>
            <div className="w-full border-t border-black/[0.06] mt-3">
              <div className="w-full flex items-center justify-between px-5 py-3.5 bg-neutral-50/50">
                <SkeletonBox className="h-4 rounded-md w-40" />
                <SkeletonBox className="h-4 w-4 rounded" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </SkeletonRegion>
  );
}
