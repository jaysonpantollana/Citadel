// @context: Roommate profile card — used in carousels
// @purpose: Displays roommate avatar, name, age, gender, university, location, tags, budget; action button
// @behavior: Click opens profile modal via onProfileClick; hover lift animation via motion
// @dependencies: Roommate type, lucide-react, motion
// @code-template: Pattern for new card components: forward props + onClick; use motion for lift animation

import React from "react";
import { MapPin, GraduationCap } from "lucide-react";
import { Roommate } from "../types";

interface RoommateCardProps {
  roommate: Roommate;
  onProfileClick: (roommate: Roommate) => void;
  actionLabel?: string;
  onAuthRequired?: () => void;
}

export default React.memo(function RoommateCard({
  roommate,
  onProfileClick,
  actionLabel = "Apply as Roommate",
  onAuthRequired,
}: RoommateCardProps) {
  return (
    <div
      onClick={() => onProfileClick(roommate)}
      className="bg-white rounded-[24px] p-6 md:p-7 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-[transform,box-shadow] duration-300 border border-black/[0.06] flex flex-col h-full cursor-pointer"
    >
      {/* Header with Avatar and Basic Info */}
      <div className="flex flex-row items-start text-left gap-4 mb-5">
        <div className="w-16 h-16 rounded-full overflow-hidden bg-neutral-100 flex-shrink-0 border-4 border-[#F0F2F5] shadow-inner">
          {roommate.image ? (
            <img
              src={roommate.image}
              alt={roommate.name}
              loading="lazy"
              decoding="async"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="w-full h-full flex items-center justify-center text-xl font-bold text-[#17294F]">
              {roommate.name.charAt(0).toUpperCase()}
            </span>
          )}
        </div>
        <div className="flex-1 min-w-0 pt-1">
          <h3 className="font-roboto font-bold text-lg text-neutral-900 leading-tight mb-1 tracking-tight truncate">
            {roommate.name}
          </h3>
          <div className="flex flex-col gap-1">
            {[roommate.university, roommate.age ? `${roommate.age}yrs` : "", roommate.gender === "Other" ? "" : roommate.gender]
              .filter(Boolean).length > 0 && (
              <div className="flex items-center gap-1.5 text-neutral-600 font-medium text-xs">
                <GraduationCap size={14} className="text-[#17294F]" />
                <span className="truncate">
                  {[roommate.university, roommate.age ? `${roommate.age}yrs` : "", roommate.gender === "Other" ? "" : roommate.gender]
                    .filter(Boolean)
                    .join(" | ")}
                </span>
              </div>
            )}
            {roommate.location && (
              <div className="flex items-center gap-1.5 text-neutral-500 font-medium text-[11px]">
                <MapPin size={10} className="text-red-500" />
                <span className="truncate">{roommate.location}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bio Section */}
      {roommate.bio && (
        <div className="mb-5 flex-grow">
          <p className="text-neutral-700 text-sm leading-relaxed font-medium font-roboto italic opacity-90 line-clamp-3">
            "{roommate.bio}"
          </p>
        </div>
      )}

      {/* Tags Section */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        {roommate.tags.map((tag, idx) => (
          <span
            key={idx}
            className="px-3 py-1.5 sm:px-4 sm:py-2 bg-black/[0.04] text-neutral-800 rounded-full text-[11px] sm:text-[13px] font-medium border border-black/[0.08] tracking-tight cursor-default whitespace-nowrap"
          >
            {tag}
          </span>
        ))}
      </div>

      {/* Footer / Budget & Place */}
      {(roommate.preferredPlace || roommate.budgetRange) && (
        <div className="pt-5 border-t border-neutral-100 flex flex-col gap-1 mb-6">
          {roommate.preferredPlace && (
            <span className="text-xs font-semibold text-neutral-900 truncate">
              {roommate.preferredPlace}
            </span>
          )}
          {roommate.budgetRange && (
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-bold tracking-tight text-neutral-900">
                {roommate.budgetRange}
              </span>
              <span className="text-[11px] font-medium text-neutral-400">
                /monthly
              </span>
            </div>
          )}
        </div>
      )}

      {/* Action Button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onAuthRequired?.();
        }}
        className="w-full min-h-11 py-3 bg-[#17294F] text-white rounded-full font-semibold text-sm transition-transform active:scale-[0.98] shadow-card"
      >
        {actionLabel}
      </button>
    </div>
  );
});
