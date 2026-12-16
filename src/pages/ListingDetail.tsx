// @context: Listing detail page — full property view with booking
// @purpose: Displays gallery, details, amenities, reviews, map, and booking modal
// @behavior: useListing fetches by ID; gallery grid with photo overlay; booking modal for date selection; inline calendar
// @dependencies: useListing, useToast, ListingModal, PhotoCarouselOverlay, MapTilerView, lucide-react, motion

import { useListing } from "../hooks/useListing";
import { useToast } from "../components/ToastProvider";
import { useAuth } from "../lib/AuthContext";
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

  const handleDeleteReview = (reviewId: string) => {
    if (!listing) return;
    const updatedReviews = listing.reviews.filter((r) => r.id !== reviewId);
    const totalRating = updatedReviews.reduce((sum, r) => sum + r.rating, 0);
    const newRating =
      updatedReviews.length > 0 ? totalRating / updatedReviews.length : 0;
    setListing({ ...listing, reviews: updatedReviews, rating: newRating });
    setReviewToDelete(null);
    if (selectedReview?.id === reviewId) {
      setSelectedReview(null);
    }
  };

  const handleToggleSave = () => {
    requireAuth(() => {
      setIsSaved(!isSaved);
      if (!isSaved) showToast("Listing saved to your wishlist!");
    });
  };

  const handleToggleAmenities = () => {
    requireAuth(() => setShowAllAmenities(!showAllAmenities));
  };

  useEffect(() => {
    window.scrollTo(0, 0);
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
            />
          </div>
        </div>
      </main>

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
