// @context: MapTiler map display — interactive map component
// @purpose: Renders a single-location MapTiler map with marker; lazy-loaded on demand
// @behavior: Map loads when shouldLoadMap is true (or loadImmediately prop); shows marker at lat/lng
// @behavior: When API key missing, shows fallback message with "Get a free key" link
// @behavior: Handles missing style images via styleimagemissing event (silently adds transparent pixel)
// @side-effects: MapTiler SDK initialization; DOM marker creation
// @dependencies: @maptiler/sdk, lucide-react
// @known-issues: apiKey not included in useEffect deps (stale closure if key changes); silent error handling for style images

import React, { useEffect, useRef, useState } from "react";
// Type-only import (erased at build): the SDK itself is loaded lazily via
// dynamic import in the mount effect, keeping the ~1.3MB chunk out of any
// bundle that doesn't render a map.
import type { Map as MapTilerMap } from "@maptiler/sdk";
import "@maptiler/sdk/dist/maptiler-sdk.css";

interface MapTilerViewProps {
  lat: number;
  lng: number;
  title: string;
  loadImmediately?: boolean;
  hideControls?: boolean;
}

const MapTilerView: React.FC<MapTilerViewProps> = ({
  lat,
  lng,
  title,
  loadImmediately = false,
  hideControls = false,
}) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<MapTilerMap | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const apiKey = import.meta.env.VITE_MAPTILER_API_KEY || "";
  const [shouldLoadMap] = useState(loadImmediately || !!apiKey);

  useEffect(() => {
    if (!shouldLoadMap) return;
    if (map.current) return;

    // Silent missing-key guard: the preview placeholder below already
    // explains the missing key, so don't warn — and don't download the
    // SDK chunk at all when there is no key to initialise it with.
    if (!apiKey) return;

    let cancelled = false;

    (async () => {
      try {
        const { Map, Marker, MapStyle, config, setWorkerUrl } =
          await import("@maptiler/sdk");
        if (cancelled || map.current || !mapContainer.current) return;

        // Self-hosted worker from public/ (see useMapsMap) — before `new Map`.
        setWorkerUrl("/maplibre-gl-worker.mjs");
        config.apiKey = apiKey;

        map.current = new Map({
          container: mapContainer.current,
          style: MapStyle.STREETS,
          center: [lng, lat],
          zoom: 14,
          navigationControl: false,
          geolocateControl: false,
          fadeDuration: 0,
        });

        map.current.on("load", () => setMapLoaded(true));

        // Intercept and resolve missing style images to suppress MapTiler road/space warnings in console
        map.current.on("styleimagemissing", (e: { id?: string }) => {
          try {
            if (e && e.id && map.current) {
              const width = 1;
              const height = 1;
              const data = new Uint8Array([0, 0, 0, 0]);
              map.current.addImage(e.id, { width, height, data });
            }
          } catch {
            // ignore any errors adding dummy fallback
          }
        });

        // Create a custom DOM element for the Google Maps-style red pin
        const el = document.createElement("div");
        el.className = "custom-marker";
        el.innerHTML = `
        <div class="marker-pin" style="
          transition: transform 0.15s ease-out;
          transform-origin: center bottom;
          filter: drop-shadow(0 0 2px rgba(0,0,0,0.2)) drop-shadow(0 0 8px rgba(0,0,0,0.3));
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <svg width="26" height="34" viewBox="0 0 26 34" fill="none">
            <path d="M13 0C5.8 0 0 5.8 0 13c0 2.5 1 4.8 2.6 6.5L13 34l10.4-14.5C24 17.8 25 15.5 25 13 25 5.8 20.2 0 13 0z" fill="#ff3b30"/>
            <circle cx="13" cy="11.5" r="4.25" fill="#fff"/>
          </svg>
        </div>
      `;

        const marker = new Marker({ element: el, anchor: "bottom" }).setLngLat([
          lng,
          lat,
        ]);
        map.current?.addMarker(marker);

        // Scale marker with zoom level
        const markerInner = el.querySelector(".marker-pin") as HTMLElement;
        const updateMarkerScale = () => {
          if (!map.current) return;
          const zoom = map.current.getZoom();
          const scale = Math.pow(1.25, zoom - 14);
          markerInner.style.transform = `scale(${Math.min(Math.max(scale, 0.3), 3)})`;
        };
        map.current.on("zoom", updateMarkerScale);
        map.current.on("load", updateMarkerScale);
        updateMarkerScale();
      } catch {
        // Silent: preview placeholder stays visible; no console noise.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [lat, lng, title, apiKey, shouldLoadMap]);

  useEffect(() => {
    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, []);

  const handleZoomIn = () => map.current?.zoomIn();
  const handleZoomOut = () => map.current?.zoomOut();

  useEffect(() => {
    if (!mapContainer.current) return;
    const ctrlContainers = mapContainer.current.querySelectorAll(
      ".maplibregl-ctrl-top-right, .maplibregl-ctrl-bottom-right, .maplibregl-ctrl-top-left, .maplibregl-ctrl-bottom-left",
    );
    ctrlContainers.forEach((el) => {
      (el as HTMLElement).style.display = hideControls ? "none" : "";
    });
  }, [hideControls]);

  return (
    <div className="relative w-full h-full rounded-3xl overflow-hidden ring-1 ring-black/6 bg-grouped flex items-center justify-center">
      {/* Custom Map Controls - Bottom Right Container style */}
      {!hideControls && (
        <div className="absolute bottom-4 right-4 z-20">
          {/* Zoom Stack */}
          <div className="apple-glass flex flex-col rounded-[14px] shadow-[0_0_2px_rgb(0_0_0/0.08),0_0_24px_rgb(0_0_0/0.10)] ring-1 ring-black/6 overflow-hidden divide-y divide-black/6">
            <button
              type="button"
              aria-label="Zoom in"
              onClick={handleZoomIn}
              className="w-9 h-9 flex items-center justify-center text-label transition hover:bg-black/4 active:scale-95 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#17294F]"
            >
              <svg
                className="w-4 h-4"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </button>
            <button
              type="button"
              aria-label="Zoom out"
              onClick={handleZoomOut}
              className="w-9 h-9 flex items-center justify-center text-label transition hover:bg-black/4 active:scale-95 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#17294F]"
            >
              <svg
                className="w-4 h-4"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </button>
          </div>
        </div>
      )}
      {(!apiKey || !shouldLoadMap) && (
        <>
          {/* Preview placeholder shown when the live map is unavailable */}
          <div className="absolute inset-0 z-0 bg-neutral-100" />

          {/* Floating Badge */}
          <div className="absolute top-6 left-6 z-50">
            <div className="bg-white/90 backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-xl border border-white/20 flex items-center gap-3">
              <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
              <div className="flex flex-col">
                <span className="text-[9px] font-black text-[#17294F] uppercase tracking-widest leading-none mb-0.5">
                  Preview Mode
                </span>
                <span className="text-[8px] font-bold text-neutral-400 uppercase tracking-wider leading-none">
                  {!apiKey ? "Add API Key for live maps" : "Map loading paused"}
                </span>
              </div>
            </div>
          </div>

          {/* Fallback Marker (Only visible when live map is not active) */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 translate-y-[-60%] pointer-events-none z-10 flex flex-col items-center">
            <div className="w-16 h-16 bg-[#17294F]/10 rounded-full animate-ping absolute top-0" />
            <div className="relative z-20">
              <svg
                width="26"
                height="34"
                viewBox="0 0 26 34"
                fill="none"
                className="filter drop-shadow-[0_0_3px_rgba(0,0,0,0.08),0_0_24px_rgba(0,0,0,0.12)]"
              >
                <path
                  d="M13 0C5.8 0 0 5.8 0 13c0 2.5 1 4.8 2.6 6.5L13 34l10.4-14.5C24 17.8 25 15.5 25 13 25 5.8 20.2 0 13 0z"
                  fill="#ff3b30"
                />
                <circle cx="13" cy="11.5" r="4.25" fill="#fff" />
              </svg>
            </div>
          </div>
        </>
      )}

      {!!apiKey && shouldLoadMap && !mapLoaded && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-neutral-50 backdrop-blur-md">
          <div className="flex flex-col items-center gap-4">
            <div className="w-8 h-8 border-[3px] border-black/8 border-t-[#17294F] rounded-full animate-spin" />
            <span className="text-[13px] font-medium text-label-2 animate-pulse">
              Loading map…
            </span>
          </div>
        </div>
      )}
      <div ref={mapContainer} className="w-full h-full relative z-0" />
    </div>
  );
};

export default MapTilerView;
