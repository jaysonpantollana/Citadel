// @context: Horizontal scrollable category selector
// @purpose: Displays category chips in a horizontal scroll list with a sliding selected pill
// @behavior: Categories randomize once on mount (except "ALL" which stays first) and never reorder on click —
//            reordering teleported chips (selected and neighbours) and broke the pill animation target
// @behavior: Clicking a category sets it as selected; scrollable with dot indicators
// @side-effects: Math.random during mount shuffle
// @dependencies: framer-motion (shared pill), lucide-react (dynamic icon), CATEGORIES taxonomy, cn utility
// @known-issues: Math.random() during render (seed not stable — will re-randomize on re-render)

import React, { useState, useEffect } from "react";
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

  const [randomOrder, setRandomOrder] = useState<Category[]>([]);

  useEffect(() => {
    const allCat = CATEGORIES.find((c) => c.label === "ALL")!;
    const restCats = CATEGORIES.filter((c) => c.label !== "ALL");
    const shuffled = restCats.sort(() => Math.random() - 0.5);
    setRandomOrder([allCat, ...shuffled]);
  }, []);

  const handleChipClick = (label: string) => {
    onSelect(label);
  };

  // Stable for the whole session: ALL first, rest in mount-shuffled order.
  // Never re-sorted on click — any reorder teleports chips (the clicked
  // one and, on deselect, the previously selected one), which makes
  // neighbouring chips appear to switch and sends the pill off-screen.
  const displayedCategories =
    randomOrder.length === 0 ? CATEGORIES : randomOrder;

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
        className="absolute left-0 top-1/2 -translate-y-1/2 z-20 size-11 items-center justify-center rounded-xl border border-black/25 bg-white text-black shadow-sm transition-[background-color,border-color,transform] duration-150 hover:border-black/40 hover:bg-neutral-50 active:scale-95 hidden md:flex"
        aria-label="Scroll left"
      >
        <Icons.ChevronLeft className="size-5 text-black" />
      </button>

      <button
        onClick={() => scroll("right")}
        className="absolute right-0 top-1/2 -translate-y-1/2 z-20 size-11 items-center justify-center rounded-xl border border-black/25 bg-white text-black shadow-sm transition-[background-color,border-color,transform] duration-150 hover:border-black/40 hover:bg-neutral-50 active:scale-95 hidden md:flex"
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
                  "relative min-h-11 h-11 px-4 inline-flex items-center justify-center rounded-xl border-none text-sm font-semibold transition-[background-color,color,box-shadow,transform] duration-200 whitespace-nowrap shrink-0 cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400",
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
