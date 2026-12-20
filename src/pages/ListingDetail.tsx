// @context: Listing detail page — full property view with booking
// @purpose: Displays gallery, details, amenities, reviews, map, and booking modal
// @behavior: useListing fetches by ID; gallery grid with photo overlay; booking modal for date selection; inline calendar
// @dependencies: useListing, useToast, ListingModal, PhotoCarouselOverlay, MapTilerView, lucide-react, motion

import { useListing } from "../hooks/useListing";
import { useToast } from "../components/ToastProvider";
import { useAuth } from "../lib/AuthContext";
import { getSupabase } from "../lib/supabaseClient";
import { applyForRoom } from "../lib/api/bookings";
import { useLandlord } from "../lib/LandlordContext";
import React, { useState, useEffect, lazy, Suspense } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { cn, copyText } from "../lib/utils";
import { useCountUp } from "../hooks/useCountUp";
import { ListingModal } from "../components/ListingModal";
import { LandlordListingsModal } from "../components/LandlordListingsModal";
import { DesktopGallery, MobileGallery } from "./listing-detail/Gallery";
import {
  AboutSection,
  AmenitiesSection,
  PreContractualSection,
  ReviewsSection,
  TenantsStrip,
} from "./listing-detail/InfoSections";
import { LocationSection, MapModal } from "./listing-detail/LocationMap";
import { LandlordCard } from "./listing-detail/LandlordCard";
import {
  DeleteReviewModal,
  SelectedReviewModal,
} from "./listing-detail/ReviewModals";
import type { Review } from "../types";

const PhotoCarouselOverlay = lazy(() =>
  import("../components/PhotoCarouselOverlay").then((m) => ({
    default: m.PhotoCarouselOverlay,
  })),
);
import Footer from "../components/Footer";
import BackButton from "../components/ui/BackButton";
import PageHeader from "../components/ui/PageHeader";
import { AuthModal } from "../components/AuthModal";
import ListingDetailSkeleton from "../components/ListingDetailSkeleton";

export default function ListingDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { listing: initialListing, loading } = useListing(id);
  const { showToast } = useToast();
  const { isLandlord } = useLandlord();
  const [listing, setListing] = useState(initialListing);

  useEffect(() => {
    setListing(initialListing);
  }, [initialListing]);

  useEffect(() => {
    if (listing) {
      document.title = `${listing.title} | CITADEL`;
    }
  }, [listing]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPhotoGalleryOpen, setIsPhotoGalleryOpen] = useState(false);
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const [initialGalleryIndex, setInitialGalleryIndex] = useState(0);
  const [showAllAmenities, setShowAllAmenities] = useState(false);

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const { user } = useAuth();
  const isAuthenticated = !!user;
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [showAllReviewsMobile, setShowAllReviewsMobile] = useState(false);
  const [isLandlordListingsOpen, setIsLandlordListingsOpen] = useState(false);
  const [reviewToDelete, setReviewToDelete] = useState<string | null>(null);
  // Running-number effect for the landlord-card price (0 -> listing.price).
  const animatedPrice = useCountUp(listing?.price ?? 0);
  // Tenant avatars whose photo failed to load -> initials fallback
  const [brokenTenantAvatars, setBrokenTenantAvatars] = useState<
    ReadonlySet<string>
  >(new Set());
  // Landlord avatar photo failed to load -> initials fallback
  const [brokenHostAvatar, setBrokenHostAvatar] = useState(false);

  useEffect(() => {
    setBrokenHostAvatar(false);
  }, [listing?.host?.image]);

  const requireAuth = (action: () => void) => {
    if (!isAuthenticated) {
      setIsAuthModalOpen(true);
      return;
    }
    action();
  };

  // Silent copy for the Call button — no visual confirmation; only the
  // copy icon (CopyConfirm) shows the copied check.
  const copyToClipboard = (text: string) => {
    void copyText(text);
  };

  // Native tel: navigation proceeds by default; we only copy alongside it.
  // Signed-out users get the auth gate instead of a dialer prompt.
  const handlePhoneClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    phone: string,
  ) => {
    if (!isAuthenticated) {
      e.preventDefault();
      setIsAuthModalOpen(true);
      return;
    }
    copyToClipboard(phone);
  };

  // CopyConfirm guard: signed-out users get the auth gate instead of a copy.
  const handleCopyPhoneClick = () => {
    if (!isAuthenticated) {
      setIsAuthModalOpen(true);
      return false;
    }
    return true;
  };

  const handleMessageClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!isAuthenticated) {
      e.preventDefault();
      setIsAuthModalOpen(true);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!listing) return;
    const { error } = await getSupabase()
      .from("reviews")
      .delete()
      .eq("id", reviewId);
    if (error) {
      showToast(error.message, "error");
      return;
    }
    const updatedReviews = listing.reviews.filter((r) => r.id !== reviewId);
    const totalRating = updatedReviews.reduce((sum, r) => sum + r.rating, 0);
    const newRating =
      updatedReviews.length > 0 ? totalRating / updatedReviews.length : 0;
    setListing({ ...listing, reviews: updatedReviews, rating: newRating });
    setReviewToDelete(null);
    if (selectedReview?.id === reviewId) {
      setSelectedReview(null);
    }
    showToast("Review deleted", "success");
  };

  // Saved state comes from the favorites table, not component state.
  const savedUserId = user?.id;
  const savedListingId = listing?.id;
  useEffect(() => {
    if (!savedUserId || !savedListingId) return;
    let cancelled = false;
    void (async () => {
      const { data } = await getSupabase()
        .from("favorites")
        .select("property_id")
        .eq("user_id", savedUserId)
        .eq("property_id", savedListingId)
        .maybeSingle();
      if (!cancelled) setIsSaved(Boolean(data));
    })();
    return () => {
      cancelled = true;
    };
  }, [savedUserId, savedListingId]);

  const handleToggleSave = () => {
    requireAuth(() => {
      if (!listing || !user) return;
      const next = !isSaved;
      setIsSaved(next);
      void (async () => {
        const sb = getSupabase();
        const { error } = next
          ? await sb
              .from("favorites")
              .insert({ user_id: user.id, property_id: listing.id })
          : await sb
              .from("favorites")
              .delete()
              .eq("user_id", user.id)
              .eq("property_id", listing.id);
        if (error) {
          setIsSaved(!next);
          showToast(error.message, "error");
          return;
        }
        showToast(
          next ? "Listing saved to your wishlist!" : "Removed from wishlist",
          "success",
        );
      })();
    });
  };

  // --- Apply to rent -------------------------------------------------
  const [isApplyOpen, setIsApplyOpen] = useState(false);
  const [applyRoomId, setApplyRoomId] = useState("");
  const [applyMoveIn, setApplyMoveIn] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [applyDuration, setApplyDuration] = useState("6");
  const [applying, setApplying] = useState(false);

  const availableRooms = (listing?.rooms ?? []).filter(
    (r) => r.status !== "maintenance",
  );
  const isOwnListing = Boolean(listing && user && listing.ownerId === user.id);

  const availableRoomIds = availableRooms.map((r) => r.id).join(",");
  useEffect(() => {
    if (availableRooms.length === 0) return;
    if (!applyRoomId || !availableRooms.some((r) => r.id === applyRoomId)) {
      setApplyRoomId(availableRooms[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listing?.id, availableRoomIds]);

  const handleApplyClick = () => {
    requireAuth(() => setIsApplyOpen(true));
  };

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyRoomId) {
      showToast("No rooms available for this listing", "error");
      return;
    }
    const months = parseInt(applyDuration, 10);
    if (!Number.isInteger(months) || months < 1 || months > 24) {
      showToast("Duration must be 1–24 months", "error");
      return;
    }
    setApplying(true);
    const { error } = await applyForRoom({
      roomId: applyRoomId,
      moveInDate: applyMoveIn,
      durationMonths: months,
    });
    setApplying(false);
    if (error) {
      showToast(error, "error");
      return;
    }
    setIsApplyOpen(false);
    showToast(
      "Application sent! The landlord will review and admit you.",
      "success",
    );
  };

  const handleToggleAmenities = () => {
    requireAuth(() => setShowAllAmenities(!showAllAmenities));
  };

  useEffect(() => {
    window.scrollTo(0, 0);
    setCurrentIndex(0);
  }, [id]);

  if (loading) {
    return <ListingDetailSkeleton />;
  }

  if (!listing) {
    return (
      <div className="min-h-dvh flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-[28px] font-bold leading-[1.1] tracking-[-0.02em]">
            Listing not found
          </h1>
          <button
            onClick={() => navigate("/")}
            className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[#17294F] px-6 text-[15px] font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-[#1e3466] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17294F] focus-visible:ring-offset-2"
          >
            Go back home
          </button>
        </div>
      </div>
    );
  }

  const images = (
    listing.gallery?.length > 0
      ? listing.gallery
      : listing.image
        ? [listing.image]
        : []
  ).filter(Boolean);

  const openGallery = (index: number = 0) => {
    if (images.length === 0) return;
    setInitialGalleryIndex(index);
    setIsPhotoGalleryOpen(true);
  };

  const displayHost = listing.host;
  const handleHostProfileClick = displayHost
    ? () =>
        navigate(`/landlord/profile/${encodeURIComponent(displayHost.name)}`)
    : undefined;

  const handleOpenPreContractualDoc = () => {
    const doc = listing.preContractualDoc;
    if (doc) requireAuth(() => window.open(doc, "_blank"));
  };

  return (
    <div className="min-h-dvh bg-grouped md:bg-white pb-16 text-label">
      {/* Desktop Header — shared PageHeader (canonical back pill) */}
      <PageHeader
        className="hidden md:block"
        onBack={() => navigate("/")}
        backAriaLabel="Back to home"
      />

      {/* Mobile floating back over the photo — canonical icon BackButton */}
      <BackButton
        variant="icon"
        onClick={() => navigate("/")}
        ariaLabel="Back to home"
        className="fixed left-[calc(1.5rem+env(safe-area-inset-left,0px))] top-[calc(1.5rem+env(safe-area-inset-top,0px))] z-50 md:hidden"
      />

      <MobileGallery
        images={images}
        title={listing.title}
        currentIndex={currentIndex}
        isSaved={isSaved}
        onToggleSave={handleToggleSave}
        onOpenGallery={openGallery}
        onIndexChange={setCurrentIndex}
      />

      <main
        className={cn(
          "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24 md:pb-12",
          "relative md:static mt-0",
        )}
      >
        <div className="">
          <DesktopGallery
            images={images}
            title={listing.title}
            isSaved={isSaved}
            onToggleSave={handleToggleSave}
            onOpenGallery={openGallery}
          />

          {/* Desktop Title Bar - Now below images */}
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-2 pt-4">
            <h1 className="text-[28px] md:text-[34px] font-bold text-neutral-900 tracking-[-0.02em] leading-[1.1]">
              {listing.title}
            </h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-16 pb-32">
            {/* Main Info */}
            <div className="lg:col-span-2">
              <div className="flex justify-between items-center pb-8 border-b border-gray-100">
                <div>
                  <h2 className="text-[15px] font-normal leading-snug text-neutral-500 mb-0 px-0.5">
                    Entire home in {listing.location}
                  </h2>
                </div>
              </div>

              <AboutSection description={listing.description} />

              <TenantsStrip tenants={listing.tenants ?? []} />

              <AmenitiesSection
                amenities={listing.amenities}
                showAllAmenities={showAllAmenities}
                onToggleAmenities={handleToggleAmenities}
              />

              <PreContractualSection
                doc={listing.preContractualDoc}
                onOpenDoc={handleOpenPreContractualDoc}
              />

              <ReviewsSection
                rating={listing.rating}
                reviews={listing.reviews}
                showAllReviewsMobile={showAllReviewsMobile}
                isLandlord={isLandlord}
                onSelectReview={setSelectedReview}
                onRequestDelete={setReviewToDelete}
                onToggleShowAllReviews={() =>
                  setShowAllReviewsMobile(!showAllReviewsMobile)
                }
              />

              <LocationSection
                listing={listing}
                hideControls={isLandlordListingsOpen}
                onExpand={() => setIsMapModalOpen(true)}
              />
            </div>

            <LandlordCard
              listing={listing}
              animatedPrice={animatedPrice}
              brokenHostAvatar={brokenHostAvatar}
              brokenTenantAvatars={brokenTenantAvatars}
              onHostAvatarError={() => setBrokenHostAvatar(true)}
              onTenantAvatarError={(tenantId) =>
                setBrokenTenantAvatars((prev) => new Set(prev).add(tenantId))
              }
              onPhoneClick={handlePhoneClick}
              onMessageClick={handleMessageClick}
              onCopyPhoneClick={handleCopyPhoneClick}
              onHostProfileClick={handleHostProfileClick}
              onApplyClick={
                !isOwnListing && availableRooms.length > 0
                  ? handleApplyClick
                  : undefined
              }
            />
          </div>
        </div>
      </main>

      {isApplyOpen && (
        <div className="fixed inset-0 z-100 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => !applying && setIsApplyOpen(false)}
          />
          <form
            onSubmit={handleApplySubmit}
            className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl p-6 space-y-4"
            aria-label="Apply to rent"
          >
            <h2 className="text-xl font-bold text-neutral-900">
              Apply to rent
            </h2>
            <p className="text-sm text-neutral-500">
              The landlord reviews your application and admits you as a tenant.
              You’ll be notified of their decision.
            </p>
            <div>
              <label
                htmlFor="apply-room"
                className="block text-sm font-semibold text-neutral-800 mb-1.5"
              >
                Room
              </label>
              <select
                id="apply-room"
                value={applyRoomId}
                onChange={(e) => setApplyRoomId(e.target.value)}
                className="w-full px-4 py-3 text-base border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#17294F] bg-white"
              >
                {availableRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} — ₱{r.price.toLocaleString()}/mo ({r.capacity} bed
                    {r.capacity === 1 ? "" : "s"})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="apply-movein"
                  className="block text-sm font-semibold text-neutral-800 mb-1.5"
                >
                  Move-in date
                </label>
                <input
                  id="apply-movein"
                  type="date"
                  required
                  value={applyMoveIn}
                  onChange={(e) => setApplyMoveIn(e.target.value)}
                  className="w-full px-4 py-3 text-base border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#17294F]"
                />
              </div>
              <div>
                <label
                  htmlFor="apply-duration"
                  className="block text-sm font-semibold text-neutral-800 mb-1.5"
                >
                  Months
                </label>
                <input
                  id="apply-duration"
                  type="number"
                  min={1}
                  max={24}
                  required
                  value={applyDuration}
                  onChange={(e) => setApplyDuration(e.target.value)}
                  className="w-full px-4 py-3 text-base border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#17294F]"
                />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsApplyOpen(false)}
                disabled={applying}
                className="flex-1 px-4 py-3 rounded-xl border border-neutral-200 text-sm font-bold text-neutral-600 hover:bg-neutral-50 transition-colors disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={applying}
                className="flex-1 px-4 py-3 rounded-xl bg-[#17294F] text-white text-sm font-bold hover:bg-[#1e3466] transition-colors disabled:opacity-50 cursor-pointer"
              >
                {applying ? "Sending…" : "Send application"}
              </button>
            </div>
          </form>
        </div>
      )}

      <ListingModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        host={listing?.host}
        onAuthRequired={
          !isAuthenticated
            ? () => {
                setIsModalOpen(false);
                setIsAuthModalOpen(true);
              }
            : undefined
        }
        onContactOwner={() => showToast("Message sent to owner!")}
      />

      {displayHost && (
        <LandlordListingsModal
          isOpen={isLandlordListingsOpen}
          onClose={() => setIsLandlordListingsOpen(false)}
          host={displayHost}
          currentListingId={listing.id}
        />
      )}

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />

      <Footer />

      {/* Full-screen Map Modal */}
      <MapModal
        listing={listing}
        isOpen={isMapModalOpen}
        hideControls={isLandlordListingsOpen}
        onClose={() => setIsMapModalOpen(false)}
      />

      {isPhotoGalleryOpen && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-100 bg-black/80 flex items-center justify-center">
              <div className="text-white animate-pulse">Loading gallery...</div>
            </div>
          }
        >
          <PhotoCarouselOverlay
            isOpen={isPhotoGalleryOpen}
            images={images}
            initialIndex={initialGalleryIndex}
            onClose={() => setIsPhotoGalleryOpen(false)}
          />
        </Suspense>
      )}

      <SelectedReviewModal
        selectedReview={selectedReview}
        isLandlord={isLandlord}
        onCloseReview={() => setSelectedReview(null)}
        onRequestDelete={setReviewToDelete}
      />

      <DeleteReviewModal
        reviewToDelete={reviewToDelete}
        onCancelDelete={() => setReviewToDelete(null)}
        onConfirmDelete={handleDeleteReview}
      />
    </div>
  );
}
