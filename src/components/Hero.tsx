import { useState, useRef, useEffect } from "react";
import { MapPin, Megaphone, ChevronDown, Check, Wallet, X } from "lucide-react";

import SearchDropdown from "./SearchDropdown";
import PesoText from "./PesoText";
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
      {/* Citadel navy scrim: keeps white headline/search text legible over the photo */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#17294F]/55 via-black/35 to-black/45 z-0" />

      <div className="relative flex flex-col min-h-70 sm:min-h-90 md:min-h-105 lg:min-h-120">
        {/* Top bar — logo and announcements */}
        <div
          className="relative z-10 flex items-center justify-between py-5 sm:py-6"
          style={{ paddingInline: "clamp(1.25rem, 4vw, 3rem)" }}
        >
          <button
            aria-label="Home"
            className="flex items-center justify-center overflow-hidden shrink-0 w-11 h-11 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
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
            className="apple-glass-dark flex items-center justify-center w-11 h-11 shrink-0 ring-1 ring-white/25 active:scale-95 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-full transition-transform"
          >
            <Megaphone className="w-5 h-5" strokeWidth={1.9} />
          </button>
        </div>
        {/* Heading + search bar */}
        {/* ponytail: z-60 beats sticky bar z-40 and BottomNav z-50 so the open search dropdown renders in front */}{" "}
        <div className="relative z-60 max-w-7xl mx-auto flex-1 flex flex-col w-full min-w-0 px-4 sm:px-6 lg:px-8 pb-8 sm:pb-10">
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            {/* Headline spans the same 820px max width as the search bar below
                it; font scales with vw so it shrinks on mobile (stacked +
                centered) instead of overflowing / getting cut off. */}
            <h1 className="flex flex-col sm:flex-row items-center justify-center sm:justify-between gap-y-1 sm:gap-y-0 gap-x-2 sm:gap-x-4 md:gap-x-6 text-white w-full max-w-205 min-w-0 leading-[1.15]">
              <span
                className="font-noto-serif opacity-80 break-words sm:italic min-w-0"
                style={{
                  fontSize: "clamp(0.95rem, 6vw, 3.4rem)",
                  letterSpacing: "clamp(0.04em, 1vw, 0.28em)",
                }}
              >
                WELCOME TO
              </span>
              <span
                className="font-roboto font-bold break-words min-w-0"
                style={{
                  fontSize: "clamp(0.95rem, 6vw, 3.4rem)",
                  letterSpacing: "clamp(0.02em, 0.5vw, 0.08em)",
                }}
              >
                CITADEL
              </span>
            </h1>
            <p className="mt-3 sm:mt-4 max-w-205 text-[15px] sm:text-base leading-snug text-white/85 font-medium">
              Rooms and roommates near MSU-IIT, in Iligan City.
            </p>

            {/* Search bar wrapper — fluid margin, capped float offset */}
            <div
              className="relative w-full max-w-none flex justify-center"
              style={{ marginTop: "clamp(2rem, 5vw, 3rem)" }}
              ref={dropdownRef}
            >
              {/* Search bar — vertical on mobile, horizontal on md+ (glassmorphism) */}
              <div className="bg-white/15 backdrop-blur-2xl backdrop-saturate-150 border border-white/25 p-[7px] sm:p-3 md:p-2 rounded-full flex items-center text-white [box-shadow:inset_0_1px_0_rgba(255,255,255,0.25),0_24px_64px_rgba(0,0,0,0.35)] w-full max-w-205 relative z-95 pointer-events-auto cursor-default">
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
                          className="p-2.5 -mr-1 hover:bg-white/10 rounded-full transition-colors shrink-0 flex items-center justify-center"
                          aria-label="Clear search"
                        >
                          <X className="w-4 h-4 text-white/60" />
                        </button>
                      )}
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
                    <div className="relative flex-1 min-w-0">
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
                        className={`w-full flex items-center justify-between px-2.5 sm:px-3 md:pl-5 md:pr-3 py-2 md:py-2.5 min-h-11 transition-all cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] ${
                          activeDropdown === "location"
                            ? "bg-white rounded-full text-[#17294F] relative z-60 shadow-card"
                            : "rounded-full"
                        }`}
                      >
                        <div className="flex items-center gap-2 md:gap-2.5 min-w-0">
                          <MapPin
                            strokeWidth={2.3}
                            className={`shrink-0 w-4 h-4 md:w-5 md:h-5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)] ${activeDropdown === "location" ? "text-[#FF3B30]" : "text-[#FF6961]"}`}
                          />
                          <div className="flex flex-col items-start min-w-0 text-left">
                            <span
                              className={`text-[11px] leading-tight font-semibold uppercase tracking-[0.09em] ${activeDropdown === "location" ? "text-label-2" : "text-white/75"}`}
                            >
                              Location
                            </span>
                            <span
                              className={`text-[15px] leading-tight font-semibold truncate max-w-full ${activeDropdown === "location" ? "text-label" : "text-white"}`}
                            >
                              {selectedLocation || "Anywhere"}
                            </span>
                          </div>
                        </div>
                        <ChevronDown
                          className={`shrink-0 opacity-60 transition-transform duration-200 w-3.5 h-3.5 md:w-4 md:h-4 ml-1 ${activeDropdown === "location" ? "rotate-180 text-neutral-900" : ""}`}
                        />
                      </div>

                      {/* Location dropdown — anchored under the Location section */}
                      {!isSearchActive && activeDropdown === "location" && (
                        <div className="absolute top-full left-0 mt-2 w-full bg-white rounded-card shadow-modal ring-1 ring-black/6 p-2 z-100 text-left pointer-events-auto">
                          <div className="max-h-69 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] [mask-image:linear-gradient(to_bottom,black_calc(100%-20px),transparent)]">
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
                                  }}
                                  className={`flex items-center gap-2.5 min-h-11 px-3 py-2 rounded-xl text-left w-full transition-colors ${selectedLocation === loc ? "bg-[#0071E3]/8" : "hover:bg-black/4"}`}
                                >
                                  <MapPin
                                    size={14}
                                    className="w-4 h-4 text-[#FF3B30] shrink-0"
                                  />
                                  <span
                                    className={`text-[15px] text-neutral-900 truncate ${selectedLocation === loc ? "font-semibold" : "font-medium"}`}
                                  >
                                    {loc}
                                  </span>
                                  {selectedLocation === loc && (
                                    <Check
                                      size={17}
                                      className="ml-auto shrink-0 text-[#0071E3]"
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
                      className="w-px h-8 bg-white/25 shrink-0"
                      aria-hidden="true"
                    />

                    {/* Budget field — no border-bottom (last item before search button) */}
                    <div className="relative flex-1 min-w-0">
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
                        className={`w-full flex items-center justify-between px-2.5 sm:px-3 md:pl-5 md:pr-3 py-2 md:py-2.5 min-h-11 transition-all cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] ${
                          activeDropdown === "budget"
                            ? "bg-white rounded-full text-[#17294F] relative z-60 shadow-card"
                            : "rounded-full"
                        }`}
                      >
                        <div className="flex items-center gap-2 md:gap-2.5 min-w-0">
                          <Wallet
                            strokeWidth={2.3}
                            className={`shrink-0 w-4 h-4 md:w-5 md:h-5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)] ${activeDropdown === "budget" ? "text-[#1E9E4A]" : "text-[#30D158]"}`}
                          />
                          <div className="flex flex-col items-start min-w-0 text-left">
                            <span
                              className={`text-[11px] leading-tight font-semibold uppercase tracking-[0.09em] ${activeDropdown === "budget" ? "text-label-2" : "text-white/75"}`}
                            >
                              Budget
                            </span>
                            <span
                              className={`text-[15px] leading-tight font-semibold tabular-nums truncate max-w-full ${activeDropdown === "budget" ? "text-label" : "text-white"}`}
                            >
                              {selectedBudget ? (
                                <PesoText text={selectedBudget} />
                              ) : (
                                "Any budget"
                              )}
                            </span>
                          </div>
                        </div>
                        <ChevronDown
                          className={`shrink-0 opacity-60 transition-transform duration-200 w-3.5 h-3.5 md:w-4 md:h-4 ml-1 ${activeDropdown === "budget" ? "rotate-180 text-neutral-900" : ""}`}
                        />
                      </div>

                      {/* Budget dropdown — anchored under the Budget section */}
                      {!isSearchActive && activeDropdown === "budget" && (
                        <div className="absolute top-full right-0 mt-2 w-full bg-white rounded-card shadow-modal ring-1 ring-black/6 p-2 z-100 text-left pointer-events-auto">
                          <div className="max-h-69 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] [mask-image:linear-gradient(to_bottom,black_calc(100%-20px),transparent)]">
                            <div className="grid gap-0.5">
                              {BUDGET_RANGES.map((range) => (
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
                                  }}
                                  className={`flex items-center gap-2 min-h-11 px-3 py-2 rounded-xl text-left w-full transition-colors ${selectedBudget === range.label ? "bg-[#0071E3]/8" : "hover:bg-black/4"}`}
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
                                      className="ml-auto shrink-0 text-[#0071E3]"
                                    />
                                  )}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Search button — circle on desktop, full-width rounded on mobile */}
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
