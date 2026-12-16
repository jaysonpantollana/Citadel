import {
  BadgeCheck,
  ChevronDown,
  FileText,
  Download,
  Star,
  Trash2,
  Users,
} from "lucide-react";
import type { Review, TenantInfo } from "../../types";

export function AboutSection({ description }: { description: string }) {
  return (
    <>
      <details name="listing-info" className="group border-b border-gray-100">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#17294F] [&::-webkit-details-marker]:hidden">
          <h3 className="text-[22px] font-medium leading-[1.15] tracking-[-0.015em] text-neutral-900">
            About this place
          </h3>
          <ChevronDown
            aria-hidden="true"
            className="shrink-0 text-neutral-500 transition-transform [details[open]_&]:rotate-180"
          />
        </summary>
        <p className="text-neutral-700 text-[17px] leading-[1.45] whitespace-pre-wrap pb-10">
          {description}
        </p>
      </details>
    </>
  );
}

export function TenantsStrip({ tenants }: { tenants: TenantInfo[] }) {
  if (tenants.length === 0) return null;
  return (
    <>
      <div className="py-10 border-b border-gray-100">
        <div className="flex items-center gap-2 mb-5">
          <Users size={18} className="text-neutral-600" />
          <h3 className="text-[13px] font-semibold leading-[1.3] text-neutral-500 uppercase tracking-[0.06em]">
            Tenants
          </h3>
        </div>
        <div className="flex items-center">
          {tenants.slice(0, 4).map((t, i) => (
            <div
              key={t.id}
              className="w-11 h-11 rounded-full bg-[#17294F]/10 flex items-center justify-center border-2 border-white shadow-sm overflow-hidden text-sm font-bold text-[#17294F]"
              style={{
                marginLeft: i > 0 ? "-10px" : "0",
                zIndex: 4 - i,
              }}
              title={t.name}
            >
              {t.image ? (
                <img
                  src={t.image}
                  alt={t.name}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              ) : (
                t.name.charAt(0).toUpperCase()
              )}
            </div>
          ))}
          {tenants.length > 4 && (
            <span
              className="w-11 h-11 rounded-full bg-[#4E4F50] text-white text-xs font-bold flex items-center justify-center border-2 border-white shadow-sm"
              style={{ marginLeft: "-10px", zIndex: 0 }}
            >
              +{tenants.length - 4}
            </span>
          )}
        </div>
      </div>
    </>
  );
}

export function AmenitiesSection({
  amenities,
  showAllAmenities,
  onToggleAmenities,
}: {
  amenities: string[];
  showAllAmenities: boolean;
  onToggleAmenities: () => void;
}) {
  return (
    <>
      <details name="listing-info" className="group border-b border-gray-100">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#17294F] [&::-webkit-details-marker]:hidden">
          <h3 className="text-[22px] font-medium leading-[1.15] tracking-[-0.015em] text-neutral-900">
            Amenities
          </h3>
          <ChevronDown
            aria-hidden="true"
            className="shrink-0 text-neutral-500 transition-transform [details[open]_&]:rotate-180"
          />
        </summary>
        {(!amenities || amenities.length === 0) && (
          <p className="text-[15px] leading-[1.4] text-neutral-500">
            No amenities listed for this property.
          </p>
        )}
        {amenities && amenities.length > 0 && (
          <>
            <div className="flex flex-wrap gap-4 mb-8">
              {amenities
                .slice(0, showAllAmenities ? amenities.length : 3)
                .map((amenity, idx) => (
                  <div
                    key={idx}
                    className="px-5 py-3.5 border border-neutral-200 rounded-xl"
                  >
                    <span className="text-[15px] font-medium leading-[1.3] text-neutral-800">
                      {amenity}
                    </span>
                  </div>
                ))}
              {!showAllAmenities && amenities.length > 3 && (
                <div className="px-5 py-3.5 border border-dashed border-neutral-300 rounded-xl">
                  <span className="text-[15px] font-medium leading-[1.3] text-neutral-800">
                    +{amenities.length - 3}
                  </span>
                </div>
              )}
            </div>
            {amenities.length > 3 && (
              <button
                onClick={onToggleAmenities}
                className="px-6 py-3 border-2 border-[#17294F] text-[#17294F] rounded-xl text-[15px] font-semibold leading-none hover:bg-[#17294F]/5 transition inline-block"
              >
                {showAllAmenities ? "Show less" : "Show more"}
              </button>
            )}
          </>
        )}
        <div className="pb-12" />
      </details>
    </>
  );
}

export function PreContractualSection({
  doc,
  onOpenDoc,
}: {
  doc?: string;
  onOpenDoc: () => void;
}) {
  return (
    <>
      <details name="listing-info" className="group border-b border-gray-100">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#17294F] [&::-webkit-details-marker]:hidden">
          <h3 className="text-[22px] font-medium leading-[1.15] tracking-[-0.015em] text-neutral-900">
            Pre-contractual Document
          </h3>
          <ChevronDown
            aria-hidden="true"
            className="shrink-0 text-neutral-500 transition-transform [details[open]_&]:rotate-180"
          />
        </summary>
        {doc ? (
          <>
            <p className="text-[15px] leading-[1.45] text-neutral-600 mb-6">
              Review the terms and conditions before you proceed with booking.
              This document outlines the house rules, payment schedules, and
              other important agreements.
            </p>

            <div
              className="flex items-center justify-between p-5 border border-neutral-200 rounded-2xl bg-neutral-100 transition-colors cursor-pointer"
              onClick={onOpenDoc}
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm border border-neutral-100 shrink-0">
                  <FileText size={24} className="text-[#17294F]" />
                </div>
                <div>
                  <h4 className="text-[17px] font-semibold leading-tight tracking-[-0.01em] text-neutral-900">
                    Standard Lease Agreement
                  </h4>
                  <p className="text-[13px] leading-[1.3] text-neutral-500 mt-0.5">
                    PDF
                  </p>
                </div>
              </div>
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-sm text-[#17294F] hover:bg-[#17294F] hover:text-white transition-colors border border-neutral-200">
                <Download size={18} />
              </div>
            </div>
          </>
        ) : (
          <p className="text-[15px] leading-[1.4] text-neutral-500">
            No pre-contractual document provided for this property.
          </p>
        )}
        <div className="pb-12" />
      </details>
    </>
  );
}

export function ReviewsSection({
  rating,
  reviews,
  showAllReviewsMobile,
  isLandlord,
  onSelectReview,
  onRequestDelete,
  onToggleShowAllReviews,
}: {
  rating: number;
  reviews: Review[];
  showAllReviewsMobile: boolean;
  isLandlord: boolean;
  onSelectReview: (review: Review) => void;
  onRequestDelete: (reviewId: string) => void;
  onToggleShowAllReviews: () => void;
}) {
  return (
    <>
      <details name="listing-info" className="group">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 pt-10 pb-8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#17294F] [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-3">
            <Star size={24} className="fill-amber-400 text-amber-400" />
            <h3 className="text-[22px] font-medium leading-[1.15] tracking-[-0.015em] text-neutral-900">
              {rating.toFixed(2)} · {reviews.length} reviews
            </h3>
          </span>
          <ChevronDown
            aria-hidden="true"
            className="shrink-0 text-neutral-500 transition-transform [details[open]_&]:rotate-180"
          />
        </summary>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {reviews.slice(0, showAllReviewsMobile ? undefined : 4).map((rev) => (
            <div
              key={rev.id}
              className="bg-white border border-neutral-200 rounded-3xl p-6 flex flex-col gap-4 shadow-sm cursor-pointer"
              onClick={() => onSelectReview(rev)}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={rev.userImage}
                    loading="lazy"
                    className="w-11 h-11 rounded-full object-cover bg-neutral-100 ring-2 ring-white shadow-sm"
                    alt={rev.userName}
                  />
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[17px] font-semibold leading-[1.2] tracking-[-0.01em] text-neutral-900">
                        {rev.userName}
                      </span>
                      <BadgeCheck size={16} className="text-[#17294F]" />
                    </div>
                    <span className="text-[13px] font-normal leading-[1.3] text-neutral-500 mt-0.5">
                      @{rev.userName.toLowerCase().replace(/\s+/g, "_")}
                    </span>
                  </div>
                </div>
                {isLandlord && (
                  <button
                    aria-label="Delete review"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRequestDelete(rev.id);
                    }}
                    className="p-1.5 text-neutral-400 text-red-500 bg-red-50 rounded-lg transition-colors cursor-pointer pointer-events-auto"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>

              <p className="text-[15px] leading-[1.45] text-neutral-800 pt-1">
                {rev.comment}
              </p>

              <div className="mt-auto pt-4 text-neutral-500">
                <div className="text-[13px] font-normal">{rev.date}</div>
              </div>
            </div>
          ))}
        </div>

        {reviews.length > 4 && (
          <div className="mt-8 flex">
            <button
              onClick={onToggleShowAllReviews}
              className="px-6 py-3 border-2 border-[#17294F] text-[#17294F] rounded-xl text-[15px] font-semibold leading-none hover:bg-[#17294F]/5 transition flex items-center justify-center"
            >
              {showAllReviewsMobile ? "Show less" : "Show all"}
            </button>
          </div>
        )}
        <div className="pb-10" />
      </details>
    </>
  );
}
