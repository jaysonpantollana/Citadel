import { useRef } from "react";
import { Search, MapPin, Wallet, ChevronDown, Check, X } from "lucide-react";
import { Listing } from "../types";
import SearchDropdown from "./SearchDropdown";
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
    <div className="apple-glass sticky top-0 z-40 border-b border-black/[0.08]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between min-h-[70px]">
        <div className="flex items-center justify-between w-full py-3 px-2 sm:px-0">
          <div className="hidden md:block flex-1 min-w-0"></div>
          <div
            className="flex justify-center flex-[3] lg:flex-none min-w-0 w-full px-2 sm:px-0 relative"
            ref={stickyDropdownRef}
          >
            {/* Dropdown panels — rendered OUTSIDE the pill so they expand below it */}
            {!isStickySearchActive && stickyActiveDropdown === "location" && (
              <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 w-[min(360px,calc(100vw-2rem))] bg-white rounded-[20px] shadow-modal ring-1 ring-black/[0.06] p-2 z-[100] text-left cursor-default pointer-events-auto">
                <div className="max-h-[276px] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] [mask-image:linear-gradient(to_bottom,black_calc(100%-20px),transparent)]">
                  <div className="grid grid-cols-1 gap-0.5">
                    {BARANGAY_LOCATIONS.map((loc) => (
                      <button
                        key={loc}
                        onClick={() => {
                          setSelectedStickyLocation(loc);
                          setStickyActiveDropdown(null);
                        }}
                        className={`flex items-center gap-2.5 min-h-11 px-3 py-2 rounded-xl text-left w-full transition-colors ${selectedStickyLocation === loc ? "bg-[#0071E3]/[0.08]" : "hover:bg-black/[0.04]"}`}
                      >
                        <MapPin
                          size={16}
                          className="text-[#FF3B30] flex-shrink-0"
                        />
                        <span
                          className={`text-[15px] text-neutral-900 truncate ${selectedStickyLocation === loc ? "font-semibold" : "font-medium"}`}
                        >
                          {loc}
                        </span>
                        {selectedStickyLocation === loc && (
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

            {!isStickySearchActive && stickyActiveDropdown === "budget" && (
              <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 w-[min(360px,calc(100vw-2rem))] bg-white rounded-[20px] shadow-modal ring-1 ring-black/[0.06] p-2 z-[100] text-left pointer-events-auto">
                <div className="max-h-[276px] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] [mask-image:linear-gradient(to_bottom,black_calc(100%-20px),transparent)]">
                  <div className="grid grid-cols-1 gap-0.5">
                    {BUDGET_RANGES.map((range) => (
                      <button
                        key={range.label}
                        onClick={() => {
                          setSelectedStickyBudget(range.label);
                          setStickyActiveDropdown(null);
                        }}
                        className={`flex items-center gap-2 min-h-11 px-3 py-2 rounded-xl text-left w-full transition-colors ${selectedStickyBudget === range.label ? "bg-[#0071E3]/[0.08]" : "hover:bg-black/[0.04]"}`}
                      >
                        <span
                          className={`text-[15px] tabular-nums text-neutral-900 ${selectedStickyBudget === range.label ? "font-semibold" : "font-medium"}`}
                        >
                          {range.label}
                          <span className="ml-1.5 text-xs font-normal text-neutral-400">
                            /month
                          </span>
                        </span>
                        {selectedStickyBudget === range.label && (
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

            {/* Pill search bar */}
            <div
              id="2nd-search-bar"
              className="bg-white border border-black/[0.08] p-2.5 sm:p-2.5 md:p-2 flex items-center text-neutral-800 shadow-card w-full max-w-[750px] z-40 rounded-full pointer-events-auto cursor-default relative overflow-hidden"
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
                      className="w-full bg-transparent border-none outline-none text-base font-medium text-neutral-800 placeholder:text-neutral-400 focus:ring-0 p-0"
                      autoFocus
                    />
                    {searchQuery && (
                      <button
                        onClick={() => {
                          setSearchQuery("");
                          setHideStickyDropdown(true);
                        }}
                        className="p-2.5 bg-black/[0.04] rounded-full mr-1 flex-shrink-0 flex items-center justify-center"
                        aria-label="Clear search"
                      >
                        <X className="w-3.5 h-3.5 text-neutral-500" />
                      </button>
                    )}
                    <button
                      onClick={() => {
                        onSearch(searchQuery);
                        setIsStickySearchActive(false);
                      }}
                      className="bg-[#17294F] min-h-10 min-w-10 sm:min-h-11 sm:min-w-11 p-2 rounded-full shadow-card active:scale-95 ml-1 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white flex-shrink-0 flex items-center justify-center cursor-pointer"
                      aria-label="Search"
                    >
                      <Search size={14} className="text-white sm:hidden" />
                      <Search
                        size={16}
                        className="text-white hidden sm:block"
                      />
                    </button>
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
                  <div className="flex-1 min-w-0">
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
                      className={`w-full flex items-center justify-between px-2.5 sm:px-3 md:pl-4 md:pr-3 py-1.5 md:py-2 min-h-11 cursor-pointer group select-none focus-visible:outline-none rounded-full ${
                        stickyActiveDropdown === "location"
                          ? "bg-black/[0.04] text-[#17294F] relative z-[60] shadow-card"
                          : "hover:bg-black/[0.03]"
                      }`}
                    >
                      <div className="flex items-center gap-2 md:gap-2.5 min-w-0">
                        <MapPin
                          strokeWidth={2.3}
                          className="text-[#FF3B30] flex-shrink-0 w-4 h-4 md:w-[18px] md:h-[18px]"
                        />
                        <div className="flex flex-col items-start min-w-0 text-left">
                          <span className="text-[9px] md:text-[10px] leading-tight font-semibold uppercase tracking-[0.09em] text-neutral-400">
                            Location
                          </span>
                          <span className="text-[13px] md:text-[15px] leading-tight font-semibold truncate text-neutral-800">
                            {selectedStickyLocation || "Anywhere"}
                          </span>
                        </div>
                      </div>
                      <ChevronDown
                        className={`flex-shrink-0 opacity-50 text-neutral-500 w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-200 ${stickyActiveDropdown === "location" ? "rotate-180" : ""}`}
                      />
                    </div>
                  </div>

                  <div
                    className="w-[1px] h-8 bg-black/10 flex-shrink-0 self-center"
                    aria-hidden="true"
                  />

                  {/* Sticky Budget Section */}
                  <div className="flex-1 min-w-0">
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
                      className={`w-full flex items-center justify-between px-2.5 sm:px-3 md:pl-4 md:pr-3 py-1.5 md:py-2 min-h-11 cursor-pointer group select-none focus-visible:outline-none rounded-full ${
                        stickyActiveDropdown === "budget"
                          ? "bg-black/[0.04] text-[#17294F] relative z-[60] shadow-card"
                          : "hover:bg-black/[0.03]"
                      }`}
                    >
                      <div className="flex items-center gap-2 md:gap-2.5 min-w-0">
                        <Wallet
                          strokeWidth={2.3}
                          className="text-[#1E9E4A] flex-shrink-0 w-4 h-4 md:w-[18px] md:h-[18px]"
                        />
                        <div className="flex flex-col items-start min-w-0 text-left">
                          <span className="text-[9px] md:text-[10px] leading-tight font-semibold uppercase tracking-[0.09em] text-neutral-400">
                            Budget
                          </span>
                          <span className="text-[13px] md:text-[15px] leading-tight font-semibold tabular-nums truncate text-neutral-800">
                            {selectedStickyBudget || "Any budget"}
                          </span>
                        </div>
                      </div>
                      <ChevronDown
                        className={`flex-shrink-0 opacity-50 text-neutral-500 w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-200 ${stickyActiveDropdown === "budget" ? "rotate-180" : ""}`}
                      />
                    </div>
                  </div>

                  {/* Search Button */}
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const hasSelections =
                        selectedStickyLocation || selectedStickyBudget;
                      if (hasSelections) {
                        const terms = [];
                        if (selectedStickyLocation)
                          terms.push(selectedStickyLocation);
                        if (selectedStickyBudget)
                          terms.push(selectedStickyBudget);
                        setSearchQuery(terms.join(" "));
                        setStickyActiveDropdown(null);
                        const searchAnchor = document.getElementById(
                          "search-results-anchor",
                        );
                        if (searchAnchor) {
                          searchAnchor.scrollIntoView({ behavior: "smooth" });
                        }
                      } else {
                        onSearch(searchQuery);
                        setSearchQuery("");
                        setIsStickySearchActive(true);
                        setStickyActiveDropdown(null);
                      }
                    }}
                    aria-label="Search"
                    className="bg-[#17294F] min-h-10 min-w-10 sm:min-h-11 sm:min-w-11 p-2 rounded-full shadow-card active:scale-95 ml-1 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white flex-shrink-0 flex items-center justify-center cursor-pointer"
                  >
                    <Search size={14} className="text-white sm:hidden" />
                    <Search size={16} className="text-white hidden sm:block" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
