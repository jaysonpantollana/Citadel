import { Heart } from "lucide-react";
import { cn } from "../../lib/utils";

// One Save button style for the mobile photo and desktop gallery instances.
const saveButtonClass =
  "absolute bottom-4 right-4 z-20 flex min-h-11 items-center gap-2 rounded-xl bg-white/95 px-5 py-3 shadow-lg backdrop-blur-sm transition-[background-color,transform] duration-150 ease-out hover:bg-white active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17294F] focus-visible:ring-offset-2";

export interface ListingGalleryProps {
  images: string[];
  title: string;
  currentIndex: number;
  isSaved: boolean;
  onToggleSave: () => void;
  onOpenGallery: (index?: number) => void;
  onIndexChange: (index: number) => void;
}

export function MobileGallery({
  images,
  title,
  currentIndex,
  isSaved,
  onToggleSave,
  onOpenGallery: openGallery,
  onIndexChange,
}: ListingGalleryProps) {
  return (
    <>
      {/* Mobile Header Image */}
      <div className="md:hidden relative h-[55vh] w-full bg-neutral-100">
        <div
          className="w-full h-full flex overflow-x-auto snap-x snap-mandatory no-scrollbar"
          onScroll={(e) => {
            const scrollLeft = e.currentTarget.scrollLeft;
            const width = e.currentTarget.clientWidth;
            const newIndex = Math.round(scrollLeft / width);
            if (newIndex !== currentIndex) {
              onIndexChange(newIndex);
            }
          }}
        >
          {images.length === 0 && (
            <div className="w-full h-full flex items-center justify-center text-neutral-400 font-medium">
              No photos
            </div>
          )}
          {images.map((img, idx) => (
            <div
              key={idx}
              className="w-full h-full shrink-0 snap-center relative"
            >
              <img
                src={img}
                className="w-full h-full object-cover cursor-zoom-in"
                alt={`${title} - ${idx + 1}`}
                loading={idx === 0 ? "eager" : "lazy"}
                decoding="async"
                referrerPolicy="no-referrer"
                onClick={() => openGallery(idx)}
              />
              <div className="absolute inset-0 bg-linear-to-b from-black/20 via-transparent to-black/10 pointer-events-none" />
            </div>
          ))}
        </div>

        {/* Mobile Image Indicator */}
        {images.length > 0 && (
          <div className="absolute bottom-20 right-6 z-20 pointer-events-none">
            <div className="bg-black/70 backdrop-blur-md text-white px-3 py-1 rounded-md text-[10px] font-black tracking-widest uppercase shadow-sm">
              {currentIndex + 1} / {images.length}
            </div>
          </div>
        )}

        {/* Save Button - Mobile */}
        <button
          onClick={onToggleSave}
          className={saveButtonClass}
          aria-pressed={isSaved}
          aria-label={isSaved ? "Remove from wishlist" : "Save to wishlist"}
        >
          <Heart
            size={24}
            className={cn(
              isSaved ? "fill-[#FF385C] text-[#FF385C]" : "text-neutral-900",
            )}
          />
          <span className="text-[15px] font-semibold leading-none">
            {isSaved ? "Saved" : "Save"}
          </span>
        </button>
      </div>
    </>
  );
}

export function DesktopGallery({
  images,
  title,
  isSaved,
  onToggleSave,
  onOpenGallery: openGallery,
}: Omit<ListingGalleryProps, "currentIndex" | "onIndexChange">) {
  return (
    <>
      {/* Desktop Gallery Grid */}
      <div className="hidden md:block relative group mb-8">
        <div className="grid grid-cols-1 md:grid-cols-4 md:grid-rows-2 gap-2 h-64 md:h-100 lg:h-125 rounded-2xl overflow-hidden shadow-sm">
          {/* Main Big Image */}
          <div
            onClick={() => openGallery(0)}
            className="md:col-span-2 md:row-span-2 relative overflow-hidden bg-neutral-100 cursor-zoom-in"
          >
            {images[0] ? (
              <img
                src={images[0]}
                className="w-full h-full object-cover"
                alt={`${title} - main`}
                decoding="async"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-neutral-400 font-medium">
                No photos
              </div>
            )}
          </div>

          {/* Smaller Images */}
          {images.slice(1, 5).map((img, idx) => (
            <div
              key={idx}
              onClick={() => openGallery(idx + 1)}
              className="hidden md:block relative overflow-hidden bg-neutral-100 cursor-zoom-in group-first:opacity-100"
            >
              <img
                src={img}
                className="w-full h-full object-cover"
                alt={`${title} - gallery ${idx + 1}`}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
              />
            </div>
          ))}
        </div>

        {/* Save Button - Desktop */}
        <button
          onClick={onToggleSave}
          className={saveButtonClass}
          aria-pressed={isSaved}
          aria-label={isSaved ? "Remove from wishlist" : "Save to wishlist"}
        >
          <Heart
            size={24}
            className={cn(
              isSaved ? "fill-[#FF385C] text-[#FF385C]" : "text-neutral-900",
            )}
          />
          <span className="text-[15px] font-semibold leading-none">
            {isSaved ? "Saved" : "Save"}
          </span>
        </button>
      </div>
    </>
  );
}
