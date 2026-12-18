// @context: Listing filtering hook — client-side filter and sort
// @purpose: useMemo-based filter pipeline: category → price range → min rating → search query → sort
// @behavior: Returns filtered/sorted copy of listings array (never mutates original)
// @dependencies: Listing type, react (useMemo)

import { useMemo } from "react";
import { Listing, FilterState } from "../types";
import { BUDGET_RANGES } from "../lib/constants";

export function useListingsFilter(
  listings: Listing[],
  filters: FilterState,
  searchQuery?: string,
  selectedCategory?: string,
) {
  return useMemo(() => {
    let result = listings ? [...listings] : [];

    if (selectedCategory && selectedCategory !== "ALL") {
      result = result.filter((l) => l.category === selectedCategory);
    }

    result = result.filter(
      (l) => l.price >= filters.minPrice && l.price <= filters.maxPrice,
    );

    result = result.filter((l) => l.rating >= filters.minRating);

    if (searchQuery?.trim()) {
      const normalized = searchQuery.toLowerCase().trim();
      const matchedRange = BUDGET_RANGES.find((range) =>
        normalized.includes(range.label.toLowerCase()),
      );
      const remainingQuery = matchedRange
        ? normalized.replace(matchedRange.label.toLowerCase(), "").trim()
        : normalized;

      if (matchedRange) {
        result = result.filter(
          (l) => l.price >= matchedRange.min && l.price < matchedRange.max,
        );
      }

      if (remainingQuery) {
        result = result.filter(
          (l) =>
            l.title.toLowerCase().includes(remainingQuery) ||
            l.description.toLowerCase().includes(remainingQuery) ||
            l.location.toLowerCase().includes(remainingQuery) ||
            l.category.toLowerCase().includes(remainingQuery) ||
            l.price.toString().includes(remainingQuery),
        );
      }
    }

    switch (filters.sortBy) {
      case "price-low":
        result.sort((a, b) => a.price - b.price);
        break;
      case "price-high":
        result.sort((a, b) => b.price - a.price);
        break;
      case "rating":
        result.sort((a, b) => b.rating - a.rating);
        break;
    }

    return result;
  }, [listings, filters, searchQuery, selectedCategory]);
}
