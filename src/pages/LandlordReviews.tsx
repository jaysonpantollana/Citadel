// @context: Landlord Reviews page — review management for landlord properties
// @purpose: Shows all reviews across the landlord's listings, grouped by property, with delete capability
// @behavior: Landlords can delete individual review comments from their specific listings
// @dependencies: Listing, Review types, useAuth, useNavigate, lucide-react

import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Star,
  Trash2,
  MessageSquare,
  MapPin,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Listing } from "../types";
import { useAuth } from "../lib/AuthContext";
import { getSupabase } from "../lib/supabaseClient";
import { Modal } from "../components/ui/Modal";
import { LandlordReviewsSkeleton } from "../components/skeleton/LandlordReviewsSkeleton";
import { SkeletonBox } from "../components/skeleton/SkeletonPrimitives";
import PageHeader from "../components/ui/PageHeader";
import { useToast } from "../components/ToastProvider";

export default function LandlordReviews() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user, isLoading: authLoading } = useAuth();
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [savingReplyId, setSavingReplyId] = useState<string | null>(null);

  const [displayListings, setDisplayListings] = useState<Listing[]>([]);
  const [loadingListings, setLoadingListings] = useState(true);
  const [expandedListings, setExpandedListings] = useState<
    Record<string, boolean>
  >({});
  const [deletingReview, setDeletingReview] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    listingId: string;
    reviewId: string;
    reviewName: string;
  } | null>(null);

  useEffect(() => {
    document.title = "Reviews | CITADEL";
  }, []);

  const fetchMyListings = useCallback(async () => {
    if (!user) return;
    setLoadingListings(true);
    try {
      const sb = getSupabase();
      const { data: myProps } = await sb
        .from("properties")
        .select("id")
        .eq("owner_id", user.id);
      const myIds = (myProps ?? []).map((x: { id: string }) => x.id);
      const { getListing } = await import("../lib/api/listings");
      const detailed = await Promise.all(
        myIds.map((id: string) => getListing(id)),
      );
      setDisplayListings(
        detailed.map((d) => d.data).filter(Boolean) as Listing[],
      );
    } catch {
      setDisplayListings([]);
    }
    setLoadingListings(false);
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchMyListings();
    } else if (!authLoading) {
      setLoadingListings(false);
    }
  }, [user, authLoading, fetchMyListings]);

  useEffect(() => {
    if (displayListings.length > 0) {
      const initial: Record<string, boolean> = {};
      displayListings.forEach((l) => {
        initial[l.id] = false;
      });
      setExpandedListings(initial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: reset expanded state only when the listing count changes, not on identity changes (e.g. after deleting a review)
  }, [displayListings.length]);

  const handleDeleteReview = useCallback(
    async (listingId: string, reviewId: string) => {
      setDeletingReview(reviewId);
      const { error } = await getSupabase()
        .from("reviews")
        .delete()
        .eq("id", reviewId);
      setDeletingReview(null);
      if (error) {
        showToast(error.message, "error");
        return;
      }
      setDisplayListings((prev) =>
        prev.map((l) =>
          l.id === listingId
            ? { ...l, reviews: l.reviews.filter((r) => r.id !== reviewId) }
            : l,
        ),
      );
      showToast("Review deleted", "success");
    },
    [showToast],
  );

  const handleSaveReply = useCallback(
    async (listingId: string, reviewId: string) => {
      const text = replyText.trim();
      if (!text) return;
      setSavingReplyId(reviewId);
      const { error } = await getSupabase()
        .from("reviews")
        .update({ landlord_reply: text.slice(0, 1500) })
        .eq("id", reviewId);
      setSavingReplyId(null);
      if (error) {
        showToast(error.message, "error");
        return;
      }
      setDisplayListings((prev) =>
        prev.map((l) =>
          l.id === listingId
            ? {
                ...l,
                reviews: l.reviews.map((r) =>
                  r.id === reviewId
                    ? { ...r, landlordReply: text.slice(0, 1500) }
                    : r,
                ),
              }
            : l,
        ),
      );
      setReplyingTo(null);
      setReplyText("");
      showToast("Reply saved", "success");
    },
    [replyText, showToast],
  );

  const toggleListing = useCallback((listingId: string) => {
    setExpandedListings((prev) => ({ ...prev, [listingId]: !prev[listingId] }));
  }, []);

  const totalReviews = displayListings.reduce(
    (acc, l) => acc + l.reviews.length,
    0,
  );

  return (
    <div className="h-dvh flex flex-col bg-grouped">
      <PageHeader
        title="Reviews"
        className="relative shrink-0"
        onBack={() => navigate("/profile")}
        backAriaLabel="Back to profile"
      >
        {loadingListings ? (
          <SkeletonBox className="ml-auto h-5 w-48 rounded-md animate-pulse" />
        ) : (
          <span className="ml-auto truncate text-sm font-medium text-label-2 tabular-nums">
            {totalReviews} review{totalReviews !== 1 ? "s" : ""} across{" "}
            {displayListings.length} properties
          </span>
        )}
      </PageHeader>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {loadingListings ? (
            <LandlordReviewsSkeleton />
          ) : displayListings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <MessageSquare size={48} className="text-neutral-300 mb-4" />
              <h2 className="text-xl font-bold text-neutral-700 mb-2">
                No Reviews Yet
              </h2>
              <p className="text-neutral-500 text-sm max-w-md">
                Reviews from tenants will appear here once they rate your
                properties.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {displayListings.map((listing) => {
                const isExpanded = expandedListings[listing.id] ?? true;
                const reviewCount = listing.reviews.length;
                const avgRating =
                  reviewCount > 0
                    ? listing.reviews.reduce((acc, r) => acc + r.rating, 0) /
                      reviewCount
                    : 0;

                return (
                  <div
                    key={listing.id}
                    className="bg-white rounded-3xl md:rounded-4xl p-3 md:p-4 flex flex-col border border-neutral-100 shadow-[0_0_2px_rgb(0,0,0,0.04),0_0_30px_rgb(0,0,0,0.05)] overflow-hidden"
                  >
                    {/* Listing Header */}
                    <div className="w-full flex flex-col lg:flex-row gap-4 md:gap-6 text-left">
                      <img
                        src={listing.image}
                        alt={listing.title}
                        className="w-full lg:w-95 aspect-4/3 lg:aspect-auto h-auto lg:h-65 object-cover rounded-2xl md:rounded-3xl shrink-0"
                      />
                      <div className="flex-1 flex flex-col justify-between py-1 px-1 md:py-2 md:px-2 md:pr-4 min-w-0">
                        <div>
                          <h3 className="text-lg md:text-2xl font-bold text-neutral-900 tracking-tight leading-tight line-clamp-1">
                            {listing.title}
                          </h3>
                          <p className="text-neutral-500 text-xs md:text-base mt-1 mb-3 md:mb-4 flex items-center gap-1">
                            <MapPin size={16} className="shrink-0" />{" "}
                            {listing.location}
                          </p>
                          <div className="flex flex-wrap items-center gap-3">
                            <div className="flex items-center gap-1 bg-white border border-neutral-100 px-3 py-1 rounded-full shadow-sm">
                              <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                              <span className="text-sm font-bold text-neutral-800">
                                {avgRating.toFixed(2)}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {listing.amenities.slice(0, 3).map((amenity) => (
                                <span
                                  key={amenity}
                                  className="px-4 py-1.5 border border-neutral-200 rounded-full text-xs font-bold text-neutral-700"
                                >
                                  {amenity}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-baseline gap-1 mt-8 lg:mt-0 pt-4 border-t border-neutral-50 lg:border-none lg:pt-0">
                          <span className="text-2xl md:text-[28px] font-black text-black">
                            ₱{listing.price.toLocaleString()}
                          </span>
                          <span className="text-sm md:text-base font-medium text-neutral-500">
                            /month
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Reviews Toggle — bottom of card */}
                    {reviewCount > 0 && (
                      <div className="w-full border-t border-neutral-100 mt-3">
                        <button
                          onClick={() => toggleListing(listing.id)}
                          className="w-full flex items-center justify-between px-5 py-3.5 text-left bg-neutral-50/50 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <MessageSquare
                              size={16}
                              className="text-neutral-600"
                            />
                            <span className="text-sm font-bold text-neutral-800">
                              {reviewCount} Review{reviewCount !== 1 ? "s" : ""}
                            </span>
                          </div>
                          <div className="text-neutral-400">
                            {isExpanded ? (
                              <ChevronUp size={20} />
                            ) : (
                              <ChevronDown size={20} />
                            )}
                          </div>
                        </button>

                        {/* Reviews List */}
                        {isExpanded && (
                          <div className="border-t border-neutral-50">
                            {listing.reviews.map((review) => (
                              <div
                                key={review.id}
                                className={`flex gap-3 p-5 border-b border-neutral-50 last:border-b-0 transition-opacity ${deletingReview === review.id ? "opacity-40" : ""}`}
                              >
                                <img
                                  src={review.userImage}
                                  alt={review.userName}
                                  className="w-10 h-10 rounded-full object-cover shrink-0"
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span className="text-sm font-bold text-neutral-900 truncate">
                                        {review.userName}
                                      </span>
                                      <div className="flex items-center gap-0.5 shrink-0">
                                        {Array.from({ length: 5 }).map(
                                          (_, i) => (
                                            <Star
                                              key={i}
                                              size={10}
                                              className={
                                                i < review.rating
                                                  ? "text-yellow-500 fill-yellow-500"
                                                  : "text-neutral-200"
                                              }
                                            />
                                          ),
                                        )}
                                      </div>
                                    </div>
                                    <span className="text-xs text-neutral-400 shrink-0">
                                      {review.date}
                                    </span>
                                  </div>
                                  <p className="text-sm text-neutral-600 mt-1 leading-relaxed">
                                    {review.comment}
                                  </p>
                                  {review.landlordReply && (
                                    <div className="mt-2 rounded-xl bg-neutral-50 border border-neutral-100 px-3 py-2">
                                      <p className="text-[11px] font-bold uppercase tracking-wide text-neutral-400">
                                        Your reply
                                      </p>
                                      <p className="text-sm text-neutral-600">
                                        {review.landlordReply}
                                      </p>
                                    </div>
                                  )}
                                  {replyingTo === review.id ? (
                                    <div className="mt-2 space-y-2">
                                      <textarea
                                        value={replyText}
                                        onChange={(e) =>
                                          setReplyText(e.target.value)
                                        }
                                        rows={3}
                                        maxLength={1500}
                                        placeholder="Write a reply…"
                                        aria-label="Reply to review"
                                        className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#17294F]"
                                      />
                                      <div className="flex gap-2">
                                        <button
                                          type="button"
                                          disabled={
                                            savingReplyId === review.id ||
                                            !replyText.trim()
                                          }
                                          onClick={() =>
                                            void handleSaveReply(
                                              listing.id,
                                              review.id,
                                            )
                                          }
                                          className="px-3 py-1.5 rounded-full bg-[#17294F] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                                        >
                                          {savingReplyId === review.id
                                            ? "Saving…"
                                            : "Save reply"}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setReplyingTo(null);
                                            setReplyText("");
                                          }}
                                          className="px-3 py-1.5 rounded-full border border-neutral-200 text-xs font-bold text-neutral-600 cursor-pointer"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setReplyingTo(review.id);
                                        setReplyText(
                                          review.landlordReply ?? "",
                                        );
                                      }}
                                      className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#17294F] hover:underline cursor-pointer"
                                    >
                                      <MessageSquare size={12} />
                                      {review.landlordReply
                                        ? "Edit reply"
                                        : "Reply"}
                                    </button>
                                  )}
                                </div>
                                <button
                                  onClick={() =>
                                    setConfirmDelete({
                                      listingId: listing.id,
                                      reviewId: review.id,
                                      reviewName: review.userName,
                                    })
                                  }
                                  disabled={deletingReview === review.id}
                                  className="shrink-0 p-2 text-neutral-400 text-red-500 bg-red-50 rounded-lg transition-colors self-start cursor-pointer disabled:cursor-not-allowed"
                                  title="Delete review"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Empty State for Listing */}
                    {reviewCount === 0 && (
                      <div className="w-full border-t border-neutral-100 p-8 text-center">
                        <MessageSquare
                          size={24}
                          className="text-neutral-300 mx-auto mb-2"
                        />
                        <p className="text-sm text-neutral-400">
                          No reviews for this property yet.
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={confirmDelete !== null}
        onClose={() => setConfirmDelete(null)}
        title="Delete Review"
        size="sm"
        showCloseButton={false}
      >
        <div className="text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mb-4">
            <AlertTriangle size={24} className="text-red-500" />
          </div>
          <p className="text-neutral-700 text-sm mb-1">
            Are you sure you want to delete the review by{" "}
            <span className="font-bold">{confirmDelete?.reviewName}</span>?
          </p>
          <p className="text-neutral-400 text-xs mb-6">
            This action cannot be undone.
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => setConfirmDelete(null)}
              className="px-5 py-2.5 rounded-xl border border-neutral-200 text-neutral-700 font-semibold text-sm bg-neutral-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (confirmDelete) {
                  handleDeleteReview(
                    confirmDelete.listingId,
                    confirmDelete.reviewId,
                  );
                  setConfirmDelete(null);
                }
              }}
              className="px-5 py-2.5 rounded-xl bg-red-600 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              Delete
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
