// @context: Roommate page hero — search banner with location/budget dropdowns
// @purpose: Visual hero section for roommate finder; contains search bar, announcements, and filter dropdowns
// @behavior: Search bar toggles between idle and active states; location/budget dropdowns
// @behavior: Announcements overlay toggle; external event click handling for dropdown close
// @side-effects: useEffect for click-outside handling
// @dependencies: RoommateSearchDropdown, AnnouncementsOverlay, motion, lucide-react, react-router-dom
// @known-issues: window.innerWidth check on render (not reactive without resize listener)

import {
  Search,
  MapPin,
  Megaphone,
  ChevronDown,
  ChevronUp,
  Wallet,
  X,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import React, { useState, useEffect } from "react";
import SearchDropdown from "./SearchDropdown";
import PesoText from "./PesoText";
import { Roommate } from "../types";
import { AnnouncementsOverlay } from "./AnnouncementsOverlay";
import { BARANGAY_LOCATIONS } from "../lib/constants";
import { BUDGET_RANGES } from "../lib/constants";

interface BudgetRange {
  min: number;
  max: number;
  label: string;
}

interface RoommateHeroProps {
  searchQuery?: string;
  setSearchQuery?: (query: string) => void;
  isSearchActive?: boolean;
  setIsSearchActive?: (active: boolean) => void;
  onSelectRoommate?: (roommate: Roommate) => void;
  suppressDropdown?: boolean;
  onBudgetSelect?: (range: BudgetRange | null) => void;
}

export default function RoommateHero({
  searchQuery = "",
  setSearchQuery = () => {},
  isSearchActive = false,
  setIsSearchActive = () => {},
  onSelectRoommate,
  suppressDropdown = false,
  onBudgetSelect,
}: RoommateHeroProps) {
  const navigate = useNavigate();
  const [activeDropdown, setActiveDropdown] = useState<
    "location" | "budget" | "general" | null
  >(null);
  const [hideDropdown, setHideDropdown] = useState(false);
  const [isAnnouncementsOpen, setIsAnnouncementsOpen] = useState(false);

  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [selectedBudget, setSelectedBudget] = useState<string | null>(null);
  const locationScrollRef = React.useRef<HTMLDivElement>(null);
  const budgetScrollRef = React.useRef<HTMLDivElement>(null);

  const hasSelections = selectedLocation || selectedBudget;

  useEffect(() => {
    if (suppressDropdown) {
      setActiveDropdown(null);
      setIsSearchActive(false);
    }
  }, [suppressDropdown, setIsSearchActive]);

  useEffect(() => {
    if (isSearchActive) {
      setHideDropdown(false);
    }
  }, [isSearchActive]);

  useEffect(() => {
    const handleClickOutside = (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest(".dropdown-container")) {
        setActiveDropdown(null);
      }
    };
    document.addEventListener("pointerdown", handleClickOutside);
    return () =>
      document.removeEventListener("pointerdown", handleClickOutside);
  }, []);

  const toggleDropdown = (dropdown: "location" | "budget" | "general") => {
    setActiveDropdown(activeDropdown === dropdown ? null : dropdown);
  };

  return (
    <div className="relative min-h-[360px] sm:min-h-[420px] md:min-h-[480px] lg:min-h-[520px] w-full z-50 flex flex-col">
      {/* Background Image with Overlay */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: "url('/bg_3.webp')" }}
      >
        <div className="absolute inset-0 bg-black/50" />
      </div>

      {/* Top bar */}
      <div
        className="relative z-10 flex items-center justify-between py-5 sm:py-6"
        style={{ paddingInline: "clamp(1.25rem, 4vw, 3rem)" }}
      >
        <button
          aria-label="Home"
          onClick={() => navigate("/")}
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
          onClick={() => setIsAnnouncementsOpen(true)}
          className="flex items-center justify-center w-11 h-11 sm:w-14 sm:h-14 md:w-16 md:h-16 bg-transparent text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-full"
        >
          <Megaphone className="w-5 h-5 sm:w-7 sm:h-7 md:w-8 md:h-8" />
        </button>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto flex-1 flex flex-col w-full min-w-0 px-4 sm:px-6 lg:px-8 pb-8 sm:pb-10">
        {/* Center Content */}
        <div className="flex flex-col items-center justify-center text-center flex-1">
          <div className="flex items-baseline gap-2 sm:gap-3 md:gap-4 flex-wrap justify-center">
            <h1 className="font-noto-serif italic text-white text-base sm:text-xl md:text-[35px] tracking-tight leading-tight">
              The Smarter Way to Share
            </h1>
            <p className="text-white/70 font-roboto font-bold text-[9px] sm:text-[10px] md:text-base tracking-[0.15em] sm:tracking-[0.3em] uppercase">
              by <span className="text-white">CITADEL</span>
            </p>
          </div>

          <div
            className="w-full flex justify-center relative dropdown-container"
            style={{ marginTop: "clamp(2rem, 5vw, 3rem)" }}
          >
            {/* Dropdown panels — rendered OUTSIDE the pill so they expand below it */}
            {!isSearchActive && activeDropdown === "location" && (
              <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 w-[98%] max-w-[450px] md:max-w-[700px] lg:max-w-[820px] bg-white rounded-2xl md:rounded-3xl shadow-[0_20px_40px_rgba(0,0,0,0.2)] md:shadow-xl border border-neutral-100 p-4 z-[100] text-left pointer-events-auto">
                <button
                  onClick={() =>
                    locationScrollRef.current?.scrollBy({
                      top: -40,
                      behavior: "smooth",
                    })
                  }
                  className="absolute top-3 right-3 w-10 h-10 flex items-center justify-center bg-neutral-200 rounded-full transition-all shadow-sm z-10"
                  aria-label="Scroll up"
                >
                  <ChevronUp
                    size={18}
                    strokeWidth={2.5}
                    className="text-neutral-500"
                  />
                </button>
                <button
                  onClick={() =>
                    locationScrollRef.current?.scrollBy({
                      top: 40,
                      behavior: "smooth",
                    })
                  }
                  className="absolute bottom-3 right-3 w-10 h-10 flex items-center justify-center bg-neutral-200 rounded-full transition-all shadow-sm z-10"
                  aria-label="Scroll down"
                >
                  <ChevronDown
                    size={18}
                    strokeWidth={2.5}
                    className="text-neutral-500"
                  />
                </button>
                <div
                  ref={locationScrollRef}
                  className="max-h-[200px] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] pr-10"
                >
                  <div className="grid gap-1">
                    {BARANGAY_LOCATIONS.map((loc) => (
                      <button
                        key={loc}
                        onClick={() => {
                          setSelectedLocation(loc);
                          setActiveDropdown(null);
                        }}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-transparent bg-neutral-100 transition-all text-left w-full"
                      >
                        <MapPin
                          size={14}
                          className="text-[#2252D6] flex-shrink-0"
                        />
                        <span className="font-medium text-neutral-900 text-sm">
                          {loc}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
            {!isSearchActive && activeDropdown === "budget" && (
              <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 w-[98%] max-w-[450px] md:max-w-[700px] lg:max-w-[820px] bg-white rounded-2xl md:rounded-3xl shadow-[0_20px_40px_rgba(0,0,0,0.2)] md:shadow-xl border border-neutral-100 p-4 z-[100] text-left pointer-events-auto">
                <button
                  onClick={() =>
                    budgetScrollRef.current?.scrollBy({
                      top: -40,
                      behavior: "smooth",
                    })
                  }
                  className="absolute top-3 right-3 w-10 h-10 flex items-center justify-center bg-neutral-200 rounded-full transition-all shadow-sm z-10"
                  aria-label="Scroll up"
                >
                  <ChevronUp
                    size={18}
                    strokeWidth={2.5}
                    className="text-neutral-500"
                  />
                </button>
                <button
                  onClick={() =>
                    budgetScrollRef.current?.scrollBy({
                      top: 40,
                      behavior: "smooth",
                    })
                  }
                  className="absolute bottom-3 right-3 w-10 h-10 flex items-center justify-center bg-neutral-200 rounded-full transition-all shadow-sm z-10"
                  aria-label="Scroll down"
                >
                  <ChevronDown
                    size={18}
                    strokeWidth={2.5}
                    className="text-neutral-500"
                  />
                </button>
                <div
                  ref={budgetScrollRef}
                  className="max-h-[200px] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] pr-10"
                >
                  <div className="grid grid-cols-1 gap-1">
                    {BUDGET_RANGES.map((range) => (
                      <button
                        key={range.label}
                        onClick={() => {
                          setSelectedBudget(range.label);
                          setActiveDropdown(null);
                          onBudgetSelect?.(range);
                        }}
                        className="flex flex-col px-3 py-2.5 rounded-lg bg-transparent bg-neutral-100 transition-all text-left w-full"
                      >
                        <span className="font-medium text-neutral-900 text-sm">
                          <PesoText text={range.label} />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Pill search bar */}
            <div className="bg-white/20 backdrop-blur-xl border border-white/30 p-[7px] sm:p-3 md:p-2 rounded-full flex items-center text-white shadow-2xl w-full max-w-[820px] relative z-[95] pointer-events-auto cursor-default">
              {isSearchActive ? (
                <>
                  <div className="flex-1 flex items-center pl-4 md:pl-6 pr-0 py-0 w-full">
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
                      placeholder="what are you looking for?"
                      className="w-full bg-transparent border-none outline-none text-base sm:text-base md:text-base font-bold text-white placeholder:text-white/50 focus:ring-0 p-0"
                      autoFocus
                    />
                    {searchQuery && (
                      <button
                        onClick={() => {
                          setSearchQuery("");
                          setHideDropdown(true);
                        }}
                        className="p-1 bg-white/10 rounded-full transition-colors flex-shrink-0"
                        aria-label="Clear search"
                      >
                        <X className="w-4 h-4 text-white/80" />
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setIsSearchActive(false);
                      }}
                      className="bg-[#17294F] p-1.5 sm:p-2 md:p-4 rounded-full transition-all duration-200 shadow-lg ml-0.5 md:ml-1.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white flex-shrink-0 flex items-center justify-center cursor-pointer"
                      aria-label="Search"
                    >
                      <Search
                        size={14}
                        className="text-white group-troke-[3px] transition-all sm:hidden"
                      />
                      <Search
                        size={16}
                        className="text-white group-troke-[3px] transition-all hidden sm:block md:hidden"
                      />
                      <Search
                        size={22}
                        className="text-white group-troke-[3px] transition-all hidden md:block"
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
                        "All Female",
                        "Solo Room",
                        "Shared Room",
                        "All Male",
                        "Affordable",
                        "Bed Spacer",
                        "Boarding House",
                        "Quiet",
                        "Clean",
                        "Night owl",
                        "Introvert",
                      ]}
                      scrollAnchorId="roommate-results-anchor"
                      trendingTitle="Roommate Tags & Filters"
                    />
                  )}
                </>
              ) : (
                <>
                  <div className="flex-1 min-w-0">
                    <div
                      role="button"
                      tabIndex={0}
                      aria-label="Location: Location"
                      onClick={() => toggleDropdown("location")}
                      onKeyDown={(e) =>
                        (e.key === "Enter" || e.key === " ") &&
                        (e.preventDefault(), toggleDropdown("location"))
                      }
                      className={`w-full flex items-center justify-between px-1 sm:px-1.5 md:pl-6 md:pr-4 py-1.5 md:py-3.5 transition-all cursor-pointer group focus-visible:outline-none ${
                        activeDropdown === "location"
                          ? "bg-white rounded-full text-[#17294F] relative z-[60] shadow-[0_-5px_10px_rgba(0,0,0,0.05)] md:shadow-md"
                          : "bg-white/5 rounded-full"
                      }`}
                    >
                      <div className="flex items-center gap-1 md:gap-3 min-w-0">
                        <MapPin className="text-[#2252D6] flex-shrink-0 w-2.5 h-2.5 md:w-[16px] md:h-[16px]" />
                        <span
                          className={`text-[9px] sm:text-xs md:text-base font-bold truncate md:whitespace-nowrap ${activeDropdown === "location" ? "text-neutral-900" : "text-white"}`}
                        >
                          {selectedLocation ? selectedLocation : "Location"}
                        </span>
                      </div>
                      <ChevronDown
                        className={`flex-shrink-0 opacity-50 transition-opacity w-3 h-3 md:w-4 md:h-4 ml-1 ${activeDropdown === "location" ? "rotate-180 text-neutral-900" : ""}`}
                      />
                    </div>
                  </div>

                  <div className="w-[1px] h-3 sm:h-5 md:h-8 bg-white/20" />

                  <div className="flex-1 min-w-0">
                    <div
                      role="button"
                      tabIndex={0}
                      aria-label="Add budget"
                      onClick={() => toggleDropdown("budget")}
                      onKeyDown={(e) =>
                        (e.key === "Enter" || e.key === " ") &&
                        (e.preventDefault(), toggleDropdown("budget"))
                      }
                      className={`w-full flex items-center justify-between px-1 sm:px-1.5 md:pl-6 md:pr-4 py-1.5 md:py-3.5 transition-all cursor-pointer group focus-visible:outline-none ${
                        activeDropdown === "budget"
                          ? "bg-white rounded-full text-[#17294F] relative z-[60] shadow-[0_-5px_10px_rgba(0,0,0,0.05)] md:shadow-md"
                          : "bg-white/5 rounded-full"
                      }`}
                    >
                      <div className="flex items-center gap-1 md:gap-3 min-w-0">
                        <Wallet className="text-[#2252D6] flex-shrink-0 w-2.5 h-2.5 md:w-[16px] md:h-[16px]" />
                        <span
                          className={`text-[9px] sm:text-xs md:text-base font-bold truncate md:whitespace-nowrap ${activeDropdown === "budget" ? "text-neutral-900" : "text-white"}`}
                        >
                          {selectedBudget ? (
                            <PesoText text={selectedBudget} />
                          ) : (
                            "Budget"
                          )}
                        </span>
                      </div>
                      <ChevronDown
                        className={`flex-shrink-0 opacity-50 transition-opacity w-3 h-3 md:w-4 md:h-4 ml-1 ${activeDropdown === "budget" ? "rotate-180 text-neutral-900" : ""}`}
                      />
                    </div>
                  </div>

                  <button
                    aria-label="Search"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (hasSelections) {
                        const terms = [];
                        if (selectedLocation) terms.push(selectedLocation);
                        setSearchQuery(terms.join(" "));
                        setActiveDropdown(null);
                        const searchAnchor = document.getElementById(
                          "roommate-results-anchor",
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
                    className="bg-[#17294F] p-1.5 sm:p-2 md:p-4 rounded-full transition-all duration-200 shadow-lg ml-0.5 md:ml-1.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white flex-shrink-0 flex items-center justify-center cursor-pointer"
                  >
                    <Search
                      size={14}
                      className="text-white group-troke-[3px] transition-all sm:hidden"
                    />
                    <Search
                      size={16}
                      className="text-white group-troke-[3px] transition-all hidden sm:block md:hidden"
                    />
                    <Search
                      size={22}
                      className="text-white group-troke-[3px] transition-all hidden md:block"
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
  );
}
