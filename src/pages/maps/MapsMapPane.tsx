import type { RefObject } from "react";
import { MapPin, Minus, Plus } from "lucide-react";
import { MapsMapSkeleton } from "../../components/skeleton/MapsSkeleton";

interface MapsMapPaneProps {
  apiKey: string;
  loading: boolean;
  mapContainerRef: RefObject<HTMLDivElement | null>;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

/** Right-hand map pane: missing-key fallback, live map container, zoom controls. */
export function MapsMapPane({
  apiKey,
  loading,
  mapContainerRef,
  onZoomIn,
  onZoomOut,
}: MapsMapPaneProps) {
  return (
    <div className="flex-1 h-full relative">
      {!apiKey && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-neutral-50">
          <div className="relative z-20 flex flex-col items-center gap-4 px-6 text-center">
            <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center">
              <MapPin size={32} className="text-amber-600" />
            </div>
            <h3 className="font-display text-xl leading-tight tracking-[-0.02em] font-bold text-label">
              Map unavailable
            </h3>
            <p className="text-[15px] leading-relaxed text-label-2 max-w-xs">
              Add your MapTiler API key to{" "}
              <code className="bg-neutral-200 px-1.5 py-0.5 rounded text-xs font-mono">
                .env
              </code>{" "}
              to enable the live map.
            </p>
            <a
              href="https://cloud.maptiler.com/account/keys/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 px-5 py-2.5 bg-[#17294F] text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-[#17294F]"
            >
              Get a free key
            </a>
          </div>
        </div>
      )}
      <div ref={mapContainerRef} className="w-full h-full" />
      {loading && apiKey && <MapsMapSkeleton />}

      <div className="hidden md:flex absolute bottom-8 right-8 z-10">
        <div className="apple-glass flex flex-col rounded-[14px] shadow-[0_0_2px_rgb(0_0_0/0.08),0_0_24px_rgb(0_0_0/0.10)] ring-1 ring-black/6 overflow-hidden divide-y divide-black/6">
          <button
            type="button"
            aria-label="Zoom in"
            className="w-11 h-11 flex items-center justify-center text-label transition hover:bg-black/4 active:scale-95 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#17294F]"
            onClick={onZoomIn}
          >
            <Plus size={18} />
          </button>
          <button
            type="button"
            aria-label="Zoom out"
            className="w-11 h-11 flex items-center justify-center text-label transition hover:bg-black/4 active:scale-95 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#17294F]"
            onClick={onZoomOut}
          >
            <Minus size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
