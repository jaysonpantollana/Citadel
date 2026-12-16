import type { RefObject } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import ListingCard from "../../components/ListingCard";
import { MapsSidebarSkeleton } from "../../components/skeleton/MapsSkeleton";
import type { MapsListing } from "./types";

interface MapsSidebarProps {
  loading: boolean;
  listings: MapsListing[];
  selectedListing: string | null;
  isSidebarCollapsed: boolean;
  sidebarRef: RefObject<HTMLDivElement | null>;
  onToggleSidebar: () => void;
  onSelectListing: (listing: MapsListing) => void;
  onOpenListing: (id: string) => void;
  onClearFilters: () => void;
}

/** Desktop collapsible listing sidebar + its edge toggle button. */
export function MapsSidebar({
  loading,
  listings,
  selectedListing,
  isSidebarCollapsed,
  sidebarRef,
  onToggleSidebar,
  onSelectListing,
  onOpenListing,
  onClearFilters,
}: MapsSidebarProps) {
  return (
    <>
      {/* Left Sidebar - Scrollable Listings */}
      <div
        className={`hidden md:block h-full overflow-hidden border-r border-black/8 bg-white z-20 shrink-0 ${isSidebarCollapsed ? "w-0" : "md:portrait:w-82.5 md:landscape:w-105 lg:w-120"}`}
      >
        <div
          ref={sidebarRef}
          className="w-full md:portrait:w-82.5 md:landscape:w-105 lg:w-120 h-full overflow-y-auto p-4 lg:p-5 flex flex-col gap-5"
        >
          <div
            role="status"
            aria-busy={loading || undefined}
            aria-label={loading ? "Loading listings" : undefined}
            className="flex flex-col gap-3.5"
          >
            {loading ? (
              <MapsSidebarSkeleton />
            ) : listings.length > 0 ? (
              listings.map((listing) => (
                <div
                  key={listing.id}
                  id={`listing-${listing.id}`}
                  className={`rounded-card cursor-pointer transition-shadow ${selectedListing === listing.id ? "ring-2 ring-[#17294F]/40 shadow-card" : ""}`}
                  onClick={() => onSelectListing(listing)}
                >
                  <ListingCard
                    listing={listing}
                    onClick={() => onOpenListing(listing.id)}
                    compact={true}
                  />
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                <div className="bg-[#17294F]/10 p-6 rounded-full mb-4">
                  <Search size={32} className="text-[#17294F]" />
                </div>
                <h3 className="font-display text-xl leading-tight tracking-[-0.02em] font-bold text-label mb-2">
                  No listings here
                </h3>
                <p className="text-label-2 text-[15px] leading-relaxed mb-6">
                  Try adjusting your filters or area.
                </p>
                <button
                  onClick={onClearFilters}
                  className="h-11 px-5 bg-[#17294F] text-white rounded-full text-[15px] font-semibold transition-[background-color,transform] duration-150 hover:bg-[#1e3466] active:scale-[0.97] outline-none focus-visible:ring-2 focus-visible:ring-[#17294F] focus-visible:ring-offset-2"
                >
                  Clear all filters
                </button>
              </div>
            )}
          </div>

          <div className="h-12" />
        </div>
      </div>

      {/* Desktop Collapse Toggle Button */}
      <button
        onClick={onToggleSidebar}
        aria-label={
          isSidebarCollapsed ? "Show listings panel" : "Hide listings panel"
        }
        aria-expanded={!isSidebarCollapsed}
        className={`hidden md:flex items-center justify-center absolute top-1/2 z-30 apple-glass border border-black/8 w-7 h-14 rounded-r-xl shadow-card -translate-y-1/2 transform transition-transform active:scale-95 ${isSidebarCollapsed ? "left-0" : "md:portrait:left-82.5 md:landscape:left-105 lg:left-120"}`}
      >
        {isSidebarCollapsed ? (
          <ChevronRight size={16} className="text-neutral-500" />
        ) : (
          <ChevronLeft size={16} className="text-neutral-500" />
        )}
      </button>
    </>
  );
}
