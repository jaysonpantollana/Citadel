import type { RefObject } from "react";
import { Check, ChevronDown, MapPin, Wallet, X } from "lucide-react";
import BackButton from "../../components/ui/BackButton";
import SearchDropdown from "../../components/SearchDropdown";
import PesoText from "../../components/PesoText";
import { BARANGAY_LOCATIONS, BUDGET_RANGES } from "../../lib/constants";
import type { DropdownPosition, MapsDropdown } from "./types";

interface MapsSearchHeaderProps {
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  isSearchActive: boolean;
  onSearchActiveChange: (active: boolean) => void;
  activeDropdown: MapsDropdown | null;
  dropdownPosition: DropdownPosition | null;
  selectedLocation: string | null;
  selectedBudget: string | null;
  dropdownRef: RefObject<HTMLDivElement | null>;
  locationTriggerRef: RefObject<HTMLDivElement | null>;
  budgetTriggerRef: RefObject<HTMLDivElement | null>;
  onToggleDropdown: (dropdown: MapsDropdown) => void;
  onSelectLocation: (loc: string) => void;
  onSelectBudget: (label: string) => void;
}

/** Sticky glass search header: back button + location/budget pill (or active search). */
export function MapsSearchHeader({
  searchQuery,
  onSearchQueryChange,
  isSearchActive,
  onSearchActiveChange,
  activeDropdown,
  dropdownPosition,
  selectedLocation,
  selectedBudget,
  dropdownRef,
  locationTriggerRef,
  budgetTriggerRef,
  onToggleDropdown,
  onSelectLocation,
  onSelectBudget,
}: MapsSearchHeaderProps) {
  return (
    <div className="flex items-center justify-center md:justify-between px-3 sm:px-4 md:px-6 lg:px-8 py-3 md:py-3.5 apple-glass border-b border-black/8 sticky top-0 z-40 gap-2 sm:gap-3">
      {/* Back Button — canonical pill, same as every other page header */}
      <div className="hidden md:flex flex-1 justify-start">
        <BackButton />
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
                  onChange={(e) => onSearchQueryChange(e.target.value)}
                  placeholder="Search rooms, locations, amenities…"
                  className="w-full bg-transparent border-none outline-none text-base leading-snug tracking-[-0.01em] font-medium text-label placeholder:text-label-2/70 focus:ring-0 p-0"
                  autoFocus
                />
                {searchQuery && (
                  <button
                    onClick={() => onSearchQueryChange("")}
                    className="flex h-11 w-11 -mr-1 shrink-0 items-center justify-center rounded-full transition-[background-color,transform] duration-150 ease-out hover:bg-black/6 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17294F]"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4 text-label-2" aria-hidden="true" />
                  </button>
                )}
              </div>
              <SearchDropdown
                searchQuery={searchQuery}
                setSearchQuery={onSearchQueryChange}
                onClose={() => onSearchActiveChange(false)}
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
                  onClick={() => onToggleDropdown("location")}
                  className={`w-full min-w-0 flex items-center justify-between px-3 sm:px-3.5 md:pl-4.5 md:pr-3.5 py-2 md:py-2.5 min-h-12 cursor-pointer group text-black focus-visible:outline-none transition-[background-color,transform] active:scale-[0.99] ${
                    activeDropdown === "location"
                      ? "bg-black/4 rounded-full text-[#17294F] shadow-card relative z-60"
                      : "rounded-full hover:bg-black/3"
                  }`}
                >
                  <div className="flex items-center gap-2 md:gap-2.5 min-w-0">
                    <MapPin
                      strokeWidth={2.3}
                      className="w-5 h-5 text-[#FF3B30] shrink-0"
                      aria-hidden="true"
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
                              onClick={() => onSelectLocation(loc)}
                              className={`flex items-center gap-2.5 min-h-11 px-3 py-2 rounded-xl text-left w-full transition-colors active:bg-black/8 ${selectedLocation === loc ? "bg-[#17294F]/8" : "hover:bg-black/4"}`}
                            >
                              <MapPin
                                size={14}
                                className="text-[#FF3B30] shrink-0"
                              />
                              <span
                                className={`text-[15px] text-label truncate ${selectedLocation === loc ? "font-semibold" : "font-medium"}`}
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
                  onClick={() => onToggleDropdown("budget")}
                  className={`w-full min-w-0 flex items-center justify-between px-3 sm:px-3.5 md:pl-4.5 md:pr-3.5 py-2 md:py-2.5 min-h-12 cursor-pointer group text-black focus-visible:outline-none transition-[background-color,transform] active:scale-[0.99] ${
                    activeDropdown === "budget"
                      ? "bg-black/4 rounded-full text-[#17294F] shadow-card relative z-60"
                      : "rounded-full hover:bg-black/3"
                  }`}
                >
                  <div className="flex items-center gap-2 md:gap-2.5 min-w-0">
                    <Wallet
                      strokeWidth={2.3}
                      className="w-5 h-5 text-[#1E9E4A] shrink-0"
                      aria-hidden="true"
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
                        {BUDGET_RANGES.map((range) => (
                          <button
                            key={range.label}
                            onClick={() => onSelectBudget(range.label)}
                            className={`flex items-center gap-2 min-h-11 px-3 py-2 rounded-xl text-left w-full transition-colors active:bg-black/8 ${selectedBudget === range.label ? "bg-[#17294F]/8" : "hover:bg-black/4"}`}
                          >
                            <span
                              className={`text-[15px] tabular-nums text-label ${selectedBudget === range.label ? "font-semibold" : "font-medium"}`}
                            >
                              <PesoText text={range.label} />
                              <span className="ml-1.5 text-xs font-normal text-label-2">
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
  );
}
