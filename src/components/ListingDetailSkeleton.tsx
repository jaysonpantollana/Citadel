// @context: Listing detail page skeleton — mirrors ListingDetail layout section by section
// @purpose: Desktop header + mobile gallery, gallery grid, title, location/About/Tenants/
//   Amenities (pills)/Doc/Reviews/Map/Host sections, booking sidebar (stacked on mobile,
//   sticky on lg), and the real Footer (static). Reuses the real page's wrapper classes.

import Footer from "./Footer";
import {
  SkeletonBox,
  SkeletonCircle,
  SkeletonRegion,
  SkeletonText,
} from "./skeleton/SkeletonPrimitives";

export default function ListingDetailSkeleton() {
  return (
    <div className="min-h-dvh bg-neutral-50 md:bg-white pb-16 text-neutral-900">
      <SkeletonRegion label="listing">
        {/* Desktop header (real: sticky h-16, pill back button) */}
        <div className="hidden md:block sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <SkeletonBox className="h-10 w-28 rounded-full -ml-2" />
            <div className="flex items-center gap-4" />
          </div>
        </div>

        {/* Mobile floating back + gallery skeleton */}
        <div className="md:hidden">
          <div className="fixed top-6 left-6 z-50">
            <SkeletonCircle className="w-11 h-11 min-h-11 min-w-11" />
          </div>
          <div className="relative h-[55vh] w-full">
            <SkeletonBox className="absolute inset-0" />
            <SkeletonBox className="absolute bottom-14 right-6 h-5 w-16 rounded-md" />
            <SkeletonBox className="absolute bottom-4 right-4 h-12 w-32 rounded-xl" />
          </div>
        </div>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24 md:pb-12 relative md:static mt-0">
          {/* Desktop gallery grid (real: main 2x2 + up to 4 thumbs) */}
          <div className="hidden md:block relative group mb-8">
            <div className="grid grid-cols-1 md:grid-cols-4 md:grid-rows-2 gap-2 h-64 md:h-[400px] lg:h-[500px] rounded-2xl overflow-hidden shadow-sm">
              <SkeletonBox className="md:col-span-2 md:row-span-2" />
              {[1, 2, 3, 4].map((i) => (
                <SkeletonBox key={i} className="hidden md:block" />
              ))}
            </div>
          </div>

          {/* Title bar */}
          <div className="mb-2 pt-4">
            <SkeletonBox className="h-9 md:h-11 rounded-md w-3/4 md:w-1/2" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-16 pb-32">
            <div className="lg:col-span-2">
              {/* Location */}
              <div className="flex justify-between items-center pb-8 border-b border-gray-100">
                <SkeletonBox className="h-6 rounded-md w-64" />
              </div>

              {/* About */}
              <div className="py-10 border-b border-gray-100">
                <SkeletonBox className="h-7 rounded-md w-32 mb-6" />
                <SkeletonText lines={4} lineClassName="h-5" className="gap-3" />
              </div>

              {/* Tenants avatar stack */}
              <div className="py-10 border-b border-gray-100">
                <div className="flex items-center gap-2 mb-5">
                  <SkeletonCircle className="w-6 h-6" />
                  <SkeletonBox className="h-6 rounded-md w-40" />
                </div>
                <div className="flex items-center">
                  {[1, 2, 3, 4].map((i) => (
                    <SkeletonCircle
                      key={i}
                      className="w-11 h-11 border-2 border-white shadow-sm -ml-2.5 first:ml-0"
                    />
                  ))}
                </div>
              </div>

              {/* Amenities — real shape is flex-wrap pills */}
              <div className="py-12 border-b border-gray-100">
                <SkeletonBox className="h-7 rounded-md w-48 mb-8" />
                <div className="flex flex-wrap gap-4 mb-8">
                  <SkeletonBox className="h-[52px] w-36 rounded-xl" />
                  <SkeletonBox className="h-[52px] w-28 rounded-xl" />
                  <SkeletonBox className="h-[52px] w-40 rounded-xl" />
                </div>
                <SkeletonBox className="h-12 w-44 rounded-xl" />
              </div>

              {/* Pre-contractual doc card */}
              <div className="py-12 border-b border-gray-100">
                <SkeletonBox className="flex items-center justify-between p-5 rounded-2xl w-full h-[92px]" />
              </div>

              {/* Reviews */}
              <div className="py-10">
                <div className="flex items-center gap-3 mb-8">
                  <SkeletonCircle className="w-8 h-8" />
                  <SkeletonBox className="h-7 rounded-md w-44" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="bg-[var(--skeleton-surface)] border border-black/[0.06] rounded-3xl p-6 flex flex-col gap-4 shadow-sm"
                    >
                      <div className="flex items-center gap-3">
                        <SkeletonCircle className="w-11 h-11 ring-2 ring-white shrink-0" />
                        <div className="flex flex-col gap-2 flex-1">
                          <SkeletonBox className="h-4 rounded-md w-1/2" />
                          <SkeletonBox className="h-3 rounded-md w-1/3" />
                        </div>
                      </div>
                      <SkeletonText lines={3} />
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <SkeletonBox key={s} className="w-3 h-3 rounded-sm" />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-8 flex">
                  <SkeletonBox className="h-12 w-44 rounded-xl" />
                </div>
              </div>

              {/* Map */}
              <div className="py-12 border-t border-gray-100 flex flex-col gap-8 mt-10">
                <div className="flex items-center gap-4">
                  <SkeletonCircle className="w-14 h-14 shrink-0" />
                  <div className="flex flex-col gap-2">
                    <SkeletonBox className="h-6 rounded-md w-48" />
                    <SkeletonBox className="h-4 rounded-md w-64" />
                  </div>
                </div>
                <SkeletonBox className="w-full h-[60vh] md:h-[540px] rounded-3xl" />
              </div>

              {/* Host profile */}
              <div className="py-10 border-t border-neutral-100 mt-6">
                <SkeletonBox className="h-7 rounded-md w-40 mb-8" />
                <div className="flex flex-col md:flex-row gap-8 md:gap-12">
                  <div className="w-full md:w-1/2">
                    <div className="flex items-center gap-5 mb-8">
                      <SkeletonCircle className="w-16 h-16 shrink-0" />
                      <div className="flex flex-col gap-2 flex-1">
                        <SkeletonBox className="h-6 rounded-md w-40" />
                        <SkeletonBox className="h-4 rounded-md w-24" />
                      </div>
                    </div>
                    <SkeletonText lines={3} />
                  </div>
                  <div className="w-full md:w-1/2 grid grid-cols-2 gap-6 py-5 border-y border-neutral-100 mb-8 h-fit">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="flex flex-col gap-2">
                        <SkeletonBox className="h-6 rounded-md w-14" />
                        <SkeletonBox className="h-3 rounded-md w-20" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Booking sidebar — stacks below content on mobile, sticky on lg (as real) */}
            <div className="lg:col-span-1">
              <div className="sticky top-14 lg:top-20 flex flex-col gap-4 max-h-[calc(100dvh-120px)]">
                <div className="border border-black/[0.06] rounded-[2.5rem] py-8 px-8 shadow-2xl flex flex-col gap-5 bg-[var(--skeleton-surface)] overflow-y-auto min-h-0">
                  <SkeletonBox className="bg-neutral-50 px-5 py-4 rounded-[2rem] h-[68px] w-full" />
                  <div className="rounded-[1.5rem] p-6 border border-black/[0.06] flex flex-col gap-4">
                    <div className="flex items-center gap-3">
                      <SkeletonCircle className="w-12 h-12 ring-2 ring-white shrink-0" />
                      <div className="flex flex-col gap-2 flex-1">
                        <SkeletonBox className="h-5 rounded-md w-1/2" />
                        <SkeletonBox className="h-3 rounded-md w-1/3" />
                      </div>
                    </div>
                    <SkeletonText lines={2} />
                    <SkeletonBox className="h-10 rounded-lg w-full" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </SkeletonRegion>
      {/* Footer is static — render the real one */}
      <Footer />
    </div>
  );
}
