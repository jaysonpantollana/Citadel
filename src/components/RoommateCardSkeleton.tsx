// @context: Roommate card skeleton — loading placeholder matching RoommateCard layout
// @purpose: Avatar/name header, bio lines, tag pills, budget footer, CTA button.
//   Note: currently unused (no roommate route is mounted); kept consistent with primitives.

import {
  SkeletonBox,
  SkeletonCircle,
  SkeletonText,
} from "./skeleton/SkeletonPrimitives";

export default function RoommateCardSkeleton() {
  return (
    <div className="animate-pulse bg-[var(--skeleton-surface)] rounded-2xl p-6 md:p-7 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-black/[0.06] flex flex-col h-full text-left">
      <div className="flex flex-row items-start gap-4 mb-5">
        <SkeletonCircle className="w-16 h-16 flex-shrink-0 border-4 border-neutral-100" />
        <div className="flex-1 min-w-0 pt-1">
          <SkeletonBox className="h-5 rounded-md w-3/4 mb-2" />
          <SkeletonText lines={2} className="gap-1.5" lineClassName="h-3" />
        </div>
      </div>
      <SkeletonText lines={3} className="mb-5 flex-grow" />
      <div className="flex flex-wrap items-center gap-2 mb-6">
        {[1, 2, 3].map((i) => (
          <SkeletonBox key={i} className="h-8 rounded-full w-20" />
        ))}
      </div>
      <div className="pt-5 border-t border-black/[0.06] flex flex-col gap-2 mb-6">
        <SkeletonBox className="h-3.5 rounded-md w-1/2" />
        <SkeletonBox className="h-6 rounded-md w-1/3" />
      </div>
      <SkeletonBox className="w-full h-12 rounded-2xl" />
    </div>
  );
}
