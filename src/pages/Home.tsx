import Hero from "../components/Hero";
import Categories from "../components/Categories";
import BottomNav from "../components/BottomNav";
import Footer from "../components/Footer";
import { ListingCarousel } from "../components/ListingCarousel";
import { useListings } from "../hooks/useListings";
import { useListingsFilter } from "../hooks/useListingsFilter";
import React, { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { useSearchHistory } from "../hooks/useSearchHistory";
import { SearchHistory } from "../components/SearchHistory";
import { StickySearchBar } from "../components/StickySearchBar";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { DEFAULT_FILTERS } from "../lib/constants";
import { HomeSkeleton } from "../components/skeleton/HomeSkeleton";

const CAROUSEL_ITEM_CLASS =
  "min-w-[calc((100%-12px)/2)] w-[calc((100%-12px)/2)] md:portrait:min-w-[calc((100%-24px)/3)] md:portrait:w-[calc((100%-24px)/3)] md:landscape:min-w-[calc((100%-48px)/5)] md:landscape:w-[calc((100%-48px)/5)] lg:min-w-[calc((100%-48px)/5)] lg:w-[calc((100%-48px)/5)] xl:min-w-[calc((100%-48px)/5)] xl:w-[calc((100%-48px)/5)] snap-center shrink-0";

export default function Home() {
  const { listings: LISTINGS, loading: listingsLoading } = useListings();
  const { history, addSearch, removeSearch } = useSearchHistory();
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [isStickySearchActive, setIsStickySearchActive] = useState(false);
  const [hideStickyDropdown, setHideStickyDropdown] = useState(false);

  const [selectedStickyLocation, setSelectedStickyLocation] = useState<
    string | null
  >(null);
  const [selectedStickyBudget, setSelectedStickyBudget] = useState<
    string | null
  >(null);

  React.useEffect(() => {
    document.title = "Home | CITADEL";
  }, []);

  React.useEffect(() => {
    if (isStickySearchActive) {
      setHideStickyDropdown(false);
    }
  }, [isStickySearchActive]);

  const [isSticky, setIsSticky] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const isMobile = useMediaQuery("(max-width: 767px)");
  const observerRef = useRef<HTMLDivElement>(null);
  const searchObserverRef = useRef<HTMLDivElement>(null);

  const navigate = useNavigate();
  const [stickyActiveDropdown, setStickyActiveDropdown] = useState<
    "location" | "budget" | "general" | null
  >(null);

  React.useEffect(() => {
    if (!isSticky || !isStickySearchActive) {
      setStickyActiveDropdown(null);
    }
  }, [isSticky, isStickySearchActive]);

  React.useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsSticky(!entry.isIntersecting && entry.boundingClientRect.top <= 0);
      },
      { rootMargin: "-1px 0px 0px 0px", threshold: 1.0 },
    );

    if (observerRef.current) {
      observer.observe(observerRef.current);
    }

    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowSearch(
          !entry.isIntersecting && entry.boundingClientRect.top <= 70,
        );
      },
      { rootMargin: "-70px 0px 0px 0px", threshold: 0 },
    );

    if (searchObserverRef.current) {
      observer.observe(searchObserverRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const displaySearch = isMobile ? isSticky && showSearch : isSticky;

  React.useEffect(() => {
    if (displaySearch) {
      setIsSearchActive(false);
    }
  }, [displaySearch]);

  const filteredListings = useListingsFilter(
    LISTINGS,
    DEFAULT_FILTERS,
    searchQuery,
    selectedCategory,
  );

  const handleListingClick = useCallback(
    (id: string) => {
      navigate(`/listing/${id}`);
    },
    [navigate],
  );

  const handleSearch = useCallback(
    (query: string) => {
      addSearch(query);
    },
    [addSearch],
  );

  return (
    <div className="min-h-dvh bg-grouped pb-[calc(6.5rem+env(safe-area-inset-bottom,0px))]">
      <Hero
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        isSearchActive={isSearchActive}
        setIsSearchActive={setIsSearchActive}
        suppressDropdown={displaySearch}
      />

      {history.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-5 sm:mt-6 mb-2">
          <SearchHistory
            history={history}
            onSelect={(q) => {
              setSearchQuery(q);
              addSearch(q);
            }}
            onRemove={removeSearch}
          />
        </div>
      )}
      <div id="search-results-anchor" />
      <div
        ref={observerRef}
        className="w-full h-px invisible pointer-events-none"
      />

      {displaySearch ? (
        <StickySearchBar
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          isStickySearchActive={isStickySearchActive}
          setIsStickySearchActive={setIsStickySearchActive}
          hideStickyDropdown={hideStickyDropdown}
          setHideStickyDropdown={setHideStickyDropdown}
          stickyActiveDropdown={stickyActiveDropdown}
          setStickyActiveDropdown={setStickyActiveDropdown}
          selectedStickyLocation={selectedStickyLocation}
          setSelectedStickyLocation={setSelectedStickyLocation}
          selectedStickyBudget={selectedStickyBudget}
          setSelectedStickyBudget={setSelectedStickyBudget}
          listings={LISTINGS || []}
          onListingClick={handleListingClick}
          onSearch={handleSearch}
        />
      ) : (
        <div className="apple-glass sticky top-0 z-40 border-b border-black/8">
          <div className="max-w-7xl mx-auto px-0 flex items-center justify-between min-h-16">
            <div className="flex items-center justify-between w-full">
              <div className="flex-1 min-w-0 relative group/cat pl-2 sm:pl-0">
                <Categories
                  selectedCategory={selectedCategory}
                  onSelect={setSelectedCategory}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <div
        ref={searchObserverRef}
        className="w-full h-px invisible pointer-events-none"
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        <div className="flex flex-col gap-8 sm:gap-10">
          {listingsLoading ? (
            <HomeSkeleton itemClassName={CAROUSEL_ITEM_CLASS} />
          ) : filteredListings.length > 0 ? (
            <>
              <ListingCarousel
                title="Recommended"
                listings={filteredListings}
                loading={false}
                sliceStart={0}
                sliceEnd={21}
                skeletonPrefix="rec"
                carouselItemClass={CAROUSEL_ITEM_CLASS}
                onListingClick={handleListingClick}
              />
              <ListingCarousel
                title="Top Listing"
                listings={filteredListings}
                loading={false}
                sliceStart={7}
                sliceEnd={28}
                skeletonPrefix="top"
                carouselItemClass={CAROUSEL_ITEM_CLASS}
                onListingClick={handleListingClick}
              />
              <ListingCarousel
                title="Near MSU-IIT"
                listings={filteredListings}
                loading={false}
                sliceStart={14}
                sliceEnd={35}
                skeletonPrefix="msu"
                carouselItemClass={CAROUSEL_ITEM_CLASS}
                onListingClick={handleListingClick}
              />
            </>
          ) : null}
        </div>

        {!listingsLoading && filteredListings.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 px-6 text-center bg-white rounded-card shadow-card ring-1 ring-black/6 max-w-4xl mx-auto w-full mt-8 mb-8">
            <div className="bg-[#17294F]/10 p-6 rounded-full mb-4">
              <Search size={32} className="text-[#17294F]" />
            </div>
            <h2 className="text-xl sm:text-2xl leading-tight tracking-[-0.02em] text-balance font-bold font-display text-label mb-2">
              No listings found
            </h2>
            <p className="text-label-2 mb-6 text-base leading-relaxed text-balance max-w-md">
              {searchQuery
                ? `We couldn't find any listings matching "${searchQuery}". Try typing another keyword or clearing search filters.`
                : "Try choosing another category."}
            </p>
            <button
              onClick={() => {
                setSelectedCategory("ALL");
                setSearchQuery("");
                setIsSearchActive(false);
                setIsStickySearchActive(false);
                setHideStickyDropdown(true);
              }}
              className="px-6 min-h-11 py-3 bg-[#17294F] hover:bg-[#1e3466] active:scale-[0.97] transition-[background-color,transform] text-white rounded-full text-[15px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17294F] focus-visible:ring-offset-2"
            >
              Clear all filters & search
            </button>
          </div>
        )}
      </main>

      <Footer />
      <BottomNav />
    </div>
  );
}
