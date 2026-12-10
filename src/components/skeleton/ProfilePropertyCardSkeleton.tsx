// @context: Wide property-card skeleton shared by Profile (landlord + tenant) and ToRate
// @purpose: Mirrors the real card geometry — max-w-[340px] md:max-w-none shell, image
//   lg:w-[380px] lg:h-[260px] aspect-[4/3], title/badge row, meta, amenity pills, price row.
// @behavior: withActions adds the landlord Edit/visibility row (Profile landlord branch);
//   tenant/ToRate cards have no buttons, so it stays off there.

import {
  SkeletonBox,
  SkeletonCircle,
  SkeletonRegion,
} from "./SkeletonPrimitives";

export function ProfilePropertyCardSkeleton({
  label = "properties",
  withActions = false,
  plain = false,
}: {
  label?: string;
  withActions?: boolean;
  /** Skip the aria region wrapper (a parent skeleton already provides one). */
  plain?: boolean;
}) {
  const card = (
    <div className="flex flex-col gap-6 mb-6">
      <div className="bg-[var(--skeleton-surface)] rounded-[1.5rem] md:rounded-[2rem] p-3 md:p-4 flex flex-col lg:flex-row gap-4 md:gap-6 border border-black/[0.06] shadow-[0_8px_30px_rgb(0,0,0,0.04)] mx-auto max-w-[340px] md:max-w-none w-full">
        <SkeletonBox className="w-full lg:w-[380px] aspect-[4/3] lg:aspect-auto h-auto lg:h-[260px] rounded-2xl md:rounded-[1.5rem] shrink-0" />
        <div className="flex-1 flex flex-col justify-between py-1 px-1 md:py-2 md:px-2 md:pr-4">
          <div>
            <div className="flex flex-col sm:flex-row justify-between items-start gap-2 md:gap-4 mb-2">
              <SkeletonBox className="h-6 md:h-7 rounded-md w-1/2" />
              <SkeletonBox className="h-6 rounded-full w-20 shrink-0" />
            </div>
            <SkeletonBox className="h-4 rounded-md w-1/3 mb-3" />
            <div className="flex flex-wrap items-center gap-2">
              <SkeletonBox className="h-6 rounded-full w-16" />
              <SkeletonBox className="h-6 rounded-full w-20" />
              <SkeletonBox className="h-6 rounded-full w-14" />
            </div>
            <div className="flex items-center mt-4 pt-3 border-t border-black/[0.06]">
              <SkeletonCircle className="h-7 w-7 border-2 border-white" />
              <SkeletonCircle className="h-7 w-7 border-2 border-white -ml-1.5" />
              <SkeletonCircle className="h-7 w-7 border-2 border-white -ml-1.5" />
            </div>
          </div>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mt-8 md:mt-0 pt-4 border-t border-black/[0.06] lg:border-none lg:pt-0">
            <SkeletonBox className="h-8 rounded-md w-32" />
            {withActions && (
              <div className="flex gap-3 w-full md:w-auto">
                <SkeletonBox className="h-11 rounded-full w-24 flex-1 md:flex-none" />
                <SkeletonBox className="h-6 rounded-full w-11 shrink-0" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
  return plain ? card : <SkeletonRegion label={label}>{card}</SkeletonRegion>;
}
