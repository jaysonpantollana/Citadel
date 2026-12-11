// @context: Maps page â€” map-based listing discovery
// @purpose: Sidebar listing panel + MapTiler map view with interactive filtering and card selection
// @behavior: Left panel shows filterable listing cards; map shows markers for visible listings; card hover syncs with map
// @dependencies: useListings, useListingsFilter, ListingCard, MapTilerView, Filters, BottomNav, Footer, lucide-react

import React, { useState, useRef, useEffect, useMemo } from "react";
import { useListings } from "../hooks/useListings";
import { useListingsFilter } from "../hooks/useListingsFilter";
import ListingCard from "../components/ListingCard";
import {
  MapsMapSkeleton,
  MapsMobileSkeleton,
  MapsSidebarSkeleton,
} from "../components/skeleton/MapsSkeleton";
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
  Plus,
  Minus,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Listing } from "../types";
import SearchDropdown from "../components/SearchDropdown";
import PesoText from "../components/PesoText";
import { FilterState } from "../types";
import { Map, Marker, Popup, MapStyle, config } from "@maptiler/sdk";
import "@maptiler/sdk/dist/maptiler-sdk.css";
import { BARANGAY_LOCATIONS, coordsForListing } from "../lib/constants";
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

  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const markers = useRef<{ [key: string]: any }>({});
  const mapPopups = useRef<{ [key: string]: any }>({});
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
        const panelWidth = triggerRect.width;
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
  // Every listing gets a pin: real coords when stored, else a deterministic
  // Iligan-area fallback (see coordsForListing) instead of being filtered out.
  const filteredListings = useMemo(
    () =>
      filteredRaw.map((l) => {
        const [lng, lat] = coordsForListing(l);
        return { ...l, lat, lng };
      }),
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

  // Pin/card click: zoom in to level 15 (never zoom back out) toward the listing.
  const flyToListing = (listing: Listing) => {
    if (map.current && listing.lat != null && listing.lng != null) {
      const currentZoom = map.current.getZoom() ?? 12.8;
      map.current.flyTo({
        center: [listing.lng, listing.lat],
        zoom: currentZoom < 15 ? 15 : currentZoom,
        duration: 1200,
      });
    }
  };

  const updateMarkers = React.useCallback(() => {
    if (!map.current) return;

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
          <div class="marker-pin" style="cursor: pointer; display: flex; align-items: center; justify-content: center;">
            <svg width="30" height="39" viewBox="0 0 26 34" fill="none" aria-hidden="true">
              <path d="M13 0C5.8 0 0 5.8 0 13c0 2.5 1 4.8 2.6 6.5L13 34l10.4-14.5C24 17.8 25 15.5 25 13 25 5.8 20.2 0 13 0z" fill="#ff3b30" stroke="rgba(255,255,255,0.9)" stroke-width="1.2"/>
              <circle cx="13" cy="11.5" r="4.25" fill="#fff"/>
            </svg>
          </div>
        `;

        const marker = new Marker({
          element: el,
          anchor: "bottom",
        })
          .setLngLat([listing.lng, listing.lat])
          .addTo(map.current!);

        const esc = (s: string) =>
          s.replace(
            /[&<>"']/g,
            (c) =>
              ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;",
              })[c]!,
          );
        const popupImage = listing.image
          ? `<img src="${esc(listing.image)}" alt="${esc(listing.title)}" onerror="this.style.display='none'" style="width: 100%; height: 104px; object-fit: cover; background: #f5f5f7; display: block;" />`
          : `<div style="width: 100%; height: 104px; background: #f5f5f7; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 500; color: #86868b;">No photo</div>`;
        const popup = new Popup({
          closeButton: false,
          closeOnClick: false,
          anchor: "bottom",
          offset: 40,
          className: "listing-thumbnail-popup",
        }).setHTML(`
          <div role="button" tabindex="0" aria-label="View details for ${esc(listing.title)}" style="background: white; border-radius: 18px; overflow: hidden; box-shadow: 0 0 2px rgba(0,0,0,0.08), 0 0 32px rgba(0,0,0,0.18); width: 220px; cursor: pointer; font-family: inherit;">
            ${popupImage}
            <div style="padding: 12px 14px 14px;">
              <div style="font-size: 15px; line-height: 1.25; font-weight: 600; letter-spacing: -0.01em; color: #1d1d1f; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${esc(listing.title)}</div>
              <div style="font-size: 12px; line-height: 1.35; color: #6e6e73; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${esc(listing.location)}</div>
              <div style="display: flex; align-items: baseline; justify-content: space-between; margin-top: 10px;">
                <span style="font-size: 15px; font-weight: 700; letter-spacing: -0.01em; color: #17294F;">₱${listing.price.toLocaleString()}<span style="font-weight: 400; color: #86868b; font-size: 12px;"> /month</span></span>
                ${listing.rating > 0 ? `<span style="font-size: 12px; font-weight: 600; color: #1d1d1f;">★ ${listing.rating.toFixed(1)}</span>` : ""}
              </div>
              <div style="font-size: 12px; font-weight: 600; color: #17294F; margin-top: 8px;">View details ›</div>
            </div>
          </div>
        `);

        mapPopups.current[listing.id] = popup;

        // Clicking the preview (or an already-selected pin) opens the listing.
        const openListing = () => navigate(`/listing/${listing.id}`);
        const handlePopupActivate = (e: Event) => {
          e.stopPropagation();
          openListing();
        };
        popup.getElement()?.addEventListener("click", handlePopupActivate);
        popup.getElement()?.addEventListener("keydown", (e: KeyboardEvent) => {
          if (e.key === "Enter" || e.key === " ") handlePopupActivate(e);
        });

        el.addEventListener("click", () => {
          if (selectedListingRef.current === listing.id) {
            openListing();
            return;
          }
          setSelectedListing(listing.id);
          scrollToListing(listing.id);
          flyToListing(listing);
        });
        el.addEventListener("keydown", (e: KeyboardEvent) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            el.click();
          }
        });

        markers.current[listing.id] = marker;
      }
    });
  }, [filteredListings, navigate]);

  const updateMarkersRef = useRef(updateMarkers);
  useEffect(() => {
    updateMarkersRef.current = updateMarkers;
  }, [updateMarkers]);

  useEffect(() => {
    if (map.current) return;
    if (!apiKey) return;

    // Create a new map directly with the imported SDK
    config.apiKey = apiKey;

    map.current = new Map({
      container: mapContainer.current!,
      style: MapStyle.STREETS,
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
    flyToListing(listing);
  };

  return (
    <div className="flex flex-col h-dvh bg-white relative">
      <button
        onClick={() => navigate(-1)}
        className="md:hidden absolute top-14 left-3 z-30 w-11 h-11 flex items-center justify-center apple-glass shadow-card pointer-events-auto rounded-full ring-1 ring-black/8 transition-transform active:scale-95"
        aria-label="Go back"
      >
        <ArrowLeft size={20} className="text-label" />
      </button>

      {/* Search Header — neutral glass only (no blue hero wash, matching Home) */}
      <div className="flex items-center justify-center md:justify-between px-3 sm:px-4 md:px-6 lg:px-8 py-3 md:py-3.5 apple-glass border-b border-black/8 sticky top-0 z-40 gap-2 sm:gap-3">
        {/* Back Button */}
        <div className="hidden md:flex flex-1 justify-start">
          <button
            onClick={() => navigate(-1)}
            className="flex min-h-11 items-center gap-1.5 -ml-2 px-2 rounded-full text-label transition hover:bg-black/4 active:scale-[0.97]"
            aria-label="Go back"
          >
            <ArrowLeft size={22} />
            <span className="font-semibold text-[15px] leading-tight tracking-[-0.01em]">
              Back
            </span>
          </button>
        </div>

        <div className="flex-3 flex justify-center min-w-0 w-full">
          <div
            ref={dropdownRef}
            className="bg-white border border-black/8 p-1.5 sm:p-2 rounded-full flex items-center min-h-13.5 md:min-h-15 text-neutral-800 shadow-card w-full sm:max-w-120 md:max-w-162.5 lg:max-w-187.5 relative z-40 pointer-events-auto cursor-default self-center"
          >
            {isSearchActive ? (
              <>
                <div className="flex-1 flex items-center pl-4 md:pl-5 pr-0 py-0 w-full min-w-0">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search rooms, locations, amenities…"
                    className="w-full bg-transparent border-none outline-none text-base leading-snug tracking-[-0.01em] font-medium text-label placeholder:text-label-2/70 focus:ring-0 p-0"
                    autoFocus
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="p-2.5 bg-black/4 rounded-full shrink-0 mr-1 flex items-center justify-center"
                      aria-label="Clear search"
                    >
                      <X className="w-3.5 h-3.5 text-neutral-500" />
                    </button>
                  )}
                </div>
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
                    className={`w-full min-w-0 flex items-center justify-between px-3 sm:px-3.5 md:pl-4.5 md:pr-3.5 py-2 md:py-2.5 min-h-12 cursor-pointer group text-black focus-visible:outline-none transition-[background-color,transform] active:scale-[0.99] ${
                      activeDropdown === "location"
                        ? "bg-black/4 rounded-full text-[#17294F] shadow-card relative z-60"
                        : "rounded-full hover:bg-black/3"
                    }`}
                  >
                    <div className="flex items-center gap-2 md:gap-2.5 min-w-0">
                      <MapPin
                        strokeWidth={2.3}
                        className="w-4 h-4 md:w-5 md:h-5 text-[#FF3B30] shrink-0"
                      />
                      <div className="flex flex-col items-start min-w-0 text-left">
                        <span className="text-[11px] leading-tight font-semibold uppercase tracking-[0.08em] text-label-2">
                          Location
                        </span>
                        <span className="text-[15px] md:text-base leading-snug font-semibold tracking-[-0.01em] truncate text-label">
                          {selectedLocation || "Anywhere"}
                        </span>
                      </div>
                    </div>
                    <ChevronDown
                      className={`w-3.5 h-3.5 md:w-4 md:h-4 opacity-50 transition-transform duration-200 shrink-0 ml-0.5 md:ml-1 ${activeDropdown === "location" ? "rotate-180 opacity-100" : ""}`}
                    />
                  </div>

                  {activeDropdown === "location" && dropdownPosition && (
                    <div
                      className="fixed bg-white rounded-card shadow-modal ring-1 ring-black/6 p-2 z-50 text-left"
                      style={{
                        top: dropdownPosition.top,
                        left: dropdownPosition.left,
                        width: dropdownPosition.width,
                      }}
                    >
                      <div className="space-y-4">
                        <div className="max-h-69 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] scrollbar-none mask-[linear-gradient(to_bottom,black_calc(100%-20px),transparent)]">
                          <div className="grid gap-0.5">
                            {BARANGAY_LOCATIONS.map((loc) => (
                              <button
                                key={loc}
                                onClick={() => {
                                  setSelectedLocation(loc);
                                  setSearchQuery(
                                    [loc, selectedBudget]
                                      .filter(Boolean)
                                      .join(" "),
                                  );
                                  setActiveDropdown(null);
                                  setDropdownPosition(null);
                                }}
                                className={`flex items-center gap-2.5 min-h-11 px-3 py-2 rounded-xl text-left w-full transition-colors active:bg-black/8 ${selectedLocation === loc ? "bg-[#17294F]/8" : "hover:bg-black/4"}`}
                              >
                                <MapPin
                                  size={14}
                                  className="text-[#FF3B30] shrink-0"
                                />
                                <span
                                  className={`text-[15px] text-neutral-900 truncate ${selectedLocation === loc ? "font-semibold" : "font-medium"}`}
                                >
                                  {loc}
                                </span>
                                {selectedLocation === loc && (
                                  <Check
                                    size={17}
                                    className="ml-auto shrink-0 text-[#17294F]"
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
                  className="w-px h-8 bg-black/10 shrink-0"
                  aria-hidden="true"
                />

                {/* Budget Section */}
                <div className="flex-1 min-w-0">
                  <div
                    ref={budgetTriggerRef}
                    aria-expanded={activeDropdown === "budget"}
                    role="button"
                    onClick={() => toggleDropdown("budget")}
                    className={`w-full min-w-0 flex items-center justify-between px-3 sm:px-3.5 md:pl-4.5 md:pr-3.5 py-2 md:py-2.5 min-h-12 cursor-pointer group text-black focus-visible:outline-none transition-[background-color,transform] active:scale-[0.99] ${
                      activeDropdown === "budget"
                        ? "bg-black/4 rounded-full text-[#17294F] shadow-card relative z-60"
                        : "rounded-full hover:bg-black/3"
                    }`}
                  >
                    <div className="flex items-center gap-2 md:gap-2.5 min-w-0">
                      <Wallet
                        strokeWidth={2.3}
                        className="w-4 h-4 md:w-5 md:h-5 text-[#1E9E4A] shrink-0"
                      />
                      <div className="flex flex-col items-start min-w-0 text-left">
                        <span className="text-[11px] leading-tight font-semibold uppercase tracking-[0.08em] text-label-2">
                          Budget
                        </span>
                        <span className="text-[15px] md:text-base leading-snug font-semibold tracking-[-0.01em] tabular-nums truncate text-label">
                          {selectedBudget ? (
                            <PesoText text={selectedBudget} />
                          ) : (
                            "Any budget"
                          )}
                        </span>
                      </div>
                    </div>
                    <ChevronDown
                      className={`w-3.5 h-3.5 md:w-4 md:h-4 opacity-50 transition-transform duration-200 shrink-0 ml-0.5 md:ml-1 ${activeDropdown === "budget" ? "rotate-180 opacity-100" : ""}`}
                    />
                  </div>

                  {activeDropdown === "budget" && dropdownPosition && (
                    <div
                      className="fixed bg-white rounded-card shadow-modal ring-1 ring-black/6 p-2 z-50 text-left"
                      style={{
                        top: dropdownPosition.top,
                        left: dropdownPosition.left,
                        width: dropdownPosition.width,
                      }}
                    >
                      <div className="max-h-69 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] scrollbar-none mask-[linear-gradient(to_bottom,black_calc(100%-20px),transparent)]">
                        <div className="grid grid-cols-1 gap-0.5">
                          {budgetRanges.map((range) => (
                            <button
                              key={range.label}
                              onClick={() => {
                                setSelectedBudget(range.label);
                                setSearchQuery(
                                  [selectedLocation, range.label]
                                    .filter(Boolean)
                                    .join(" "),
                                );
                                setActiveDropdown(null);
                                setDropdownPosition(null);
                              }}
                              className={`flex items-center gap-2 min-h-11 px-3 py-2 rounded-xl text-left w-full transition-colors active:bg-black/8 ${selectedBudget === range.label ? "bg-[#17294F]/8" : "hover:bg-black/4"}`}
                            >
                              <span
                                className={`text-[15px] tabular-nums text-neutral-900 ${selectedBudget === range.label ? "font-semibold" : "font-medium"}`}
                              >
                                <PesoText text={range.label} />
                                <span className="ml-1.5 text-xs font-normal text-neutral-400">
                                  /month
                                </span>
                              </span>
                              {selectedBudget === range.label && (
                                <Check
                                  size={17}
                                  className="ml-auto shrink-0 text-[#17294F]"
                                />
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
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
          className={`hidden md:block h-full overflow-hidden border-r border-neutral-100 bg-white z-20 shrink-0 ${isSidebarCollapsed ? "w-0" : "md:portrait:w-82.5 md:landscape:w-105 lg:w-120"}`}
        >
          <div
            ref={sidebarRef}
            className="w-full md:portrait:w-82.5 md:landscape:w-105 lg:w-120 h-full overflow-y-auto p-4 lg:p-5 flex flex-col gap-5"
          >
            {/* Same heading hierarchy as Home section heads: tight, tracked display + secondary count */}
            <div className="px-1 pt-1">
              <h2 className="font-display text-xl leading-tight tracking-[-0.02em] font-bold text-label">
                Stays in Iligan City
              </h2>
              <p
                className="mt-1 text-sm leading-snug text-label-2 tabular-nums"
                aria-live="polite"
              >
                {loading
                  ? "Finding stays near you…"
                  : `${filteredListings.length} ${filteredListings.length === 1 ? "place" : "places"} nearby`}
              </p>
            </div>
            <div
              role="status"
              aria-busy={loading || undefined}
              aria-label={loading ? "Loading listings" : undefined}
              className="flex flex-col gap-3.5"
            >
              {loading ? (
                <MapsSidebarSkeleton />
              ) : filteredListings.length > 0 ? (
                filteredListings.map((listing) => (
                  <div
                    key={listing.id}
                    id={`listing-${listing.id}`}
                    className={`rounded-card cursor-pointer transition-shadow ${selectedListing === listing.id ? "ring-2 ring-[#17294F]/40 shadow-card" : ""}`}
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
                  <h3 className="font-display text-xl leading-tight tracking-[-0.02em] font-bold text-label mb-2">
                    No listings here
                  </h3>
                  <p className="text-label-2 text-[15px] leading-relaxed mb-6">
                    Try adjusting your filters or area.
                  </p>
                  <button
                    onClick={() => {
                      setSearchQuery("");
                    }}
                    className="h-11 px-5 bg-[#17294F] text-white rounded-full text-[15px] font-semibold transition hover:bg-[#17294F] active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-[#17294F] focus-visible:ring-offset-2"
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

        {/* Right Map */}
        <div className="flex-1 h-full relative">
          {!apiKey && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-neutral-50">
              <div className="relative z-20 flex flex-col items-center gap-4 px-6 text-center">
                <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center">
                  <MapPin size={32} className="text-amber-600" />
                </div>
                <h3 className="font-display text-xl leading-tight tracking-[-0.02em] font-bold text-label">
                  Map unavailable
                </h3>
                <p className="text-[15px] leading-relaxed text-label-2 max-w-xs">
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
                  className="mt-2 px-5 py-2.5 bg-[#17294F] text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-[#17294F]"
                >
                  Get a free key
                </a>
              </div>
            </div>
          )}
          <div ref={mapContainer} className="w-full h-full" />
          {loading && apiKey && <MapsMapSkeleton />}

          <div className="hidden md:flex absolute bottom-8 right-8 z-10">
            <div className="apple-glass flex flex-col rounded-[14px] shadow-[0_0_2px_rgb(0_0_0/0.08),0_0_24px_rgb(0_0_0/0.10)] ring-1 ring-black/6 overflow-hidden divide-y divide-black/6">
              <button
                type="button"
                aria-label="Zoom in"
                className="w-11 h-11 flex items-center justify-center text-label transition hover:bg-black/4 active:scale-95 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#17294F]"
                onClick={() => map.current?.zoomIn()}
              >
                <Plus size={18} />
              </button>
              <button
                type="button"
                aria-label="Zoom out"
                className="w-11 h-11 flex items-center justify-center text-label transition hover:bg-black/4 active:scale-95 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#17294F]"
                onClick={() => map.current?.zoomOut()}
              >
                <Minus size={18} />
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
            className="flex gap-4 overflow-x-auto snap-x snap-mandatory [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] scrollbar-none"
          >
            {loading ? (
              <MapsMobileSkeleton />
            ) : (
              filteredListings.map((listing) => (
                <div
                  key={listing.id}
                  id={`mobile-listing-${listing.id}`}
                  className="snap-center shrink-0 w-full flex justify-center"
                  onClick={() => {
                    setSelectedListing(listing.id);
                    flyToListing(listing);
                  }}
                >
                  <div
                    className={`w-full [@media(max-height:600px)_and_(orientation:landscape)]:max-w-85 rounded-card transition-transform ${selectedListing === listing.id ? "ring-2 ring-[#17294F]/40 shadow-card scale-[1.01]" : "scale-100"}`}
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
