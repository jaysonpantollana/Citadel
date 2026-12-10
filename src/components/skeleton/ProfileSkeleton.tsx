// @context: Profile page skeleton — mirrors the loaded Profile layout end to end
// @purpose: Replaces the old flash of fallback defaults ("Your Name", "?" avatar)
//   with the real geometry: hero photo + frosted glass card (avatar, name, meta,
//   tag pills, bio), the 2 stat cards, section title, and the wide property card.
// @behavior: Hero crop/gradient reuse the real page's classes so the swap is
//   seamless; bars on the dark frosted card are translucent white, bars below
//   hero use the pale --skeleton-bg token on white surface cards.
// @dependencies: ProfilePropertyCardSkeleton, SkeletonPrimitives

import { ProfilePropertyCardSkeleton } from "./ProfilePropertyCardSkeleton";
import {
  SkeletonBox,
  SkeletonCircle,
  SkeletonRegion,
} from "./SkeletonPrimitives";

export function ProfileSkeleton() {
  return (
    <SkeletonRegion label="profile">
      {/* Hero — same crop + gradient as the real page */}
      <div className="relative min-h-[360px] md:min-h-[500px] w-full bg-black flex flex-col justify-end overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: 'url("/bg_2.webp")', opacity: 0.6 }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent"
        />

        {/* Top-right action placeholders (announcements / megaphone) */}
        <div
          aria-hidden="true"
          className="absolute top-0 right-0 flex items-center justify-end py-4 md:py-6 px-4 md:px-12 gap-4 z-10"
        >
          <SkeletonCircle className="w-10 h-10 md:w-16 md:h-16 bg-white/10" />
          <SkeletonCircle className="w-10 h-10 md:w-16 md:h-16 bg-white/10" />
        </div>

        <div className="relative w-full px-4 sm:px-6 lg:px-12 flex flex-col md:flex-row items-center z-10 pt-16 pb-2 md:pt-24 md:pb-12 gap-4 md:gap-0">
          <div className="relative w-full overflow-hidden rounded-[2rem] border border-white/25 bg-black/35 p-6 md:p-8 shadow-[0_25px_60px_-20px_rgba(0,0,0,0.7)] backdrop-blur-2xl backdrop-saturate-150 ring-1 ring-white/10">
            <div className="relative z-10 flex items-center gap-5">
              <SkeletonCircle className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 shrink-0 bg-white/15 ring-2 ring-white/50" />
              <div className="flex-1 min-w-0">
                <SkeletonBox className="h-8 md:h-9 rounded-md w-56 max-w-full bg-white/20 mb-3" />
                <div className="flex flex-wrap items-center gap-2">
                  <SkeletonBox className="h-4 rounded-md w-24 bg-white/15" />
                  <SkeletonBox className="h-4 rounded-md w-32 bg-white/10" />
                  <SkeletonBox className="h-4 rounded-md w-20 bg-white/10" />
                </div>
              </div>
            </div>

            {/* Tenant tag pills */}
            <div
              aria-hidden="true"
              className="relative z-10 mt-4 flex flex-wrap items-center gap-2"
            >
              <SkeletonBox className="h-7 rounded-full w-20 bg-white/[0.08]" />
              <SkeletonBox className="h-7 rounded-full w-24 bg-white/[0.08]" />
              <SkeletonBox className="h-7 rounded-full w-16 bg-white/[0.08]" />
            </div>

            {/* Bio lines under divider */}
            <div
              aria-hidden="true"
              className="relative z-10 mt-5 pt-5 border-t border-white/20 flex flex-col gap-2"
            >
              <SkeletonBox className="h-4 rounded-md w-3/4 bg-white/10" />
              <SkeletonBox className="h-4 rounded-md w-1/2 bg-white/[0.08]" />
            </div>
          </div>
        </div>
      </div>

      {/* Body — stat cards + properties, same container as real page */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20 mt-2 md:mt-8">
        <div className="grid grid-cols-2 gap-4 md:gap-6">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="bg-[var(--skeleton-surface)] rounded-[1.5rem] p-5 md:p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-black/[0.06] flex flex-col"
            >
              <SkeletonBox className="h-5 md:h-6 rounded-md w-24 mb-2 md:mb-4" />
              <div className="flex items-baseline gap-2 mt-auto">
                <SkeletonBox className="h-8 md:h-10 rounded-md w-14" />
                <SkeletonBox className="h-4 rounded-md w-12" />
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mt-12 mb-6 px-1 gap-4">
          <SkeletonBox className="h-8 md:h-10 rounded-md w-52" />
        </div>

        <ProfilePropertyCardSkeleton plain />
      </div>
    </SkeletonRegion>
  );
}
