// @context: Horizontal scrollable category selector
// @purpose: Displays category icons in a horizontal scroll list; tracks click counts for popularity-based reordering
// @behavior: Categories randomize on mount (except "ALL" which stays first); click tracking stored in localStorage
// @behavior: Clicking a category sets it as selected; scrollable with dot indicators
// @side-effects: localStorage read/write for click counts; Math.random during render for shuffle
// @dependencies: lucide-react (dynamic icon), CATEGORIES taxonomy, cn utility
// @known-issues: Math.random() during render (seed not stable — will re-randomize on re-render)

import React, { useState, useEffect, useMemo } from "react";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import * as Icons from "lucide-react";
import { CATEGORIES } from "../lib/constants";
import { cn } from "../lib/utils";
import { Category } from "../types";

interface CategoriesProps {
  selectedCategory: string;
  onSelect: (category: string) => void;
}

export default function Categories({
  selectedCategory,
  onSelect,
}: CategoriesProps) {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  // Spring copied from Watermelon UI ContinuousTabs; instant under reduced motion.
  const pillTransition = reduceMotion
    ? { duration: 0 }
    : ({ type: "spring", stiffness: 380, damping: 30, mass: 0.9 } as const);

  const [clickCounts, setClickCounts] = useState<Record<string, number>>(() => {
    try {
      return JSON.parse(localStorage.getItem("categoryClickCounts") || "{}");
    } catch {
      return {};
    }
  });

  const [randomOrder, setRandomOrder] = useState<Category[]>([]);

  useEffect(() => {
    const allCat = CATEGORIES.find((c) => c.label === "ALL")!;
    const restCats = CATEGORIES.filter((c) => c.label !== "ALL");
    const shuffled = restCats.sort(() => Math.random() - 0.5);
    setRandomOrder([allCat, ...shuffled]);
  }, []);

  const handleChipClick = (label: string) => {
    onSelect(label);
    if (label === "ALL") return;
    setClickCounts((prev) => {
      const next = { ...prev, [label]: (prev[label] || 0) + 1 };
      localStorage.setItem("categoryClickCounts", JSON.stringify(next));
      return next;
    });
  };

  const displayedCategories = useMemo(() => {
    if (randomOrder.length === 0) return CATEGORIES;
    const allCat = randomOrder[0];
    const restCats = [...randomOrder.slice(1)];
    restCats.sort((a, b) => {
      const act = clickCounts[a.label] || 0;
      const bct = clickCounts[b.label] || 0;
      return bct - act; // Sort descending by clicks
    });
    // Pin the selected chip at its pre-sort position: reordering it in the
    // same render that selects it teleports it away from where the user
    // clicked (often off-screen in the scrolled strip), so the sliding
    // pill animates to an invisible target. It re-sorts once deselected.
    const pinnedIndex = randomOrder
      .slice(1)
      .findIndex((c) => c.label === selectedCategory);
    if (pinnedIndex >= 0) {
      const [pinned] = restCats.splice(
        restCats.findIndex((c) => c.label === selectedCategory),
        1,
      );
      restCats.splice(pinnedIndex, 0, pinned);
    }
    return [allCat, ...restCats];
  }, [randomOrder, clickCounts, selectedCategory]);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const scrollAmount = 200;
      scrollRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  return (
    <div className="py-3 sm:py-4 bg-transparent w-full relative">
      <div className="hidden md:block absolute left-0 top-0 bottom-0 w-12 bg-linear-to-r from-white to-transparent z-10 pointer-events-none" />
      <div className="hidden md:block absolute right-0 top-0 bottom-0 w-12 bg-linear-to-l from-white to-transparent z-10 pointer-events-none" />

      <button
        onClick={() => scroll("left")}
        className="absolute left-0 top-1/2 -translate-y-1/2 z-20 size-9 items-center justify-center rounded-xl border border-black/25 bg-white text-black shadow-sm transition-all hover:border-black/40 hover:bg-neutral-50 active:scale-95 hidden md:flex"
        aria-label="Scroll left"
      >
        <Icons.ChevronLeft className="size-5 text-black" />
      </button>

      <button
        onClick={() => scroll("right")}
        className="absolute right-0 top-1/2 -translate-y-1/2 z-20 size-9 items-center justify-center rounded-xl border border-black/25 bg-white text-black shadow-sm transition-all hover:border-black/40 hover:bg-neutral-50 active:scale-95 hidden md:flex"
        aria-label="Scroll right"
      >
        <Icons.ChevronRight className="size-5 text-black" />
      </button>

      <LayoutGroup id="categories">
        <div
          ref={scrollRef}
          className="flex flex-row items-center gap-4 overflow-x-auto no-scrollbar scroll-smooth pl-4 md:pl-12 pr-4 md:pr-12 py-1 w-full touch-pan-x"
        >
          {displayedCategories.map((category) => {
            const isSelected = selectedCategory === category.label;

            return (
              <button
                key={category.label}
                aria-pressed={isSelected}
                onClick={() => handleChipClick(category.label)}
                className={cn(
                  "relative h-9 px-4 inline-flex items-center justify-center rounded-xl border-none text-[13px] font-semibold transition-[background-color,color,box-shadow,transform] duration-200 whitespace-nowrap shrink-0 cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400",
                  // Selected chip sits above neighbours so the shared pill
                  // slides over them instead of hiding behind their white bg.
                  isSelected ? "z-10 text-white" : "z-0",
                  !isSelected &&
                    "bg-white text-black shadow-md shadow-neutral-400/30 ring-1 ring-black/5 hover:bg-neutral-100",
                )}
              >
                {isSelected && (
                  <motion.div
                    data-testid="category-pill"
                    layoutId="category-pill"
                    transition={pillTransition}
                    className={cn(
                      "absolute inset-0 rounded-xl shadow-lg shadow-neutral-400/40 ring-1 ring-black/10 transition-colors duration-300",
                      category.label === "ALL" ? "bg-black" : "bg-[#17294F]",
                    )}
                  />
                )}
                <motion.span layout="position" className="relative z-10">
                  {category.label}
                </motion.span>
              </button>
            );
          })}
          {/* End Spacer to guarantee the rightmost items can be scrolled into view without clipping */}
          <div className="w-4 md:w-12 h-1 shrink-0" aria-hidden="true" />
        </div>
      </LayoutGroup>
    </div>
  );
}
