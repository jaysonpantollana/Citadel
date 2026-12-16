import type { Listing } from "../../types";

/** Listing with resolved pin coordinates (see coordsForListing fallback). */
export type MapsListing = Listing & { lat: number; lng: number };

export type MapsDropdown = "location" | "budget" | "general";

export interface DropdownPosition {
  top: number;
  left: number;
  width: number;
}
