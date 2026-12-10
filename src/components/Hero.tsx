import { useState, useRef, useEffect } from "react";
import {
  Search,
  MapPin,
  Megaphone,
  ChevronDown,
  Check,
  Wallet,
  X,
} from "lucide-react";

import SearchDropdown from "./SearchDropdown";
import { AnnouncementsOverlay } from "./AnnouncementsOverlay";
import { BUDGET_RANGES, BARANGAY_LOCATIONS } from "../lib/constants";
import { useClickOutside } from "../hooks/useClickOutside";

interface HeroProps {
  searchQuery?: string;
  setSearchQuery?: (query: string) => void;
  isSearchActive?: boolean;
  setIsSearchActive?: (active: boolean) => void;
  suppressDropdown?: boolean;
}

export default function Hero({
  searchQuery = "",
  setSearchQuery = () => {},
  isSearchActive = false,
  setIsSearchActive = () => {},
  suppressDropdown = false,
}: HeroProps) {
  const [activeDropdown, setActiveDropdown] = useState<
    "location" | "budget" | null
  >(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [hideDropdown, setHideDropdown] = useState(false);
  const [isAnnouncementsOpen, setIsAnnouncementsOpen] = useState(false);

  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [selectedBudget, setSelectedBudget] = useState<string | null>(null);

  const hasSelections = selectedLocation || selectedBudget;

  useEffect(() => {
    if (isSearchActive) {
      setHideDropdown(false);
    }
  }, [isSearchActive]);

  useClickOutside(dropdownRef, () => setActiveDropdown(null));

  useEffect(() => {
    if (suppressDropdown) {
      setActiveDropdown(null);
      setIsSearchActive(false);
    }
  }, [suppressDropdown, setIsSearchActive]);

  const toggleDropdown = (dropdown: "location" | "budget") => {
    setActiveDropdown(activeDropdown === dropdown ? null : dropdown);
  };

  return (
    <div
      className="relative w-full bg-cover bg-center"
      style={{ backgroundImage: "url('/bg_1.webp')" }}
    >
      {/* ponytail: no overflow-hidden on this root — it clipped the open dropdown at the hero's bottom edge */}
      <div className="absolute inset-0 bg-black/40 z-0" />

      <div className="relative flex flex-col min-h-[280px] sm:min-h-[360px] md:min-h-[420px] lg:min-h-[480px]">
        {/* Top bar — logo and announcements */}
        <div
          className="relative z-10 flex items-center justify-between py-5 sm:py-6"
          style={{ paddingInline: "clamp(1.25rem, 4vw, 3rem)" }}
        >
          <button
            aria-label="Home"
            className="flex items-center justify-center overflow-hidden flex-shrink-0 w-11 h-11 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <img
              src="/citadel Logo.png"
              alt="CITADEL Logo"
              fetchPriority="high"
              className="w-full h-full object-contain"
              referrerPolicy="no-referrer"
            />
          </button>

          <button
            aria-label="Announcements"
            onClick={() => setIsAnnouncementsOpen(true)}
            className="flex items-center justify-center w-11 h-11 shrink-0 bg-black/25 backdrop-blur-md ring-1 ring-white/20 shadow-[0_4px_16px_rgba(0,0,0,0.25)] hover:bg-black/40 active:scale-95 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-full transition"
          >
            <Megaphone className="w-5 h-5" strokeWidth={1.9} />
          </button>
        </div>
        {/* Heading + search bar */}
        {/* ponytail: z-[60] beats sticky bar z-40 and BottomNav z-50 so the open search dropdown renders in front */}{" "}
        <div className="relative z-[60] max-w-7xl mx-auto flex-1 flex flex-col w-full min-w-0 px-4 sm:px-6 lg:px-8 pb-8 sm:pb-10">
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <h1 className="flex flex-col sm:flex-row items-center justify-center gap-y-1 sm:gap-y-0 gap-x-2 sm:gap-x-4 md:gap-x-6 text-white w-full px-2">
              <span
                className="font-noto-serif opacity-80 break-words sm:italic"
                style={{
                  fontSize: "clamp(0.95rem, 4vw, 2.2rem)",
                  letterSpacing: "clamp(0.05em, 1.5vw, 0.3em)",
                }}
              >
                WELCOME TO
              </span>
              <span
                className="font-roboto font-bold"
                style={{
                  fontSize: "clamp(1.1rem, 4.5vw, 2.2rem)",
                  letterSpacing: "clamp(0.02em, 0.5vw, 0.08em)",
                }}
              >
                CITADEL
              </span>
            </h1>

            {/* Search bar wrapper — fluid margin, capped float offset */}
            <div
              className="relative w-full max-w-none flex justify-center"
              style={{ marginTop: "clamp(2rem, 5vw, 3rem)" }}
              ref={dropdownRef}
            >
              {/* Location dropdown */}
              {!isSearchActive && activeDropdown === "location" && (
                <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 w-[min(360px,calc(100vw-2rem))] bg-white rounded-[20px] shadow-modal ring-1 ring-black/[0.06] p-2 z-[100] text-left pointer-events-auto">
                  <div className="max-h-[276px] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] [mask-image:linear-gradient(to_bottom,black_calc(100%-20px),transparent)]">
                    <div className="grid gap-0.5">
                      {BARANGAY_LOCATIONS.map((loc) => (
                        <button
                          key={loc}
                          onClick={() => {
                            setSelectedLocation(loc);
                            setActiveDropdown(null);
                          }}
                          className={`flex items-center gap-2.5 min-h-11 px-3 py-2 rounded-xl text-left w-full transition-colors ${selectedLocation === loc ? "bg-[#0071E3]/[0.08]" : "hover:bg-black/[0.04]"}`}
                        >
                          <MapPin
                            size={14}
                            className="w-4 h-4 text-[#FF3B30] flex-shrink-0"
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
              )}

              {/* Budget dropdown */}
              {!isSearchActive && activeDropdown === "budget" && (
                <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 w-[min(360px,calc(100vw-2rem))] bg-white rounded-[20px] shadow-modal ring-1 ring-black/[0.06] p-2 z-[100] text-left pointer-events-auto">
                  <div className="max-h-[276px] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] [mask-image:linear-gradient(to_bottom,black_calc(100%-20px),transparent)]">
                    <div className="grid gap-0.5">
                      {BUDGET_RANGES.map((range) => (
                        <button
                          key={range.label}
                          onClick={() => {
                            setSelectedBudget(range.label);
                            setActiveDropdown(null);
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

              {/* Search bar — vertical on mobile, horizontal on md+ (glassmorphism) */}
              <div className="bg-white/15 backdrop-blur-2xl backdrop-saturate-150 border border-white/25 p-[7px] sm:p-3 md:p-2 rounded-full flex items-center text-white [box-shadow:inset_0_1px_0_rgba(255,255,255,0.25),0_24px_64px_rgba(0,0,0,0.35)] w-full max-w-[820px] relative z-[95] pointer-events-auto cursor-default">
                {isSearchActive ? (
                  <>
                    <div className="flex-1 flex flex-col md:flex-row items-stretch md:items-center pl-3 sm:pl-6 pr-0 py-0 w-full min-w-0 gap-2 md:gap-0">
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setHideDropdown(false);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            setHideDropdown(true);
                          }
                        }}
                        placeholder="Search rooms, locations, amenities…"
                        className="w-full bg-transparent border-none outline-none text-base font-medium text-white placeholder:text-white/45 focus:ring-0 p-0"
                        autoFocus
                      />
                      {searchQuery && (
                        <button
                          onClick={() => {
                            setSearchQuery("");
                            setHideDropdown(true);
                          }}
                          className="p-2.5 -mr-1 hover:bg-white/10 rounded-full transition-colors flex-shrink-0 flex items-center justify-center"
                          aria-label="Clear search"
                        >
                          <X className="w-4 h-4 text-white/60" />
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setIsSearchActive(false);
                        }}
                        className="bg-[#17294F] min-h-11 min-w-11 sm:min-h-12 sm:min-w-12 md:min-h-14 md:min-w-14 p-2 rounded-full transition-transform duration-200 active:scale-95 shadow-card ml-0.5 md:ml-1.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white flex-shrink-0 flex items-center justify-center cursor-pointer"
                        aria-label="Search"
                      >
                        <Search
                          size={14}
                          className="text-white group-hover:stroke-[3px] transition-all sm:hidden"
                        />
                        <Search
                          size={16}
                          className="text-white group-hover:stroke-[3px] transition-all hidden sm:block md:hidden"
                        />
                        <Search
                          size={22}
                          className="text-white group-hover:stroke-[3px] transition-all hidden md:block"
                        />
                      </button>
                    </div>
                    {!suppressDropdown && !hideDropdown && (
                      <SearchDropdown
                        searchQuery={searchQuery}
                        setSearchQuery={(val) => {
                          setSearchQuery(val);
                          setHideDropdown(true);
                        }}
                        onClose={() => {
                          setHideDropdown(true);
                          setIsSearchActive(false);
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
                    {/* Location field */}
                    <div className="flex-1 min-w-0">
                      <div
                        role="button"
                        tabIndex={0}
                        aria-label={`Location: ${selectedLocation || "Anywhere"}`}
                        aria-expanded={activeDropdown === "location"}
                        onClick={() => toggleDropdown("location")}
                        onKeyDown={(e) =>
                          (e.key === "Enter" || e.key === " ") &&
                          (e.preventDefault(), toggleDropdown("location"))
                        }
                        className={`w-full flex items-center justify-between px-2.5 sm:px-3 md:pl-5 md:pr-3 py-2 md:py-2.5 min-h-11 transition-all cursor-pointer group focus-visible:outline-none ${
                          activeDropdown === "location"
                            ? "bg-white rounded-full text-[#17294F] relative z-[60] shadow-card"
                            : "rounded-full"
                        }`}
                      >
                        <div className="flex items-center gap-2 md:gap-2.5 min-w-0">
                          <MapPin
                            strokeWidth={2.3}
                            className={`flex-shrink-0 w-4 h-4 md:w-5 md:h-5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)] ${activeDropdown === "location" ? "text-[#FF3B30]" : "text-[#FF6961]"}`}
                          />
                          <div className="flex flex-col items-start min-w-0 text-left">
                            <span
                              className={`text-[9px] md:text-[10px] leading-tight font-semibold uppercase tracking-[0.09em] ${activeDropdown === "location" ? "text-neutral-400" : "text-white/55"}`}
                            >
                              Location
                            </span>
                            <span
                              className={`text-[13px] md:text-[15px] leading-tight font-semibold truncate max-w-full ${activeDropdown === "location" ? "text-neutral-900" : "text-white"}`}
                            >
                              {selectedLocation || "Anywhere"}
                            </span>
                          </div>
                        </div>
                        <ChevronDown
                          className={`flex-shrink-0 opacity-60 transition-transform duration-200 w-3.5 h-3.5 md:w-4 md:h-4 ml-1 ${activeDropdown === "location" ? "rotate-180 text-neutral-900" : ""}`}
                        />
                      </div>
                    </div>

                    <div
                      className="w-[1px] h-8 bg-white/25 flex-shrink-0"
                      aria-hidden="true"
                    />

                    {/* Budget field — no border-bottom (last item before search button) */}
                    <div className="flex-1 min-w-0">
                      <div
                        role="button"
                        tabIndex={0}
                        aria-label={`Budget: ${selectedBudget || "Any budget"}`}
                        aria-expanded={activeDropdown === "budget"}
                        onClick={() => toggleDropdown("budget")}
                        onKeyDown={(e) =>
                          (e.key === "Enter" || e.key === " ") &&
                          (e.preventDefault(), toggleDropdown("budget"))
                        }
                        className={`w-full flex items-center justify-between px-2.5 sm:px-3 md:pl-5 md:pr-3 py-2 md:py-2.5 min-h-11 transition-all cursor-pointer group focus-visible:outline-none ${
                          activeDropdown === "budget"
                            ? "bg-white rounded-full text-[#17294F] relative z-[60] shadow-card"
                            : "rounded-full"
                        }`}
                      >
                        <div className="flex items-center gap-2 md:gap-2.5 min-w-0">
                          <Wallet
                            strokeWidth={2.3}
                            className={`flex-shrink-0 w-4 h-4 md:w-5 md:h-5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)] ${activeDropdown === "budget" ? "text-[#1E9E4A]" : "text-[#30D158]"}`}
                          />
                          <div className="flex flex-col items-start min-w-0 text-left">
                            <span
                              className={`text-[9px] md:text-[10px] leading-tight font-semibold uppercase tracking-[0.09em] ${activeDropdown === "budget" ? "text-neutral-400" : "text-white/55"}`}
                            >
                              Budget
                            </span>
                            <span
                              className={`text-[13px] md:text-[15px] leading-tight font-semibold tabular-nums truncate max-w-full ${activeDropdown === "budget" ? "text-neutral-900" : "text-white"}`}
                            >
                              {selectedBudget || "Any budget"}
                            </span>
                          </div>
                        </div>
                        <ChevronDown
                          className={`flex-shrink-0 opacity-60 transition-transform duration-200 w-3.5 h-3.5 md:w-4 md:h-4 ml-1 ${activeDropdown === "budget" ? "rotate-180 text-neutral-900" : ""}`}
                        />
                      </div>
                    </div>

                    {/* Search button — circle on desktop, full-width rounded on mobile */}
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (hasSelections) {
                          const terms = [];
                          if (selectedLocation) terms.push(selectedLocation);
                          if (selectedBudget) terms.push(selectedBudget);
                          setSearchQuery(terms.join(" "));
                          setActiveDropdown(null);
                          const searchAnchor = document.getElementById(
                            "search-results-anchor",
                          );
                          if (searchAnchor) {
                            searchAnchor.scrollIntoView({ behavior: "smooth" });
                          }
                        } else {
                          setSearchQuery("");
                          setIsSearchActive(true);
                          setActiveDropdown(null);
                        }
                      }}
                      aria-label="Search"
                      className="bg-[#17294F] min-h-11 min-w-11 sm:min-h-12 sm:min-w-12 md:min-h-14 md:min-w-14 p-2 rounded-full transition-transform duration-200 active:scale-95 shadow-card ml-0.5 md:ml-1.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white flex-shrink-0 flex items-center justify-center cursor-pointer"
                    >
                      <Search
                        size={14}
                        className="text-white group-hover:stroke-[3px] transition-all sm:hidden"
                      />
                      <Search
                        size={16}
                        className="text-white group-hover:stroke-[3px] transition-all hidden sm:block md:hidden"
                      />
                      <Search
                        size={22}
                        className="text-white group-hover:stroke-[3px] transition-all hidden md:block"
                      />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
        <AnnouncementsOverlay
          isOpen={isAnnouncementsOpen}
          onClose={() => setIsAnnouncementsOpen(false)}
        />
      </div>
    </div>
  );
}
