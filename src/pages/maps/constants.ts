import type { FilterState } from "../../types";

/** Fixed filter window for the Maps page (previously rebuilt every render). */
export const MAPS_FILTERS: FilterState = {
  minPrice: 0,
  maxPrice: 50000,
  sortBy: "relevance",
  minRating: 0,
};

/** Default Iligan City map center [lng, lat] and zoom. */
export const MAP_CENTER: [number, number] = [124.25, 8.235];
export const MAP_ZOOM = 12.8;
