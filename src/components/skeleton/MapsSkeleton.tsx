// @context: Maps page skeletons — sidebar rows, map pane, and mobile card peek
// @purpose: Sidebar mirrors the compact ListingCard rows; the map pane ghosts pale
//   "roads"/blocks with listing pins where MapTiler markers will land; the mobile
//   strip shows one full card plus a peeking next card to signal horizontal scroll.
// @behavior: Sidebar/mobile are plain (the page wrappers already carry
//   role="status"); the map pane carries its own status role. All bars stay on the
//   pale --skeleton-bg token — nothing dark.
// @dependencies: ListingCardSkeleton, SkeletonPrimitives

import ListingCardSkeleton from "../ListingCardSkeleton";
import { SkeletonBox, SkeletonCircle } from "./SkeletonPrimitives";

export function MapsSidebarSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="rounded-xl">
          <ListingCardSkeleton compact />
        </div>
      ))}
    </div>
  );
}

const PINS = [
  "left-[18%] top-[30%]",
  "left-[46%] top-[52%]",
  "left-[68%] top-[24%]",
  "left-[58%] top-[68%]",
];

export function MapsMapSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading map"
      className="absolute inset-0 z-[5] overflow-hidden bg-[var(--skeleton-surface)] animate-pulse pointer-events-none"
    >
      {/* Ghost roads */}
      <div
        aria-hidden="true"
        className="absolute -left-[10%] top-[34%] h-9 w-[120%] -rotate-6 bg-[var(--skeleton-bg)] opacity-70"
      />
      <div
        aria-hidden="true"
        className="absolute left-[30%] -top-[10%] h-[120%] w-7 rotate-3 bg-[var(--skeleton-bg)] opacity-70"
      />
      <div
        aria-hidden="true"
        className="absolute -left-[10%] top-[72%] h-6 w-[120%] rotate-2 bg-[var(--skeleton-bg)] opacity-50"
      />

      {/* City blocks */}
      <SkeletonBox className="absolute left-[6%] top-[10%] h-20 w-28 rounded-xl opacity-60" />
      <SkeletonBox className="absolute right-[8%] top-[14%] h-24 w-32 rounded-xl opacity-60" />
      <SkeletonBox className="absolute left-[10%] bottom-[12%] h-24 w-36 rounded-xl opacity-50" />
      <SkeletonBox className="absolute right-[14%] bottom-[8%] h-20 w-24 rounded-xl opacity-50" />

      {/* Listing pins */}
      {PINS.map((pos, i) => (
        <div
          key={i}
          data-testid="map-skeleton-pin"
          aria-hidden="true"
          className={`absolute ${pos}`}
        >
          <div className="relative">
            <SkeletonCircle className="w-9 h-9 ring-2 ring-white" />
            <span className="absolute left-1/2 top-1/2 block w-3 h-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--skeleton-surface)]" />
          </div>
        </div>
      ))}

      {/* Attribution pill */}
      <SkeletonBox className="absolute bottom-3 left-3 h-4 w-44 rounded-full opacity-70" />
    </div>
  );
}

export function MapsMobileSkeleton() {
  return (
    <>
      {[0, 1].map((i) => (
        <div
          key={i}
          data-testid="maps-mobile-skeleton-card"
          aria-hidden={i === 1 || undefined}
          className="snap-center shrink-0 w-[86%] [@media(max-height:600px)_and_(orientation:landscape)]:max-w-[340px]"
        >
          <div className="rounded-[1.5rem] bg-white shadow-2xl">
            <ListingCardSkeleton compact />
          </div>
        </div>
      ))}
    </>
  );
}
