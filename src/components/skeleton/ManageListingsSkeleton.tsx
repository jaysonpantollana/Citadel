// @context: Manage Listings page skeleton — mirrors ManageListings card geometry 1:1
// @purpose: Title bar + 3 wide listing cards (image sm:w-1/3 md:w-1/4 aspect-[4/3],
//   title/badge row, location, pills, price + 2 action buttons). Page keeps real Navbar/Footer.

import { SkeletonBox, SkeletonRegion } from "./SkeletonPrimitives";

export function ManageListingsSkeleton() {
  return (
    <SkeletonRegion label="manage listings">
      <SkeletonBox className="h-10 rounded w-64 mb-8" />
      <div className="flex flex-col gap-6">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-[var(--skeleton-surface)] rounded-3xl p-4 sm:p-6 shadow-sm border border-black/[0.06] flex flex-col sm:flex-row gap-6"
          >
            <SkeletonBox className="w-full sm:w-1/3 md:w-1/4 aspect-[4/3] rounded-2xl shrink-0" />
            <div className="flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-4 mb-2">
                  <SkeletonBox className="h-8 rounded w-1/2" />
                  <SkeletonBox className="h-6 rounded-full w-24 shrink-0" />
                </div>
                <SkeletonBox className="h-5 rounded w-1/3 mb-4" />
                <div className="flex flex-wrap gap-2 mb-4">
                  <SkeletonBox className="h-6 rounded-full w-16" />
                  <SkeletonBox className="h-6 rounded-full w-20" />
                  <SkeletonBox className="h-6 rounded-full w-24" />
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mt-4 pt-4 border-t border-black/[0.06]">
                <SkeletonBox className="h-8 rounded w-32" />
                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <SkeletonBox className="h-10 rounded-full w-24 flex-1 sm:flex-none" />
                  <SkeletonBox className="h-10 rounded-full w-24 flex-1 sm:flex-none" />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </SkeletonRegion>
  );
}
