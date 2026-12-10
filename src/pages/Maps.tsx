// @context: Maps page â€” map-based listing discovery
// @purpose: Sidebar listing panel + MapTiler map view with interactive filtering and card selection
// @behavior: Left panel shows filterable listing cards; map shows markers for visible listings; card hover syncs with map
// @dependencies: useListings, useListingsFilter, ListingCard, MapTilerView, Filters, BottomNav, Footer, lucide-react

import React, { useState, useRef, useEffect, useMemo } from "react";
import { useListings } from "../hooks/useListings";
import { useListingsFilter } from "../hooks/useListingsFilter";
import ListingCard from "../components/ListingCard";
import ListingCardSkeleton from "../components/ListingCardSkeleton";
import {
  Search,
  MapPin,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  X,
  Wallet,
  ChevronDown,
  Check,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Listing } from "../types";
import SearchDropdown from "../components/SearchDropdown";
import { FilterState } from "../types";
import * as maptilersdk from "@maptiler/sdk";
import "@maptiler/sdk/dist/maptiler-sdk.css";
import { BARANGAY_LOCATIONS } from "../lib/constants";
export default function Maps() {
  const { listings: LISTINGS, loading } = useListings();
  const apiKey = import.meta.env.VITE_MAPTILER_API_KEY || "";
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [selectedListing, setSelectedListing] = useState<string | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<
    "location" | "budget" | "general" | null
  >(null);
  const [dropdownPosition, setDropdownPosition] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);

  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [selectedBudget, setSelectedBudget] = useState<string | null>(null);
  const locationTriggerRef = useRef<HTMLDivElement>(null);
  const budgetTriggerRef = useRef<HTMLDivElement>(null);

  const budgetRanges = [
    { label: "₱1k - ₱2k" },
    { label: "₱2k - ₱3k" },
    { label: "₱3k - ₱4k" },
    { label: "₱4k - ₱5k" },
    { label: "₱5k - ₱6k" },
    { label: "₱6k - ₱7k" },
    { label: "₱7k - ₱8k" },
    { label: "₱8k - ₱9k" },
    { label: "₱9k - ₱10k" },
    { label: "₱10k+" },
  ];

  useEffect(() => {
    document.title = "Maps | CITADEL";
  }, []);

  const hasSelections = selectedLocation || selectedBudget;
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const markers = useRef<{ [key: string]: any }>({});
  const mapPopups = useRef<{ [key: string]: any }>({});
  const sdkRef = useRef<any>(null);
  const filters: FilterState = {
    minPrice: 0,
    maxPrice: 50000,
    sortBy: "relevance",
    minRating: 0,
  };

  useEffect(() => {
    function handleClickOutside(event: PointerEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setActiveDropdown(null);
        setDropdownPosition(null);
        setIsSearchActive(false);
      }
    }
    document.addEventListener("pointerdown", handleClickOutside);
    return () =>
      document.removeEventListener("pointerdown", handleClickOutside);
  }, []);

  const toggleDropdown = (dropdown: "location" | "budget" | "general") => {
    if (activeDropdown === dropdown) {
      setActiveDropdown(null);
      setDropdownPosition(null);
    } else {
      const triggerRef =
        dropdown === "location" ? locationTriggerRef : budgetTriggerRef;
      if (triggerRef.current && dropdownRef.current) {
        const triggerRect = triggerRef.current.getBoundingClientRect();
        const panelWidth = Math.min(340, window.innerWidth - 24);
        setDropdownPosition({
          top: triggerRect.bottom + 8,
          left: Math.min(
            Math.max(triggerRect.left, 12),
            window.innerWidth - panelWidth - 12,
          ),
          width: panelWidth,
        });
      }
      setActiveDropdown(dropdown);
    }
  };

  const handleSelectListing = (id: string) => {
    const listing = LISTINGS?.find((l) => l.id === id);
    if (listing) {
      handleListingClick(listing);
    }
    setActiveDropdown(null);
    setDropdownPosition(null);
    setIsSearchActive(false);
  };

  const filteredRaw = useListingsFilter(LISTINGS, filters, searchQuery);
  const filteredListings = useMemo(
    () => filteredRaw.filter((l) => l.lat && l.lng),
    [filteredRaw],
  );

  const selectedListingRef = useRef(selectedListing);
  const sidebarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    selectedListingRef.current = selectedListing;
  }, [selectedListing]);

  const scrollToListing = (listingId: string) => {
    const el = document.getElementById(`listing-${listingId}`);
    const container = sidebarRef.current;
    if (el && container) {
      let offsetTop = 0;
      let current: HTMLElement | null = el;
      while (current && current !== container) {
        offsetTop += current.offsetTop;
        current = current.offsetParent as HTMLElement;
      }
      const elHeight = el.offsetHeight;
      const containerHeight = container.clientHeight;
      container.scrollTo({
        top: offsetTop - containerHeight / 2 + elHeight / 2,
        behavior: "smooth",
      });
    }
  };

  const updateMarkers = React.useCallback(() => {
    if (!map.current || !sdkRef.current) return;

    // Remove existing markers and popups
    (Object.values(markers.current) as any[]).forEach((marker) =>
      marker.remove(),
    );
    (Object.values(mapPopups.current) as any[]).forEach((popup) =>
      popup.remove(),
    );
    markers.current = {};
    mapPopups.current = {};

    filteredListings.forEach((listing) => {
      if (listing.lat && listing.lng) {
        const el = document.createElement("div");
        el.className = "custom-marker";
        el.setAttribute("tabindex", "0");
        el.setAttribute("role", "button");
        el.setAttribute(
          "aria-label",
          `${listing.title} - ₱${listing.price.toLocaleString()}/month`,
        );
        el.innerHTML = `
          <div class="marker-pin" style="cursor: pointer; filter: drop-shadow(0 4px 8px rgba(0,0,0,0.3)); display: flex; align-items: center; justify-content: center;">
            <svg width="26" height="34" viewBox="0 0 26 34" fill="none">
              <path d="M13 0C5.8 0 0 5.8 0 13c0 2.5 1 4.8 2.6 6.5L13 34l10.4-14.5C24 17.8 25 15.5 25 13 25 5.8 20.2 0 13 0z" fill="#EA4335"/>
              <circle cx="13" cy="11.5" r="4.25" fill="#fff"/>
            </svg>
          </div>
        `;

        const marker = new sdkRef.current.Marker({
          element: el,
          anchor: "bottom",
        })
          .setLngLat([listing.lng, listing.lat])
          .addTo(map.current!);

        const popup = new sdkRef.current.Popup({
          closeButton: false,
          closeOnClick: false,
          anchor: "bottom",
          offset: 36,
          className: "listing-thumbnail-popup",
        }).setHTML(`
          <div style="background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.25); width: 160px;">
            <img src="${listing.image}" alt="${listing.title}" style="width: 100%; height: 100px; object-fit: cover;" />
            <div style="padding: 6px 8px;">
              <div style="font-size: 11px; font-weight: 600; color: #222; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${listing.title}</div>
              <div style="font-size: 11px; color: #666;">₱${listing.price.toLocaleString()} /month</div>
            </div>
          </div>
        `);

        mapPopups.current[listing.id] = popup;

        popup.getElement()?.addEventListener("click", (e: PointerEvent) => {
          e.stopPropagation();
          if (selectedListingRef.current === listing.id) {
            setSelectedListing(null);
            popup.remove();
            map.current?.flyTo({
              center: [124.25, 8.235],
              zoom: 12.8,
              duration: 1500,
            });
          } else {
            setSelectedListing(listing.id);
            scrollToListing(listing.id);
            if (listing.lat && listing.lng && map.current) {
              map.current.flyTo({
                center: [listing.lng, listing.lat],
                zoom: 16,
                duration: 1500,
              });
            }
          }
        });

        el.addEventListener("click", () => {
          if (selectedListingRef.current === listing.id) {
            setSelectedListing(null);
            map.current?.flyTo({
              center: [124.25, 8.235],
              zoom: 12.8,
              duration: 1500,
            });
            return;
          }
          setSelectedListing(listing.id);
          scrollToListing(listing.id);
          map.current?.flyTo({
            center: [listing.lng, listing.lat],
            zoom: 16,
            duration: 1500,
          });
        });

        markers.current[listing.id] = marker;
      }
    });
  }, [filteredListings]);

  const updateMarkersRef = useRef(updateMarkers);
  useEffect(() => {
    updateMarkersRef.current = updateMarkers;
  }, [updateMarkers]);

  useEffect(() => {
    if (map.current) return;
    if (!apiKey) return;

    // Create a new map directly with the imported SDK
    sdkRef.current = maptilersdk;
    maptilersdk.config.apiKey = apiKey;

    map.current = new maptilersdk.Map({
      container: mapContainer.current!,
      style: maptilersdk.MapStyle.STREETS,
      center: [124.25, 8.235],
      zoom: 12.8,
      pitch: 50,
      bearing: -5,
      maxPitch: 60,
      navigationControl: false,
      geolocateControl: false,
      fadeDuration: 0,
    });

    map.current.on("styleimagemissing", (e: { id?: string }) => {
      try {
        if (e && e.id && map.current) {
          const data = new Uint8Array([0, 0, 0, 0]);
          map.current.addImage(e.id, { width: 1, height: 1, data });
        }
      } catch {
        // ignore
      }
    });

    map.current.on("load", () => {
      updateMarkersRef.current();
    });

    map.current.on("click", (e: any) => {
      if (!e.originalEvent?.target?.closest?.(".custom-marker")) {
        setSelectedListing(null);
      }
    });

    const container = mapContainer.current;
    const handleWheel = () => {
      if (selectedListingRef.current) {
        Object.values(mapPopups.current).forEach((p: any) => p.remove());
        setSelectedListing(null);
      }
    };
    container?.addEventListener("wheel", handleWheel, { passive: true });
  }, [apiKey]);

  useEffect(() => {
    if (selectedListing) {
      requestAnimationFrame(() => scrollToListing(selectedListing));
    }
  }, [selectedListing]);

  useEffect(() => {
    // If map exists, we need to tell it to resize when sidebar collapses/expands
    if (map.current) {
      setTimeout(() => {
        map.current?.resize();
      }, 305); // slightly more than the transition duration
    }
  }, [isSidebarCollapsed]);

  useEffect(() => {
    updateMarkers();
  }, [updateMarkers]);

  useEffect(() => {
    Object.entries(mapPopups.current).forEach(([id, popup]) => {
      if (id === selectedListing && map.current) {
        const listing = filteredListings.find((l) => l.id === id);
        if (listing?.lat && listing?.lng) {
          popup.setLngLat([listing.lng, listing.lat]).addTo(map.current);
        }
      } else {
        popup.remove();
      }
    });
  }, [selectedListing, filteredListings]);

  useEffect(() => {
    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, []);

  const handleListingClick = (listing: Listing) => {
    setSelectedListing(listing.id);
    scrollToListing(listing.id);
    if (listing.lat && listing.lng && map.current) {
      map.current.flyTo({
        center: [listing.lng, listing.lat],
        zoom: 16,
        duration: 1500,
      });
    }
  };

  return (
    <div className="flex flex-col h-dvh bg-white relative">
      <button
        onClick={() => navigate(-1)}
        className="md:hidden absolute top-14 left-3 z-30 w-10 h-10 flex items-center justify-center bg-white shadow-md pointer-events-auto rounded-full border border-neutral-100"
        aria-label="Go back"
      >
        <ArrowLeft size={20} className="text-neutral-900" />
      </button>

      {/* Search Header */}
      <div className="flex items-center justify-center md:justify-between px-3 md:px-8 py-2.5 apple-glass border-b border-black/[0.08] sticky top-0 z-40 gap-2 sm:gap-3">
        {/* Back Button */}
        <div className="hidden md:flex flex-1 justify-start">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 -ml-2 text-neutral-900 transition-colors"
            aria-label="Go back"
          >
            <ArrowLeft size={24} />
            <span className="font-semibold text-sm">Back</span>
          </button>
        </div>

        <div className="flex-[3] flex justify-center min-w-0 w-full">
          <div
            ref={dropdownRef}
            className="bg-white border border-black/[0.08] p-1.5 sm:p-2 rounded-full flex items-center min-h-[54px] md:min-h-[60px] text-neutral-800 shadow-card w-full sm:max-w-[480px] md:max-w-[650px] lg:max-w-[750px] relative z-40 pointer-events-auto cursor-default self-center"
          >
            {isSearchActive ? (
              <>
                <div className="flex-1 flex items-center pl-4 md:pl-5 pr-0 py-0 w-full min-w-0">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search rooms, locations, amenities…"
                    className="w-full bg-transparent border-none outline-none text-base font-medium text-neutral-800 placeholder:text-neutral-400 focus:ring-0 p-0"
                    autoFocus
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="p-2.5 bg-black/[0.04] rounded-full flex-shrink-0 mr-1 flex items-center justify-center"
                      aria-label="Clear search"
                    >
                      <X className="w-3.5 h-3.5 text-neutral-500" />
                    </button>
                  )}
                </div>
                <button
                  onClick={() => {
                    setIsSearchActive(false);
                  }}
                  className="bg-[#17294F] min-h-11 min-w-11 p-2.5 rounded-full shadow-card active:scale-95 ml-1 sm:ml-2 md:ml-2 group flex-shrink-0 flex items-center justify-center cursor-pointer relative z-[70]"
                  aria-label="Search"
                >
                  <Search className="w-4 h-4 sm:w-[18px] sm:h-[18px] md:w-[18px] md:h-[18px] text-white" />
                </button>
                <SearchDropdown
                  searchQuery={searchQuery}
                  setSearchQuery={setSearchQuery}
                  onClose={() => setIsSearchActive(false)}
                  trendingTags={[
                    "Near MSU-IIT",
                    "Solo Room",
                    "All Female",
                    "Affordable",
                    "With Aircon",
                    "WiFi Included",
                  ]}
                  scrollAnchorId="search-results-anchor"
                  trendingTitle="Trending Searches"
                />
              </>
            ) : (
              <>
                {/* Location Section */}
                <div className="flex-1 min-w-0">
                  <div
                    ref={locationTriggerRef}
                    aria-expanded={activeDropdown === "location"}
                    role="button"
                    onClick={() => toggleDropdown("location")}
                    className={`w-full min-w-0 flex items-center justify-between px-2.5 sm:px-3 md:pl-4 md:pr-3 py-1.5 md:py-2 min-h-11 cursor-pointer group text-black focus-visible:outline-none ${
                      activeDropdown === "location"
                        ? "bg-black/[0.04] rounded-full text-[#17294F] shadow-card relative z-[60]"
                        : "rounded-full hover:bg-black/[0.03]"
                    }`}
                  >
                    <div className="flex items-center gap-2 md:gap-2.5 min-w-0">
                      <MapPin
                        strokeWidth={2.3}
                        className="w-4 h-4 md:w-5 md:h-5 text-[#FF3B30] flex-shrink-0"
                      />
                      <div className="flex flex-col items-start min-w-0 text-left">
                        <span className="text-[9px] md:text-[10px] leading-tight font-semibold uppercase tracking-[0.09em] text-neutral-400">
                          Location
                        </span>
                        <span className="text-[13px] md:text-[15px] leading-tight font-semibold truncate text-neutral-900">
                          {selectedLocation || "Anywhere"}
                        </span>
                      </div>
                    </div>
                    <ChevronDown
                      className={`w-3.5 h-3.5 md:w-4 md:h-4 opacity-50 transition-transform duration-200 flex-shrink-0 ml-0.5 md:ml-1 ${activeDropdown === "location" ? "rotate-180 opacity-100" : ""}`}
                    />
                  </div>

                  {activeDropdown === "location" && dropdownPosition && (
                    <div
                      className="fixed bg-white rounded-[20px] shadow-modal ring-1 ring-black/[0.06] p-2 z-50 text-left"
                      style={{
                        top: dropdownPosition.top,
                        left: dropdownPosition.left,
                        width: dropdownPosition.width,
                      }}
                    >
                      <div className="space-y-4">
                        <div className="max-h-[276px] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] [mask-image:linear-gradient(to_bottom,black_calc(100%-20px),transparent)]">
                          <div className="grid gap-0.5">
                            {BARANGAY_LOCATIONS.map((loc) => (
                              <button
                                key={loc}
                                onClick={() => {
                                  setSelectedLocation(loc);
                                  setActiveDropdown(null);
                                  setDropdownPosition(null);
                                }}
                                className={`flex items-center gap-2.5 min-h-11 px-3 py-2 rounded-xl text-left w-full transition-colors ${selectedLocation === loc ? "bg-[#0071E3]/[0.08]" : "hover:bg-black/[0.04]"}`}
                              >
                                <MapPin
                                  size={14}
                                  className="text-[#FF3B30] flex-shrink-0"
                                />
                                <span
                                  className={`text-[15px] text-neutral-900 truncate ${selectedLocation === loc ? "font-semibold" : "font-medium"}`}
                                >
                                  {loc}
                                </span>
                                {selectedLocation === loc && (
                                  <Check
                                    size={17}
                                    className="ml-auto flex-shrink-0 text-[#0071E3]"
                                  />
                                )}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div
                  className="w-[1px] h-8 bg-black/10 flex-shrink-0"
                  aria-hidden="true"
                />

                {/* Budget Section */}
                <div className="flex-1 min-w-0">
                  <div
                    ref={budgetTriggerRef}
                    aria-expanded={activeDropdown === "budget"}
                    role="button"
                    onClick={() => toggleDropdown("budget")}
                    className={`w-full min-w-0 flex items-center justify-between px-2.5 sm:px-3 md:pl-4 md:pr-3 py-1.5 md:py-2 min-h-11 cursor-pointer group text-black focus-visible:outline-none ${
                      activeDropdown === "budget"
                        ? "bg-black/[0.04] rounded-full text-[#17294F] shadow-card relative z-[60]"
                        : "rounded-full hover:bg-black/[0.03]"
                    }`}
                  >
                    <div className="flex items-center gap-2 md:gap-2.5 min-w-0">
                      <Wallet
                        strokeWidth={2.3}
                        className="w-4 h-4 md:w-5 md:h-5 text-[#1E9E4A] flex-shrink-0"
                      />
                      <div className="flex flex-col items-start min-w-0 text-left">
                        <span className="text-[9px] md:text-[10px] leading-tight font-semibold uppercase tracking-[0.09em] text-neutral-400">
                          Budget
                        </span>
                        <span className="text-[13px] md:text-[15px] leading-tight font-semibold tabular-nums truncate text-neutral-900">
                          {selectedBudget || "Any budget"}
                        </span>
                      </div>
                    </div>
                    <ChevronDown
                      className={`w-3.5 h-3.5 md:w-4 md:h-4 opacity-50 transition-transform duration-200 flex-shrink-0 ml-0.5 md:ml-1 ${activeDropdown === "budget" ? "rotate-180 opacity-100" : ""}`}
                    />
                  </div>

                  {activeDropdown === "budget" && dropdownPosition && (
                    <div
                      className="fixed bg-white rounded-[20px] shadow-modal ring-1 ring-black/[0.06] p-2 z-50 text-left"
                      style={{
                        top: dropdownPosition.top,
                        left: dropdownPosition.left,
                        width: dropdownPosition.width,
                      }}
                    >
                      <div className="max-h-[276px] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] [mask-image:linear-gradient(to_bottom,black_calc(100%-20px),transparent)]">
                        <div className="grid grid-cols-1 gap-0.5">
                          {budgetRanges.map((range) => (
                            <button
                              key={range.label}
                              onClick={() => {
                                setSelectedBudget(range.label);
                                setActiveDropdown(null);
                                setDropdownPosition(null);
                              }}
                              className={`flex items-center gap-2 min-h-11 px-3 py-2 rounded-xl text-left w-full transition-colors ${selectedBudget === range.label ? "bg-[#0071E3]/[0.08]" : "hover:bg-black/[0.04]"}`}
                            >
                              <span
                                className={`text-[15px] tabular-nums text-neutral-900 ${selectedBudget === range.label ? "font-semibold" : "font-medium"}`}
                              >
                                {range.label}
                                <span className="ml-1.5 text-xs font-normal text-neutral-400">
                                  /month
                                </span>
                              </span>
                              {selectedBudget === range.label && (
                                <Check
                                  size={17}
                                  className="ml-auto flex-shrink-0 text-[#0071E3]"
                                />
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (hasSelections) {
                      const terms = [];
                      if (selectedLocation) terms.push(selectedLocation);
                      if (selectedBudget) terms.push(selectedBudget);
                      setSearchQuery(terms.join(" "));
                      setActiveDropdown(null);
                      setDropdownPosition(null);
                    } else {
                      setSearchQuery("");
                      setIsSearchActive(true);
                      setActiveDropdown(null);
                      setDropdownPosition(null);
                    }
                  }}
                  className="bg-[#17294F] min-h-11 min-w-11 p-2.5 rounded-full shadow-card active:scale-95 ml-1 sm:ml-2 md:ml-2 group flex-shrink-0 flex items-center justify-center cursor-pointer relative z-[70]"
                  aria-label="Search"
                >
                  <Search className="w-4 h-4 sm:w-[18px] sm:h-[18px] md:w-[18px] md:h-[18px] text-white" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Right spacer to balance back button and center search bar */}
        <div className="hidden md:block flex-1" />
      </div>

      <main id="main-content" className="flex flex-1 overflow-hidden relative">
        {/* Left Sidebar - Scrollable Listings */}
        <div
          className={`hidden md:block h-full overflow-hidden border-r border-neutral-100 bg-white z-20 flex-shrink-0 ${isSidebarCollapsed ? "w-0" : "md:portrait:w-[330px] md:landscape:w-[420px] lg:w-[480px]"}`}
        >
          <div
            ref={sidebarRef}
            className="w-full md:portrait:w-[330px] md:landscape:w-[420px] lg:w-[480px] h-full overflow-y-auto p-4 flex flex-col gap-6"
          >
            <div
              role="status"
              aria-busy={loading || undefined}
              aria-label={loading ? "Loading listings" : undefined}
              className="flex flex-col gap-3"
            >
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <div key={`skeleton-map-${i}`} className="rounded-xl">
                    <ListingCardSkeleton compact={true} />
                  </div>
                ))
              ) : filteredListings.length > 0 ? (
                filteredListings.map((listing) => (
                  <div
                    key={listing.id}
                    id={`listing-${listing.id}`}
                    className={`rounded-xl cursor-pointer ${selectedListing === listing.id ? "ring-2 ring-[#17294F] ring-offset-2" : ""}`}
                    onClick={() => handleListingClick(listing)}
                  >
                    <ListingCard
                      listing={listing}
                      onClick={() => navigate(`/listing/${listing.id}`)}
                      compact={true}
                    />
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                  <div className="bg-neutral-50 p-6 rounded-full mb-4">
                    <Search size={32} className="text-neutral-400" />
                  </div>
                  <h3 className="text-lg font-bold text-black mb-2">
                    No listings here
                  </h3>
                  <p className="text-neutral-500 text-sm mb-6">
                    Try adjusting your filters or area.
                  </p>
                  <button
                    onClick={() => {
                      setSearchQuery("");
                    }}
                    className="px-6 py-3 bg-black text-white rounded-full font-bold bg-neutral-800 text-sm"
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
          onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          className={`hidden md:flex items-center justify-center absolute top-1/2 z-30 bg-white border border-neutral-200 w-6 h-14 rounded-r-xl shadow-md bg-neutral-50 -translate-y-1/2 transform ${isSidebarCollapsed ? "left-0" : "md:portrait:left-[330px] md:landscape:left-[420px] lg:left-[480px]"}`}
        >
          {isSidebarCollapsed ? (
            <ChevronRight size={16} className="text-neutral-500" />
          ) : (
            <ChevronLeft size={16} className="text-neutral-500" />
          )}
        </button>

        {/* Right Map */}
        <div className="flex-1 h-full relative">
          {!apiKey && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-neutral-50">
              <div className="relative z-20 flex flex-col items-center gap-4 px-6 text-center">
                <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center">
                  <MapPin size={32} className="text-amber-600" />
                </div>
                <h3 className="text-lg font-bold text-neutral-800">
                  Map unavailable
                </h3>
                <p className="text-sm text-neutral-500 max-w-xs">
                  Add your MapTiler API key to{" "}
                  <code className="bg-neutral-200 px-1.5 py-0.5 rounded text-xs font-mono">
                    .env
                  </code>{" "}
                  to enable the live map.
                </p>
                <a
                  href="https://cloud.maptiler.com/account/keys/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 px-5 py-2.5 bg-[#17294F] text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-[#2252D6]"
                >
                  Get a free key
                </a>
              </div>
            </div>
          )}
          <div ref={mapContainer} className="w-full h-full" />

          <div className="hidden md:flex absolute bottom-10 right-10 flex-col gap-2 z-10">
            <div className="bg-white rounded-2xl shadow-xl border border-neutral-100 overflow-hidden divide-y divide-neutral-100 flex flex-col">
              <button
                aria-label="Zoom in"
                className="p-3 bg-neutral-50 font-bold text-neutral-600"
                onClick={() => map.current?.zoomIn()}
              >
                +
              </button>
              <button
                aria-label="Zoom out"
                className="p-3 bg-neutral-50 font-bold text-neutral-600"
                onClick={() => map.current?.zoomOut()}
              >
                âˆ’
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Horizontal Scrollable Listings Overlay */}
        <div className="md:hidden absolute bottom-6 left-0 right-0 z-40 px-4 pb-0">
          <div
            role="status"
            aria-busy={loading || undefined}
            aria-label={loading ? "Loading listings" : undefined}
            className="flex gap-4 overflow-x-auto snap-x snap-mandatory [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
          >
            {loading ? (
              <div className="snap-center shrink-0 w-full flex justify-center">
                <div className="w-full [@media(max-height:600px)_and_(orientation:landscape)]:max-w-[340px] rounded-[1.5rem] bg-white shadow-2xl">
                  <ListingCardSkeleton compact={true} />
                </div>
              </div>
            ) : (
              filteredListings.map((listing) => (
                <div
                  key={listing.id}
                  id={`mobile-listing-${listing.id}`}
                  className="snap-center shrink-0 w-full flex justify-center"
                  onClick={() => {
                    setSelectedListing(listing.id);
                    if (listing.lat && listing.lng && map.current) {
                      map.current.flyTo({
                        center: [listing.lng, listing.lat],
                        zoom: 16,
                      });
                    }
                  }}
                >
                  <div
                    className={`w-full [@media(max-height:600px)_and_(orientation:landscape)]:max-w-[340px] rounded-[1.5rem] bg-white shadow-2xl ${selectedListing === listing.id ? "ring-2 ring-[#17294F] scale-[1.02]" : "scale-100"}`}
                  >
                    <ListingCard
                      listing={listing}
                      onClick={() => navigate(`/listing/${listing.id}`)}
                      compact={true}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
