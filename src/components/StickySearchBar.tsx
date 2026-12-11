import { useRef } from "react";
import { MapPin, Wallet, ChevronDown, Check, X } from "lucide-react";
import { Listing } from "../types";
import SearchDropdown from "./SearchDropdown";
import PesoText from "./PesoText";
import { BARANGAY_LOCATIONS, BUDGET_RANGES } from "../lib/constants";

interface StickySearchBarProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  isStickySearchActive: boolean;
  setIsStickySearchActive: (active: boolean) => void;
  hideStickyDropdown: boolean;
  setHideStickyDropdown: (hide: boolean) => void;
  stickyActiveDropdown: "location" | "budget" | "general" | null;
  setStickyActiveDropdown: (
    dropdown: "location" | "budget" | "general" | null,
  ) => void;
  selectedStickyLocation: string | null;
  setSelectedStickyLocation: (location: string | null) => void;
  selectedStickyBudget: string | null;
  setSelectedStickyBudget: (budget: string | null) => void;
  listings: Listing[];
  onListingClick: (id: string) => void;
  onSearch: (query: string) => void;
}

export function StickySearchBar({
  searchQuery,
  setSearchQuery,
  isStickySearchActive,
  setIsStickySearchActive,
  hideStickyDropdown,
  setHideStickyDropdown,
  stickyActiveDropdown,
  setStickyActiveDropdown,
  selectedStickyLocation,
  setSelectedStickyLocation,
  selectedStickyBudget,
  setSelectedStickyBudget,
  listings,
  onListingClick,
  onSearch,
}: StickySearchBarProps) {
  const stickyDropdownRef = useRef<HTMLDivElement>(null);

  return (
    <div className="apple-glass sticky top-0 z-40 border-b border-black/8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between min-h-17.5">
        <div className="flex items-center justify-between w-full py-3 px-2 sm:px-0">
          <div className="hidden md:block flex-1 min-w-0"></div>
          <div
            className="flex justify-center flex-3 lg:flex-none min-w-0 w-full px-2 sm:px-0 relative"
            ref={stickyDropdownRef}
          >
            {/* Pill search bar */}
            <div
              id="2nd-search-bar"
              className="bg-white border border-black/8 p-1.5 sm:p-2 flex items-center text-label shadow-card w-full max-w-187.5 z-40 rounded-full pointer-events-auto cursor-default relative"
            >
              {isStickySearchActive ? (
                <>
                  <div className="flex-1 flex items-center pl-4 md:pl-5 pr-0 py-0 w-full">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setHideStickyDropdown(false);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          setHideStickyDropdown(true);
                        }
                      }}
                      placeholder="Search rooms, locations, amenities…"
                      className="w-full bg-transparent border-none outline-none text-base leading-snug tracking-[-0.01em] font-medium text-label placeholder:text-label-2/70 focus:ring-0 p-0"
                      autoFocus
                    />
                    {searchQuery && (
                      <button
                        onClick={() => {
                          setSearchQuery("");
                          setHideStickyDropdown(true);
                        }}
                        className="flex h-11 w-11 -mr-1 shrink-0 items-center justify-center rounded-full transition-[background-color,transform] duration-150 ease-out hover:bg-black/6 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17294F]"
                        aria-label="Clear search"
                      >
                        <X
                          className="w-4 h-4 text-label-2"
                          aria-hidden="true"
                        />
                      </button>
                    )}
                  </div>
                  {!hideStickyDropdown && (
                    <SearchDropdown
                      searchQuery={searchQuery}
                      setSearchQuery={(val) => {
                        setSearchQuery(val);
                        setHideStickyDropdown(true);
                      }}
                      onClose={() => {
                        setHideStickyDropdown(true);
                        setIsStickySearchActive(false);
                      }}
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
                  )}
                </>
              ) : (
                <>
                  {/* Sticky Location Section */}
                  <div className="relative flex-1 min-w-0">
                    <div
                      role="button"
                      tabIndex={0}
                      aria-label={`Location: ${selectedStickyLocation || "Anywhere"}`}
                      aria-expanded={stickyActiveDropdown === "location"}
                      onClick={() => {
                        setStickyActiveDropdown(
                          stickyActiveDropdown === "location"
                            ? null
                            : "location",
                        );
                      }}
                      onKeyDown={(e) =>
                        (e.key === "Enter" || e.key === " ") &&
                        (e.preventDefault(),
                        setStickyActiveDropdown(
                          stickyActiveDropdown === "location"
                            ? null
                            : "location",
                        ))
                      }
                      className={`w-full min-w-0 flex items-center justify-between gap-2 px-3 sm:px-3.5 md:pl-4.5 md:pr-3.5 py-2 md:py-2.5 min-h-12 cursor-pointer group select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17294F] rounded-full transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.985] ${
                        stickyActiveDropdown === "location"
                          ? "bg-black/4 text-[#17294F] relative z-60 shadow-card"
                          : "hover:bg-black/3"
                      }`}
                    >
                      <div className="flex items-center gap-2 md:gap-2.5 min-w-0">
                        <MapPin
                          strokeWidth={2.3}
                          className="text-[#FF3B30] shrink-0 w-5 h-5"
                          aria-hidden="true"
                        />
                        <div className="flex flex-col items-start min-w-0 text-left">
                          <span className="text-[11px] leading-tight font-semibold uppercase tracking-[0.08em] text-label-2">
                            Location
                          </span>
                          <span className="text-[15px] md:text-base leading-snug font-semibold tracking-[-0.01em] truncate text-label">
                            {selectedStickyLocation || "Anywhere"}
                          </span>
                        </div>
                      </div>
                      <ChevronDown
                        aria-hidden="true"
                        className={`shrink-0 opacity-50 w-4 h-4 ml-0.5 md:ml-1 transition-transform duration-200 ${stickyActiveDropdown === "location" ? "rotate-180 opacity-100" : ""}`}
                      />
                    </div>

                    {/* Location dropdown — anchored under the Location section */}
                    {!isStickySearchActive &&
                      stickyActiveDropdown === "location" && (
                        <div className="absolute top-full left-0 mt-2 w-full bg-white rounded-card shadow-modal ring-1 ring-black/6 p-2 z-100 text-left cursor-default pointer-events-auto">
                          <div className="max-h-69 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] scrollbar-none mask-[linear-gradient(to_bottom,black_calc(100%-20px),transparent)]">
                            <div className="grid grid-cols-1 gap-0.5">
                              {BARANGAY_LOCATIONS.map((loc) => (
                                <button
                                  key={loc}
                                  onClick={() => {
                                    setSelectedStickyLocation(loc);
                                    setSearchQuery(
                                      [loc, selectedStickyBudget]
                                        .filter(Boolean)
                                        .join(" "),
                                    );
                                    setStickyActiveDropdown(null);
                                  }}
                                  className={`flex items-center gap-2.5 min-h-11 px-3 py-2 rounded-xl text-left w-full transition-colors ${selectedStickyLocation === loc ? "bg-[#17294F]/8" : "hover:bg-black/4"}`}
                                >
                                  <MapPin
                                    size={16}
                                    className="text-[#FF3B30] shrink-0"
                                  />
                                  <span
                                    className={`text-[15px] text-label truncate ${selectedStickyLocation === loc ? "font-semibold" : "font-medium"}`}
                                  >
                                    {loc}
                                  </span>
                                  {selectedStickyLocation === loc && (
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

                  <div
                    className="w-px h-8 bg-black/10 shrink-0 self-center"
                    aria-hidden="true"
                  />

                  {/* Sticky Budget Section */}
                  <div className="relative flex-1 min-w-0">
                    <div
                      role="button"
                      tabIndex={0}
                      aria-label={`Budget: ${selectedStickyBudget || "Any budget"}`}
                      aria-expanded={stickyActiveDropdown === "budget"}
                      onClick={() => {
                        setStickyActiveDropdown(
                          stickyActiveDropdown === "budget" ? null : "budget",
                        );
                      }}
                      onKeyDown={(e) =>
                        (e.key === "Enter" || e.key === " ") &&
                        (e.preventDefault(),
                        setStickyActiveDropdown(
                          stickyActiveDropdown === "budget" ? null : "budget",
                        ))
                      }
                      className={`w-full min-w-0 flex items-center justify-between gap-2 px-3 sm:px-3.5 md:pl-4.5 md:pr-3.5 py-2 md:py-2.5 min-h-12 cursor-pointer group select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17294F] rounded-full transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.985] ${
                        stickyActiveDropdown === "budget"
                          ? "bg-black/4 text-[#17294F] relative z-60 shadow-card"
                          : "hover:bg-black/3"
                      }`}
                    >
                      <div className="flex items-center gap-2 md:gap-2.5 min-w-0">
                        <Wallet
                          strokeWidth={2.3}
                          className="text-[#1E9E4A] shrink-0 w-5 h-5"
                          aria-hidden="true"
                        />
                        <div className="flex flex-col items-start min-w-0 text-left">
                          <span className="text-[11px] leading-tight font-semibold uppercase tracking-[0.08em] text-label-2">
                            Budget
                          </span>
                          <span className="text-[15px] md:text-base leading-snug font-semibold tracking-[-0.01em] tabular-nums truncate text-label">
                            {selectedStickyBudget ? (
                              <PesoText text={selectedStickyBudget} />
                            ) : (
                              "Any budget"
                            )}
                          </span>
                        </div>
                      </div>
                      <ChevronDown
                        aria-hidden="true"
                        className={`shrink-0 opacity-50 w-4 h-4 ml-0.5 md:ml-1 transition-transform duration-200 ${stickyActiveDropdown === "budget" ? "rotate-180 opacity-100" : ""}`}
                      />
                    </div>

                    {/* Budget dropdown — anchored under the Budget section */}
                    {!isStickySearchActive &&
                      stickyActiveDropdown === "budget" && (
                        <div className="absolute top-full right-0 mt-2 w-full bg-white rounded-card shadow-modal ring-1 ring-black/6 p-2 z-100 text-left pointer-events-auto">
                          <div className="max-h-69 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] scrollbar-none mask-[linear-gradient(to_bottom,black_calc(100%-20px),transparent)]">
                            <div className="grid grid-cols-1 gap-0.5">
                              {BUDGET_RANGES.map((range) => (
                                <button
                                  key={range.label}
                                  onClick={() => {
                                    setSelectedStickyBudget(range.label);
                                    setSearchQuery(
                                      [selectedStickyLocation, range.label]
                                        .filter(Boolean)
                                        .join(" "),
                                    );
                                    setStickyActiveDropdown(null);
                                  }}
                                  className={`flex items-center gap-2 min-h-11 px-3 py-2 rounded-xl text-left w-full transition-colors ${selectedStickyBudget === range.label ? "bg-[#17294F]/8" : "hover:bg-black/4"}`}
                                >
                                  <span
                                    className={`text-[15px] tabular-nums text-label ${selectedStickyBudget === range.label ? "font-semibold" : "font-medium"}`}
                                  >
                                    <PesoText text={range.label} />
                                    <span className="ml-1.5 text-xs font-normal text-label-2">
                                      /month
                                    </span>
                                  </span>
                                  {selectedStickyBudget === range.label && (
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

                  {/* Search Button */}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
