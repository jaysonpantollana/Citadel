import { useCallback, useEffect, useRef } from "react";
import type {
  Map as MapTilerMap,
  Marker as MapTilerMarker,
  Popup as MapTilerPopup,
} from "@maptiler/sdk";
import "@maptiler/sdk/dist/maptiler-sdk.css";
import type { Listing } from "../../types";
import { MAP_CENTER, MAP_ZOOM } from "./constants";
import { buildMarkerElement, buildPopupHtml } from "./popupContent";
import type { MapsListing } from "./types";

type MapTilerSdk = typeof import("@maptiler/sdk");

interface UseMapsMapOptions {
  apiKey: string;
  listings: MapsListing[];
  selectedListing: string | null;
  isSidebarCollapsed: boolean;
  onSelectListing: (id: string) => void;
  onClearSelection: () => void;
  onOpenListing: (id: string) => void;
}

/**
 * MapTiler lifecycle for the Maps page: the SDK is loaded with a dynamic
 * import inside the init effect, so the ~1.3MB chunk is fetched only when
 * a map key is present and this page mounts — never in the initial bundle.
 * Types come from type-only imports (erased at build time).
 * Init failures are swallowed silently; the page already renders a
 * "Map unavailable" fallback when the API key is missing.
 */
export function useMapsMap({
  apiKey,
  listings,
  selectedListing,
  isSidebarCollapsed,
  onSelectListing,
  onClearSelection,
  onOpenListing,
}: UseMapsMapOptions) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapTilerMap | null>(null);
  const markersRef = useRef<Record<string, MapTilerMarker>>({});
  const popupsRef = useRef<Record<string, MapTilerPopup>>({});
  const sdkRef = useRef<MapTilerSdk | null>(null);
  const wheelCleanupRef = useRef<(() => void) | null>(null);

  const selectedListingRef = useRef(selectedListing);
  useEffect(() => {
    selectedListingRef.current = selectedListing;
  }, [selectedListing]);

  const callbacksRef = useRef({
    onSelectListing,
    onClearSelection,
    onOpenListing,
  });
  useEffect(() => {
    callbacksRef.current = { onSelectListing, onClearSelection, onOpenListing };
  });

  const scrollToListing = useCallback((listingId: string) => {
    const el = document.getElementById(`listing-${listingId}`);
    const container = sidebarRef.current;
    if (el && container) {
      let offsetTop = 0;
      let current: HTMLElement | null = el;
      while (current && current !== container) {
        offsetTop += current.offsetTop;
        current = current.offsetParent as HTMLElement;
      }
      const elHeight = el.offsetHeight;
      const containerHeight = container.clientHeight;
      container.scrollTo({
        top: offsetTop - containerHeight / 2 + elHeight / 2,
        behavior: "smooth",
      });
    }
  }, []);

  // Pin/card click: zoom in to level 15 (never zoom back out) toward the listing.
  const flyToListing = useCallback((listing: Listing) => {
    if (mapRef.current && listing.lat != null && listing.lng != null) {
      const currentZoom = mapRef.current.getZoom() ?? MAP_ZOOM;
      mapRef.current.flyTo({
        center: [listing.lng, listing.lat],
        zoom: currentZoom < 15 ? 15 : currentZoom,
        duration: 1200,
      });
    }
  }, []);

  const updateMarkers = useCallback(() => {
    const map = mapRef.current;
    const sdk = sdkRef.current;
    if (!map || !sdk) return;

    // Remove existing markers and popups
    Object.values(markersRef.current).forEach((marker) => marker.remove());
    Object.values(popupsRef.current).forEach((popup) => popup.remove());
    markersRef.current = {};
    popupsRef.current = {};

    listings.forEach((listing) => {
      if (listing.lat && listing.lng) {
        const el = buildMarkerElement(listing);

        const marker = new sdk.Marker({
          element: el,
          anchor: "bottom",
        }).setLngLat([listing.lng, listing.lat]);
        map.addMarker(marker);

        const popup = new sdk.Popup({
          closeButton: false,
          closeOnClick: false,
          anchor: "bottom",
          offset: 40,
          className: "listing-thumbnail-popup",
        }).setHTML(buildPopupHtml(listing));

        popupsRef.current[listing.id] = popup;

        // Clicking the preview (or an already-selected pin) opens the listing.
        const openListing = () =>
          callbacksRef.current.onOpenListing(listing.id);
        const handlePopupActivate = (e: Event) => {
          e.stopPropagation();
          openListing();
        };
        // Popup content DOM is (re)created on open, so attach handlers
        // there — setup-time getElement() listeners miss the live nodes.
        // The dataset guard prevents duplicates across repeated opens.
        // Broken cover images hide via a capture-phase error listener
        // (no inline onerror — CSP script-src-attr would block it).
        const attachPopupHandlers = () => {
          const popupEl = popup.getElement();
          if (!popupEl || popupEl.dataset.handlersAttached === "true") return;
          popupEl.dataset.handlersAttached = "true";
          popupEl.addEventListener("click", handlePopupActivate);
          popupEl.addEventListener("keydown", (e: KeyboardEvent) => {
            if (e.key === "Enter" || e.key === " ") handlePopupActivate(e);
          });
          popupEl.addEventListener(
            "error",
            (e) => {
              const target = e.target as HTMLElement | null;
              if (target?.tagName === "IMG") target.style.display = "none";
            },
            true,
          );
          const popupImg = popupEl.querySelector("img");
          if (popupImg?.complete && popupImg.naturalWidth === 0) {
            popupImg.style.display = "none";
          }
        };
        popup.on("open", attachPopupHandlers);
        attachPopupHandlers();

        el.addEventListener("click", () => {
          if (selectedListingRef.current === listing.id) {
            openListing();
            return;
          }
          callbacksRef.current.onSelectListing(listing.id);
          scrollToListing(listing.id);
          flyToListing(listing);
        });
        el.addEventListener("keydown", (e: KeyboardEvent) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            el.click();
          }
        });

        markersRef.current[listing.id] = marker;
      }
    });
  }, [listings, scrollToListing, flyToListing]);

  const updateMarkersRef = useRef(updateMarkers);
  useEffect(() => {
    updateMarkersRef.current = updateMarkers;
  }, [updateMarkers]);

  useEffect(() => {
    updateMarkers();
  }, [updateMarkers]);

  useEffect(() => {
    if (mapRef.current || !apiKey) return;

    let cancelled = false;

    (async () => {
      try {
        const sdk = await import("@maptiler/sdk");
        // Self-host the MapLibre worker from public/ (vendored verbatim
        // from maplibre-gl@6.11.2 — the version @maptiler/sdk 5 pins;
        // re-copy both files on upgrade) so CSP script-src 'self'
        // allows it. The SDK's ?worker&url helper crashes Vite's
        // Windows dep-scan in dev, and a plain ?url import breaks in
        // prod (the worker's ./maplibre-gl-shared.mjs import is not
        // copied). Must run before `new Map`.
        sdk.setWorkerUrl("/maplibre-gl-worker.mjs");
        if (cancelled || mapRef.current || !mapContainerRef.current) return;
        sdkRef.current = sdk;

        sdk.config.apiKey = apiKey;

        const map = new sdk.Map({
          container: mapContainerRef.current,
          style: sdk.MapStyle.STREETS,
          center: MAP_CENTER,
          zoom: MAP_ZOOM,
          pitch: 50,
          bearing: -5,
          maxPitch: 60,
          navigationControl: false,
          geolocateControl: false,
          fadeDuration: 0,
        });
        mapRef.current = map;

        map.on("styleimagemissing", (e: { id?: string }) => {
          try {
            if (e && e.id) {
              const data = new Uint8Array([0, 0, 0, 0]);
              map.addImage(e.id, { width: 1, height: 1, data });
            }
          } catch {
            // ignore
          }
        });

        map.on("load", () => {
          updateMarkersRef.current();
        });

        map.on(
          "click",
          (e: { originalEvent?: { target?: EventTarget | null } }) => {
            const target = e.originalEvent?.target;
            if (
              !(target instanceof Element) ||
              !target.closest(".custom-marker")
            ) {
              callbacksRef.current.onClearSelection();
            }
          },
        );

        const container = mapContainerRef.current;
        const handleWheel = () => {
          if (selectedListingRef.current) {
            Object.values(popupsRef.current).forEach((p) => p.remove());
            callbacksRef.current.onClearSelection();
          }
        };
        container?.addEventListener("wheel", handleWheel, { passive: true });
        wheelCleanupRef.current = () =>
          container?.removeEventListener("wheel", handleWheel);
      } catch {
        // Silent: no live map; the missing-key fallback in the page covers
        // the no-key case and an empty pane is preferable to a console error.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [apiKey]);

  useEffect(() => {
    if (selectedListing) {
      requestAnimationFrame(() => scrollToListing(selectedListing));
    }
  }, [selectedListing, scrollToListing]);

  useEffect(() => {
    // If map exists, we need to tell it to resize when sidebar collapses/expands
    if (mapRef.current) {
      setTimeout(() => {
        mapRef.current?.resize();
      }, 305); // slightly more than the transition duration
    }
  }, [isSidebarCollapsed]);

  useEffect(() => {
    Object.entries(popupsRef.current).forEach(([id, popup]) => {
      const map = mapRef.current;
      if (id === selectedListing && map) {
        const listing = listings.find((l) => l.id === id);
        if (listing?.lat && listing?.lng) {
          popup.setLngLat([listing.lng, listing.lat]).addTo(map);
        }
      } else {
        popup.remove();
      }
    });
  }, [selectedListing, listings]);

  useEffect(() => {
    return () => {
      wheelCleanupRef.current?.();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  const zoomIn = () => mapRef.current?.zoomIn();
  const zoomOut = () => mapRef.current?.zoomOut();

  return {
    mapContainerRef,
    sidebarRef,
    flyToListing,
    scrollToListing,
    zoomIn,
    zoomOut,
  };
}
