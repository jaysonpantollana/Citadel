// @context: ToRate page skeleton — one reservation's listing card + collapsed review pill
// @purpose: The page only ever renders reservations.slice(0,1), so the skeleton is a single
//   wide card (reusing ProfilePropertyCardSkeleton geometry via label) plus the centred
//   "Add review" pill placeholder (static label, no data).

import { SkeletonBox, SkeletonRegion } from "./SkeletonPrimitives";
import { ProfilePropertyCardSkeleton } from "./ProfilePropertyCardSkeleton";

export function ToRateSkeleton() {
  return (
    <SkeletonRegion label="reservations to rate">
      <ProfilePropertyCardSkeleton plain />
      <div className="flex justify-center">
        <SkeletonBox className="h-12 w-44 rounded-full" />
      </div>
    </SkeletonRegion>
  );
}
