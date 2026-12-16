import ListingCard from "../../components/ListingCard";
import { MapsMobileSkeleton } from "../../components/skeleton/MapsSkeleton";
import type { MapsListing } from "./types";

interface MapsMobileListProps {
  loading: boolean;
  listings: MapsListing[];
  selectedListing: string | null;
  onSelectListing: (listing: MapsListing) => void;
  onOpenListing: (id: string) => void;
}

/** Mobile bottom horizontal listing carousel over the map. */
export function MapsMobileList({
  loading,
  listings,
  selectedListing,
  onSelectListing,
  onOpenListing,
}: MapsMobileListProps) {
  return (
    <div className="md:hidden absolute bottom-[calc(1.5rem+env(safe-area-inset-bottom,0px))] left-0 right-0 z-40 px-4 pb-0">
      <div
        role="status"
        aria-busy={loading || undefined}
        aria-label={loading ? "Loading listings" : undefined}
        className="flex gap-4 overflow-x-auto snap-x snap-mandatory [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] scrollbar-none"
      >
        {loading ? (
          <MapsMobileSkeleton />
        ) : listings.length === 0 ? (
          <div className="w-full bg-white rounded-card shadow-card ring-1 ring-black/6 p-5 text-center">
            <p className="font-display text-base font-bold text-label">
              No stays here
            </p>
            <p className="mt-1 text-sm leading-relaxed text-label-2">
              Try adjusting your filters or area.
            </p>
          </div>
        ) : (
          listings.map((listing) => (
            <div
              key={listing.id}
              id={`mobile-listing-${listing.id}`}
              className="snap-center shrink-0 w-full flex justify-center"
              onClick={() => onSelectListing(listing)}
            >
              <div
                className={`w-full [@media(max-height:600px)_and_(orientation:landscape)]:max-w-85 rounded-card transition-transform ${selectedListing === listing.id ? "ring-2 ring-[#17294F]/40 shadow-card scale-[1.01]" : "scale-100"}`}
              >
                <ListingCard
                  listing={listing}
                  onClick={() => onOpenListing(listing.id)}
                  compact={true}
                />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
