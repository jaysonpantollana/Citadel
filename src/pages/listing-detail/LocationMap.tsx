import { lazy, Suspense } from "react";
import { MapPin, Maximize, Navigation } from "lucide-react";
import BackButton from "../../components/ui/BackButton";
import type { Listing } from "../../types";

const MapTilerView = lazy(() => import("../../components/MapTilerView"));

export function LocationSection({
  listing,
  hideControls,
  onExpand,
}: {
  listing: Listing;
  hideControls: boolean;
  onExpand: () => void;
}) {
  if (listing.lat == null || listing.lng == null) return null;
  return (
    <>
                <div className="py-12 border-t border-black/6 flex flex-col gap-6 mt-10">
                  <div className="flex items-center gap-3">
                    <MapPin
                      size={26}
                      className="text-[#ff3b30] shrink-0"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <h3 className="text-[20px] leading-[1.2] font-semibold tracking-[-0.015em] text-label">
                        {listing.location}
                      </h3>
                      <p className="text-[13px] text-label-2 mt-0.5 tabular-nums">
                        {listing.lat?.toFixed(4)}°, {listing.lng?.toFixed(4)}°
                      </p>
                    </div>
                  </div>

                  {/* Map View */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label="Expand map"
                    className="w-full h-[60vh] md:h-135 relative z-0 group cursor-pointer rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-[#17294F]"
                    onClick={() => onExpand()}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onExpand();
                      }
                    }}
                  >
                    <div className="absolute inset-0 z-20 group-hover:bg-black/3 transition-colors rounded-3xl pointer-events-none" />
                    <Suspense
                      fallback={
                        <div className="w-full h-full bg-grouped animate-pulse rounded-3xl" />
                      }
                    >
                      <MapTilerView
                        lat={listing.lat!}
                        lng={listing.lng!}
                        title={listing.title}
                        hideControls={hideControls}
                      />
                    </Suspense>
                    <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-30">
                      <span className="apple-glass-dark text-white pl-3.5 pr-4 py-2 rounded-full flex items-center gap-1.5 text-[13px] font-semibold transition-transform group-hover:scale-[1.03]">
                        <Maximize size={14} aria-hidden="true" />
                        Expand map
                      </span>
                    </div>
                  </div>
                </div>
    </>
  );
}

export function MapModal({
  listing,
  isOpen,
  hideControls,
  onClose,
}: {
  listing: Listing;
  isOpen: boolean;
  hideControls: boolean;
  onClose: () => void;
}) {
  if (!isOpen || listing.lat == null || listing.lng == null) return null;
  return (
    <>
        <div className="fixed inset-0 z-500 flex items-center justify-center p-0 md:p-10">
          <div
            onClick={() => onClose()}
            className="absolute inset-0 bg-black/90 backdrop-blur-xl"
          />
          <div className="relative w-full h-full md:max-w-6xl md:max-h-[85vh] bg-white md:rounded-[3rem] overflow-hidden shadow-[0_0_4px_rgba(0,0,0,0.3),0_0_100px_rgba(0,0,0,0.5)] flex flex-col">
            <div className="absolute left-[calc(1.5rem+env(safe-area-inset-left,0px))] top-[calc(1.5rem+env(safe-area-inset-top,0px))] z-600">
              <BackButton
                variant="icon"
                onClick={() => onClose()}
                ariaLabel="Close map"
              />
            </div>

            <div className="flex-1 w-full h-full">
              <Suspense
                fallback={
                  <div className="w-full h-full bg-neutral-100 animate-pulse" />
                }
              >
                <MapTilerView
                  lat={listing.lat!}
                  lng={listing.lng!}
                  title={listing.title}
                  loadImmediately={true}
                  hideControls={hideControls}
                />
              </Suspense>
            </div>

            <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-600 w-full px-6 flex justify-center">
              <div className="bg-neutral-900/60 backdrop-blur-xl rounded-2xl p-2.5 shadow-[0_0_3px_rgba(0,0,0,0.18),0_0_50px_rgba(0,0,0,0.3)] border border-white/5 w-fit flex items-center gap-3.5 cursor-default">
                <div className="w-8 h-8 bg-[#17294F] rounded-xl flex items-center justify-center shadow-lg shrink-0">
                  <Navigation size={16} className="text-white fill-white/20" />
                </div>
                <div className="flex flex-col pr-2">
                  <h4 className="text-xs font-black text-white leading-tight">
                    {listing.location}
                  </h4>
                  <p className="text-[8px] font-bold text-white/30 mt-0.5 uppercase tracking-wider">
                    {listing.lat?.toFixed(4)}°, {listing.lng?.toFixed(4)}°
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
    </>
  );
}
