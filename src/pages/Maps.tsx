// @context: Maps page — map-based listing discovery
// @purpose: Sidebar listing panel + MapTiler map view with interactive filtering and card selection
// @behavior: Left panel shows filterable listing cards; map shows markers for visible listings; card hover syncs with map
// @dependencies: useListings, useListingsFilter, ListingCard, Filters, lucide-react
// @structure: Orchestrator only — search/dropdown state (useMapsSearch), map lifecycle
//   (useMapsMap, dynamic SDK import) and layout subcomponents live under ./maps/

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useListings } from "../hooks/useListings";
import { useListingsFilter } from "../hooks/useListingsFilter";
import BackButton from "../components/ui/BackButton";
import { coordsForListing } from "../lib/constants";
import { MAPS_FILTERS } from "./maps/constants";
import { MapsMapPane } from "./maps/MapsMapPane";
import { MapsMobileList } from "./maps/MapsMobileList";
import { MapsSearchHeader } from "./maps/MapsSearchHeader";
import { MapsSidebar } from "./maps/MapsSidebar";
import type { MapsListing } from "./maps/types";
import { useMapsMap } from "./maps/useMapsMap";
import { useMapsSearch } from "./maps/useMapsSearch";

export default function Maps() {
  const { listings: LISTINGS, loading } = useListings();
  const apiKey = import.meta.env.VITE_MAPTILER_API_KEY || "";
  const navigate = useNavigate();

  const search = useMapsSearch();
  const [selectedListing, setSelectedListing] = useState<string | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  useEffect(() => {
    document.title = "Maps | CITADEL";
  }, []);

  const filteredRaw = useListingsFilter(
    LISTINGS,
    MAPS_FILTERS,
    search.searchQuery,
  );
  // Every listing gets a pin: real coords when stored, else a deterministic
  // Iligan-area fallback (see coordsForListing) instead of being filtered out.
  const filteredListings: MapsListing[] = useMemo(
    () =>
      filteredRaw.map((l) => {
        const [lng, lat] = coordsForListing(l);
        return { ...l, lat, lng };
      }),
    [filteredRaw],
  );

  const mapApi = useMapsMap({
    apiKey,
    listings: filteredListings,
    selectedListing,
    isSidebarCollapsed,
    onSelectListing: setSelectedListing,
    onClearSelection: () => setSelectedListing(null),
    onOpenListing: (id) => navigate(`/listing/${id}`),
  });

  const handleListingClick = (listing: MapsListing) => {
    setSelectedListing(listing.id);
    mapApi.scrollToListing(listing.id);
    mapApi.flyToListing(listing);
  };

  // Mobile carousel tap: select + fly only (no sidebar scroll, as before).
  const handleMobileSelect = (listing: MapsListing) => {
    setSelectedListing(listing.id);
    mapApi.flyToListing(listing);
  };

  return (
    <div className="flex flex-col h-dvh bg-white relative">
      {/* Floating back over the map (mobile) — canonical icon BackButton */}
      <BackButton
        variant="icon"
        className="absolute top-[calc(5.75rem+env(safe-area-inset-top,0px))] left-[calc(0.75rem+env(safe-area-inset-left,0px))] z-30 md:hidden"
      />

      <MapsSearchHeader
        searchQuery={search.searchQuery}
        onSearchQueryChange={search.setSearchQuery}
        isSearchActive={search.isSearchActive}
        onSearchActiveChange={search.setIsSearchActive}
        activeDropdown={search.activeDropdown}
        dropdownPosition={search.dropdownPosition}
        selectedLocation={search.selectedLocation}
        selectedBudget={search.selectedBudget}
        dropdownRef={search.dropdownRef}
        locationTriggerRef={search.locationTriggerRef}
        budgetTriggerRef={search.budgetTriggerRef}
        onToggleDropdown={search.toggleDropdown}
        onSelectLocation={search.selectLocation}
        onSelectBudget={search.selectBudget}
      />

      <main id="main-content" className="flex flex-1 overflow-hidden relative">
        <MapsSidebar
          loading={loading}
          listings={filteredListings}
          selectedListing={selectedListing}
          isSidebarCollapsed={isSidebarCollapsed}
          sidebarRef={mapApi.sidebarRef}
          onToggleSidebar={() => setIsSidebarCollapsed((v) => !v)}
          onSelectListing={handleListingClick}
          onOpenListing={(id) => navigate(`/listing/${id}`)}
          onClearFilters={() => search.setSearchQuery("")}
        />

        <MapsMapPane
          apiKey={apiKey}
          loading={loading}
          mapContainerRef={mapApi.mapContainerRef}
          onZoomIn={mapApi.zoomIn}
          onZoomOut={mapApi.zoomOut}
        />

        <MapsMobileList
          loading={loading}
          listings={filteredListings}
          selectedListing={selectedListing}
          onSelectListing={handleMobileSelect}
          onOpenListing={(id) => navigate(`/listing/${id}`)}
        />
      </main>
    </div>
  );
}
