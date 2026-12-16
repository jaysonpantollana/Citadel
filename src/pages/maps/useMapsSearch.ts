import { useEffect, useRef, useState } from "react";
import type { DropdownPosition, MapsDropdown } from "./types";

/**
 * Search query + location/budget dropdown state for the Maps header.
 * Extracted verbatim from Maps.tsx: click-outside closes the dropdown
 * (and any active search), selecting a location/budget composes the
 * search query from the other selected filter.
 */
export function useMapsSearch() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [selectedBudget, setSelectedBudget] = useState<string | null>(null);
  const [activeDropdown, setActiveDropdown] = useState<MapsDropdown | null>(
    null,
  );
  const [dropdownPosition, setDropdownPosition] =
    useState<DropdownPosition | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const locationTriggerRef = useRef<HTMLDivElement>(null);
  const budgetTriggerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: PointerEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setActiveDropdown(null);
        setDropdownPosition(null);
        setIsSearchActive(false);
      }
    }
    document.addEventListener("pointerdown", handleClickOutside);
    return () =>
      document.removeEventListener("pointerdown", handleClickOutside);
  }, []);

  const toggleDropdown = (dropdown: MapsDropdown) => {
    if (activeDropdown === dropdown) {
      setActiveDropdown(null);
      setDropdownPosition(null);
    } else {
      const triggerRef =
        dropdown === "location" ? locationTriggerRef : budgetTriggerRef;
      if (triggerRef.current && dropdownRef.current) {
        const triggerRect = triggerRef.current.getBoundingClientRect();
        const panelWidth = triggerRect.width;
        setDropdownPosition({
          top: triggerRect.bottom + 8,
          left: Math.min(
            Math.max(triggerRect.left, 12),
            window.innerWidth - panelWidth - 12,
          ),
          width: panelWidth,
        });
      }
      setActiveDropdown(dropdown);
    }
  };

  const selectLocation = (loc: string) => {
    setSelectedLocation(loc);
    setSearchQuery([loc, selectedBudget].filter(Boolean).join(" "));
    setActiveDropdown(null);
    setDropdownPosition(null);
  };

  const selectBudget = (label: string) => {
    setSelectedBudget(label);
    setSearchQuery([selectedLocation, label].filter(Boolean).join(" "));
    setActiveDropdown(null);
    setDropdownPosition(null);
  };

  return {
    searchQuery,
    setSearchQuery,
    isSearchActive,
    setIsSearchActive,
    selectedLocation,
    selectedBudget,
    activeDropdown,
    dropdownPosition,
    dropdownRef,
    locationTriggerRef,
    budgetTriggerRef,
    toggleDropdown,
    selectLocation,
    selectBudget,
  };
}
