// @context: Listing detail page — full property view with booking
// @purpose: Displays gallery, details, amenities, reviews, host profile, map, and booking modal
// @behavior: useListing fetches by ID; gallery grid with photo overlay; booking modal for date selection; inline calendar
// @dependencies: useListing, useToast, ListingModal, PhotoCarouselOverlay, MapTilerView, HostProfile, lucide-react, motion

import { useListing } from "../hooks/useListing";
import { useToast } from "../components/ToastProvider";
import { useAuth } from "../lib/AuthContext";
import { useLandlord } from "../lib/LandlordContext";
import {
  X,
  Star,
  MapPin,
  ArrowLeft,
  Utensils,
  Wifi,
  Tv,
  ArrowDownUp,
  Briefcase,
  Car,
  Fence,
  Refrigerator,
  Microwave,
  Cctv,
  Navigation,
  Maximize,
  Heart,
  BadgeCheck,
  FileText,
  Download,
  Users,
  Trash2,
  Phone,
  Check,
  Facebook,
  Instagram,
  Twitter,
  Music2,
} from "lucide-react";
import React, { useState, useEffect, lazy, Suspense } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { cn, copyText } from "../lib/utils";
import { isSafeSocialUrl } from "../components/tenantSchemas";
import { ListingModal } from "../components/ListingModal";
import { LandlordListingsModal } from "../components/LandlordListingsModal";
const PhotoCarouselOverlay = lazy(() =>
  import("../components/PhotoCarouselOverlay").then((m) => ({
    default: m.PhotoCarouselOverlay,
  })),
);
const MapTilerView = lazy(() => import("../components/MapTilerView"));
import Footer from "../components/Footer";
import HostProfile from "../components/HostProfile";
import { AuthModal } from "../components/AuthModal";
import ListingDetailSkeleton from "../components/ListingDetailSkeleton";

const getInitials = (name: string) =>
  name
    .split(/\s+/)
    .map((word) => word.slice(0, 1))
    .join("")
    .toUpperCase();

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
  const [selectedReview, setSelectedReview] = useState<{
    id: string;
    userName: string;
    userImage: string;
    comment: string;
    date: string;
  } | null>(null);
  const [showAllReviewsMobile, setShowAllReviewsMobile] = useState(false);
  const [isLandlordListingsOpen, setIsLandlordListingsOpen] = useState(false);
  const [reviewToDelete, setReviewToDelete] = useState<string | null>(null);
  const [copiedContact, setCopiedContact] = useState<string | null>(null);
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

  const copyToClipboard = (text: string, type: string) => {
    void copyText(text).then((ok) => {
      if (!ok) return;
      setCopiedContact(type);
      setTimeout(() => setCopiedContact(null), 1500);
    });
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
    copyToClipboard(phone, "Phone");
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
          <h1 className="text-2xl font-bold">Listing not found</h1>
          <button
            onClick={() => navigate("/")}
            className="mt-4 text-[#17294F] font-semibold underline"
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
  const hasCoords = listing.lat != null && listing.lng != null;

  const openGallery = (index: number = 0) => {
    if (images.length === 0) return;
    setInitialGalleryIndex(index);
    setIsPhotoGalleryOpen(true);
  };

  const hostSocials = [
    {
      label: "Facebook",
      href: listing.host?.socials?.facebook,
      Icon: Facebook,
    },
    {
      label: "Instagram",
      href: listing.host?.socials?.instagram,
      Icon: Instagram,
    },
    { label: "X", href: listing.host?.socials?.x, Icon: Twitter },
    { label: "TikTok", href: listing.host?.socials?.tiktok, Icon: Music2 },
  ];

  // Mini landlord profile summary for the price card: only values the host has
  const hostMetaParts = [
    listing.host && listing.host.rating > 0
      ? `${listing.host.rating.toFixed(2)} rating`
      : null,
    listing.host && listing.host.reviews > 0
      ? `${listing.host.reviews} review${listing.host.reviews === 1 ? "" : "s"}`
      : null,
    listing.host?.hostingDuration
      ? `${listing.host.hostingDuration} hosting`
      : null,
    listing.host && (listing.host.tenantCount ?? 0) > 0
      ? `${listing.host.tenantCount} tenant${listing.host.tenantCount === 1 ? "" : "s"}`
      : null,
  ].filter((part): part is string => !!part);

  // Current tenants for the sidebar stack: still living here (not moved out)
  const currentTenants =
    listing.tenants?.filter((t) => t.status !== "moved_out") ?? [];

  const displayHost = listing.host;
  const handleHostProfileClick = displayHost
    ? () =>
        navigate(`/landlord/profile/${encodeURIComponent(displayHost.name)}`)
    : undefined;

  return (
    <div className="min-h-dvh bg-neutral-50 md:bg-white pb-16 text-neutral-900">
      {/* Desktop Header */}
      <div className="hidden md:block sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2 bg-neutral-100 p-2 pr-4 -ml-2 rounded-full transition text-neutral-900 cursor-pointer pointer-events-auto"
          >
            <ArrowLeft size={24} />
            <span className="font-semibold text-sm hidden sm:block">Back</span>
          </button>
          <div className="flex items-center gap-4"></div>
        </div>
      </div>

      {/* Mobile Floating Buttons */}
      <div className="md:hidden fixed top-6 left-6 right-6 z-50 flex justify-between pointer-events-none">
        <button
          onClick={() => navigate("/")}
          className="p-2 min-h-11 min-w-11 flex items-center justify-center bg-white/90 backdrop-blur-md rounded-full shadow-lg pointer-events-auto cursor-pointer"
        >
          <ArrowLeft size={24} className="text-neutral-900" />
        </button>
      </div>

      {/* Mobile Header Image */}
      <div className="md:hidden relative h-[55vh] w-full bg-neutral-100">
        <div
          className="w-full h-full flex overflow-x-auto snap-x snap-mandatory no-scrollbar"
          onScroll={(e) => {
            const scrollLeft = e.currentTarget.scrollLeft;
            const width = e.currentTarget.clientWidth;
            const newIndex = Math.round(scrollLeft / width);
            if (newIndex !== currentIndex) {
              setCurrentIndex(newIndex);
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
                alt={`${listing.title} - ${idx + 1}`}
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
          <div className="absolute bottom-14 right-6 z-20 pointer-events-none">
            <div className="bg-black/70 backdrop-blur-md text-white px-3 py-1 rounded-md text-[10px] font-black tracking-widest uppercase shadow-sm">
              {currentIndex + 1} / {images.length}
            </div>
          </div>
        )}

        {/* Save Button - Mobile */}
        <button
          onClick={() =>
            requireAuth(() => {
              setIsSaved(!isSaved);
              if (!isSaved) showToast("Listing saved to your wishlist!");
            })
          }
          className="absolute bottom-4 right-4 z-20 flex items-center gap-2 bg-white/95 backdrop-blur-sm px-5 py-3 rounded-xl shadow-lg bg-white transition-all"
        >
          <Heart
            size={24}
            className={cn(
              isSaved ? "fill-[#FF385C] text-[#FF385C]" : "text-neutral-900",
            )}
          />
          <span className="text-base font-semibold">
            {isSaved ? "Saved" : "Save"}
          </span>
        </button>
      </div>

      <main
        className={cn(
          "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24 md:pb-12",
          "relative md:static mt-0",
        )}
      >
        <div className="">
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
                    alt={`${listing.title} - main`}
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
                    alt={`${listing.title} - gallery ${idx + 1}`}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                  />
                </div>
              ))}
            </div>

            {/* Save Button - Desktop */}
            <button
              onClick={() =>
                requireAuth(() => {
                  setIsSaved(!isSaved);
                  if (!isSaved) showToast("Listing saved to your wishlist!");
                })
              }
              className="absolute bottom-4 right-4 z-20 flex items-center gap-2 bg-white/95 backdrop-blur-sm px-5 py-3 rounded-xl shadow-lg bg-white transition-all"
            >
              <Heart
                size={24}
                className={cn(
                  isSaved
                    ? "fill-[#FF385C] text-[#FF385C]"
                    : "text-neutral-900",
                )}
              />
              <span className="text-base font-semibold">
                {isSaved ? "Saved" : "Save"}
              </span>
            </button>
          </div>

          {/* Desktop Title Bar - Now below images */}
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-2 pt-4">
            <h1 className="text-2xl md:text-3xl lg:text-4xl font-semibold text-neutral-900 tracking-tight leading-tight">
              {listing.title}
            </h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-16 pb-32">
            {/* Main Info */}
            <div className="lg:col-span-2">
              <div className="flex justify-between items-center pb-8 border-b border-gray-100">
                <div>
                  <h2 className="text-lg font-medium text-neutral-500 mb-0 px-0.5">
                    Entire home in {listing.location}
                  </h2>
                </div>
              </div>

              <div className="py-10 border-b border-gray-100">
                <h3 className="text-2xl font-semibold text-neutral-900 mb-6">
                  About this place
                </h3>
                <p className="text-neutral-700 leading-relaxed text-lg whitespace-pre-wrap">
                  {listing.description}
                </p>
              </div>

              {listing.tenants && listing.tenants.length > 0 && (
                <div className="py-10 border-b border-gray-100">
                  <div className="flex items-center gap-2 mb-5">
                    <Users size={18} className="text-neutral-600" />
                    <h3 className="text-sm font-bold text-neutral-500 uppercase tracking-wider">
                      Tenants
                    </h3>
                  </div>
                  <div className="flex items-center">
                    {listing.tenants.slice(0, 4).map((t, i) => (
                      <div
                        key={t.id}
                        className="w-11 h-11 rounded-full bg-[#b6e3f4] flex items-center justify-center border-2 border-white shadow-sm overflow-hidden text-sm font-bold text-[#17294F]"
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
                    {listing.tenants.length > 4 && (
                      <span
                        className="w-11 h-11 rounded-full bg-[#4E4F50] text-white text-xs font-bold flex items-center justify-center border-2 border-white shadow-sm"
                        style={{ marginLeft: "-10px", zIndex: 0 }}
                      >
                        +{listing.tenants.length - 4}
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div className="py-12 border-b border-gray-100">
                <h3 className="text-2xl font-semibold text-neutral-900 mb-8">
                  Amenities
                </h3>
                {(!listing.amenities || listing.amenities.length === 0) && (
                  <p className="text-neutral-500">
                    No amenities listed for this property.
                  </p>
                )}
                {listing.amenities && listing.amenities.length > 0 && (
                  <>
                    <div className="flex flex-wrap gap-4 mb-8">
                      {listing.amenities
                        .slice(
                          0,
                          showAllAmenities ? listing.amenities.length : 3,
                        )
                        .map((amenity, idx) => (
                          <div
                            key={idx}
                            className="px-5 py-3.5 border border-neutral-200 rounded-xl"
                          >
                            <span className="text-base text-neutral-800 font-medium">
                              {amenity}
                            </span>
                          </div>
                        ))}
                      {!showAllAmenities && listing.amenities.length > 3 && (
                        <div className="px-5 py-3.5 border border-dashed border-neutral-300 rounded-xl">
                          <span className="text-base text-neutral-800 font-medium">
                            +{listing.amenities.length - 3}
                          </span>
                        </div>
                      )}
                    </div>
                    {listing.amenities.length > 3 && (
                      <button
                        onClick={() =>
                          requireAuth(() =>
                            setShowAllAmenities(!showAllAmenities),
                          )
                        }
                        className="px-6 py-3 border-2 border-[#17294F] text-[#17294F] rounded-xl font-bold hover:bg-[#17294F]/5 transition inline-block"
                      >
                        {showAllAmenities ? "Show less" : "Show more"}
                      </button>
                    )}
                  </>
                )}
              </div>

              <div className="py-12 border-b border-gray-100">
                <h3 className="text-2xl font-semibold text-neutral-900 mb-6">
                  Pre-contractual Document
                </h3>
                {listing.preContractualDoc ? (
                  <>
                    <p className="text-neutral-600 mb-6 leading-relaxed">
                      Review the terms and conditions before you proceed with
                      booking. This document outlines the house rules, payment
                      schedules, and other important agreements.
                    </p>

                    <div
                      className="flex items-center justify-between p-5 border border-neutral-200 rounded-2xl bg-neutral-100 transition-colors cursor-pointer"
                      onClick={() =>
                        requireAuth(() =>
                          window.open(listing.preContractualDoc, "_blank"),
                        )
                      }
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm border border-neutral-100 shrink-0">
                          <FileText size={24} className="text-[#17294F]" />
                        </div>
                        <div>
                          <h4 className="text-base font-semibold text-neutral-900">
                            Standard Lease Agreement
                          </h4>
                          <p className="text-sm text-neutral-500 mt-0.5">PDF</p>
                        </div>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-sm text-[#17294F] hover:bg-[#17294F] hover:text-white transition-colors border border-neutral-200">
                        <Download size={18} />
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-neutral-500">
                    No pre-contractual document provided for this property.
                  </p>
                )}
              </div>

              <div className="py-10">
                <div className="flex items-center gap-3 mb-8">
                  <Star size={24} className="fill-amber-400 text-amber-400" />
                  <h3 className="text-2xl font-semibold text-neutral-900">
                    {listing.rating.toFixed(2)} · {listing.reviews.length}{" "}
                    reviews
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {listing.reviews
                    .slice(0, showAllReviewsMobile ? undefined : 4)
                    .map((rev) => (
                      <div
                        key={rev.id}
                        className="bg-white border border-neutral-200 rounded-3xl p-6 flex flex-col gap-4 shadow-sm cursor-pointer"
                        onClick={() => setSelectedReview(rev)}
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
                                <span className="font-bold text-neutral-900 text-base leading-tight">
                                  {rev.userName}
                                </span>
                                <BadgeCheck
                                  size={16}
                                  className="text-[#2252D6]"
                                />
                              </div>
                              <span className="text-neutral-500 text-sm font-medium leading-tight mt-0.5">
                                @
                                {rev.userName
                                  .toLowerCase()
                                  .replace(/\s+/g, "_")}
                              </span>
                            </div>
                          </div>
                          {isLandlord && (
                            <button
                              aria-label="Delete review"
                              onClick={(e) => {
                                e.stopPropagation();
                                setReviewToDelete(rev.id);
                              }}
                              className="p-1.5 text-neutral-400 text-red-500 bg-red-50 rounded-lg transition-colors cursor-pointer pointer-events-auto"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>

                        <p className="text-neutral-800 leading-relaxed text-base pt-1">
                          {rev.comment}
                        </p>

                        <div className="mt-auto pt-4 text-neutral-500">
                          <div className="text-sm font-medium">{rev.date}</div>
                        </div>
                      </div>
                    ))}
                </div>

                {listing.reviews.length > 4 && (
                  <div className="mt-8 flex">
                    <button
                      onClick={() =>
                        setShowAllReviewsMobile(!showAllReviewsMobile)
                      }
                      className="px-6 py-3 border-2 border-[#17294F] text-[#17294F] rounded-xl font-bold hover:bg-[#17294F]/5 transition flex items-center justify-center"
                    >
                      {showAllReviewsMobile ? "Show less" : "Show all"}
                    </button>
                  </div>
                )}
              </div>

              {hasCoords && (
                <div className="py-12 border-t border-gray-100 flex flex-col gap-8 mt-10">
                  <div className="flex items-start gap-6">
                    <div className="w-14 h-14 rounded-full bg-[#17294F] flex items-center justify-center shrink-0 shadow-lg">
                      <MapPin size={28} className="text-white" />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-neutral-900">
                        {listing.location}
                      </h3>
                      <p className="text-neutral-500 max-w-lg mt-1">
                        {listing.lat?.toFixed(4)}°, {listing.lng?.toFixed(4)}°
                      </p>
                    </div>
                  </div>

                  {/* Map View */}
                  <div
                    className="w-full h-[60vh] md:h-135 relative z-0 group cursor-pointer"
                    onClick={() => setIsMapModalOpen(true)}
                  >
                    <div className="absolute inset-0 z-20 group-hover:bg-black/5 transition-colors rounded-3xl" />
                    <Suspense
                      fallback={
                        <div className="w-full h-full bg-neutral-100 animate-pulse rounded-3xl" />
                      }
                    >
                      <MapTilerView
                        lat={listing.lat!}
                        lng={listing.lng!}
                        title={listing.title}
                        hideControls={isLandlordListingsOpen}
                      />
                    </Suspense>
                    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30">
                      <div className="bg-[#17294F] text-white px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl border border-white/20 backdrop-blur-md">
                        <Maximize size={16} />
                        <span className="text-[10px] font-black uppercase tracking-widest">
                          Click to Expand
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {displayHost && (
                <HostProfile
                  name={displayHost.name}
                  image={displayHost.image}
                  reviews={displayHost.reviews}
                  rating={displayHost.rating}
                  hostingDuration={displayHost.hostingDuration}
                  tenantCount={displayHost.tenantCount || 0}
                  onClick={handleHostProfileClick}
                />
              )}
            </div>

            {/* Booking Sidebar */}
            <div className="lg:col-span-1">
              <div className="sticky top-14 lg:top-20 flex flex-col gap-4 max-h-[calc(100dvh-120px)]">
                <div className="border border-gray-200 rounded-[2.5rem] py-8 px-8 shadow-2xl flex flex-col gap-5 bg-white overflow-y-auto min-h-0">
                  <div className="flex justify-between items-center bg-neutral-50 px-5 py-4 rounded-4xl border border-neutral-100 shrink-0">
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-black text-[#17294F]">
                        ₱{listing.price.toLocaleString()}
                      </span>
                      <span className="text-neutral-500 text-[11px] font-bold uppercase tracking-tight">
                        /month
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 bg-amber-50 px-3 py-1.5 rounded-full">
                      <Star
                        size={18}
                        className="fill-amber-400 text-amber-400"
                      />
                      <span className="text-base font-black text-neutral-900">
                        {listing.rating.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Landlord profile, name and contact number (tap-to-call also copies it) + socials */}
                  {listing.host && (
                    <div
                      data-testid="landlord-card"
                      className="flex items-center gap-3 bg-neutral-50 px-4 py-3 rounded-3xl border border-neutral-100 shrink-0"
                    >
                      <button
                        type="button"
                        onClick={handleHostProfileClick}
                        aria-label={`View landlord profile for ${listing.host.name}`}
                        className="shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#17294F]"
                      >
                        {listing.host.image && !brokenHostAvatar ? (
                          <img
                            src={listing.host.image}
                            alt={listing.host.name}
                            className="w-11 h-11 rounded-full object-cover ring-2 ring-neutral-100"
                            onError={() => setBrokenHostAvatar(true)}
                          />
                        ) : (
                          <span
                            className="flex w-11 h-11 rounded-full bg-[#17294F] ring-2 ring-neutral-100 items-center justify-center text-xs font-bold text-white"
                            aria-hidden="true"
                          >
                            {getInitials(listing.host.name)}
                          </span>
                        )}
                      </button>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={handleHostProfileClick}
                          className="flex items-center gap-1 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[#17294F]"
                        >
                          <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider">
                            Landlord
                          </span>
                          <span className="text-sm font-bold text-[#17294F] truncate">
                            {listing.host.name}
                          </span>
                          <BadgeCheck
                            size={14}
                            className="text-[#2252D6] shrink-0"
                            aria-hidden="true"
                          />
                        </button>
                        {hostMetaParts.length > 0 && (
                          <p className="text-[11px] font-medium text-neutral-500 truncate">
                            {hostMetaParts.join(" · ")}
                          </p>
                        )}
                        {listing.host.phone ? (
                          <a
                            href={`tel:${listing.host.phone.replace(/[^\d+]/g, "")}`}
                            onClick={(e) =>
                              handlePhoneClick(e, listing.host!.phone as string)
                            }
                            aria-label={`Call landlord ${listing.host.name} at ${listing.host.phone}`}
                            className="inline-flex items-center gap-1.5 py-0.5 text-sm font-bold text-[#17294F] rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[#17294F]"
                          >
                            <span
                              className="flex items-center justify-center w-6 h-6 rounded-full bg-[#17294F] text-white shrink-0"
                              aria-hidden="true"
                            >
                              {copiedContact === "Phone" ? (
                                <Check size={12} className="text-green-400" />
                              ) : (
                                <Phone size={12} />
                              )}
                            </span>
                            <span className="truncate">
                              {listing.host.phone}
                            </span>
                            {copiedContact === "Phone" && (
                              <span className="text-[10px] font-bold text-green-600">
                                Copied
                              </span>
                            )}
                          </a>
                        ) : (
                          <p className="py-0.5 text-sm font-medium text-neutral-400">
                            No contact number provided
                          </p>
                        )}
                        <div className="flex items-center gap-1.5 mt-1.5">
                          {hostSocials.map(({ label, href, Icon }) => {
                            const safeHref =
                              href && isSafeSocialUrl(href) ? href : null;
                            return safeHref ? (
                              <a
                                key={label}
                                href={safeHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Landlord on ${label}`}
                                className="flex items-center justify-center w-7 h-7 rounded-full bg-white border border-neutral-200 text-[#17294F] hover:text-[#2252D6] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#17294F]"
                              >
                                <Icon size={14} aria-hidden="true" />
                              </a>
                            ) : (
                              <span
                                key={label}
                                aria-label={`${label} not provided`}
                                aria-disabled="true"
                                title={`${label} not provided by landlord`}
                                className="flex items-center justify-center w-7 h-7 rounded-full bg-white border border-neutral-200 text-neutral-300 cursor-not-allowed"
                              >
                                <Icon size={14} aria-hidden="true" />
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Current tenants: overlapping avatar stack that fans out on hover */}
                  {currentTenants.length > 0 && (
                    <div
                      data-testid="current-tenants"
                      className="flex items-center gap-3 bg-neutral-50 px-4 py-3 rounded-3xl border border-neutral-100 shrink-0"
                    >
                      <div
                        className="flex -space-x-2 hover:space-x-1 transition-all duration-300 ease-in-out shrink-0"
                        role="group"
                        aria-label={`Current tenants: ${currentTenants.map((t) => t.name).join(", ")}`}
                      >
                        {currentTenants.slice(0, 4).map((t) => (
                          <span
                            key={t.id}
                            title={t.name}
                            className="flex w-10 h-10 rounded-full overflow-hidden bg-[#b6e3f4] ring-2 ring-white transition-all duration-300 ease-in-out items-center justify-center text-xs font-bold text-[#17294F]"
                          >
                            {t.image && !brokenTenantAvatars.has(t.id) ? (
                              <img
                                src={t.image}
                                alt={t.name}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover"
                                onError={() =>
                                  setBrokenTenantAvatars((prev) =>
                                    new Set(prev).add(t.id),
                                  )
                                }
                              />
                            ) : (
                              getInitials(t.name)
                            )}
                          </span>
                        ))}
                        {currentTenants.length > 4 && (
                          <span
                            aria-label={`${currentTenants.length - 4} more tenants`}
                            className="flex w-10 h-10 rounded-full bg-neutral-800 text-white text-xs font-bold items-center justify-center ring-2 ring-white transition-all duration-300 ease-in-out"
                          >
                            +{currentTenants.length - 4}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#17294F]">
                          Current tenants
                        </p>
                        <p className="text-[11px] font-medium text-neutral-500">
                          {currentTenants.length}{" "}
                          {currentTenants.length === 1 ? "tenant" : "tenants"}{" "}
                          staying here
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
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
      {isMapModalOpen && (
        <div className="fixed inset-0 z-500 flex items-center justify-center p-0 md:p-10">
          <div
            onClick={() => setIsMapModalOpen(false)}
            className="absolute inset-0 bg-black/90 backdrop-blur-xl"
          />
          <div className="relative w-full h-full md:max-w-6xl md:max-h-[85vh] bg-white md:rounded-[3rem] overflow-hidden shadow-[0_0_100px_rgba(0,0,0,0.5)] flex flex-col">
            <div className="absolute top-6 left-6 z-600">
              <button
                onClick={() => setIsMapModalOpen(false)}
                className="p-2 bg-white/90 backdrop-blur-md rounded-full shadow-lg pointer-events-auto"
              >
                <ArrowLeft size={24} className="text-neutral-900" />
              </button>
            </div>

            <div className="flex-1 w-full h-full">
              <Suspense
                fallback={
                  <div className="w-full h-full bg-neutral-100 animate-pulse" />
                }
              >
                <MapTilerView
                  lat={listing.lat!}
                  lng={listing.lng!}
                  title={listing.title}
                  loadImmediately={true}
                  hideControls={isLandlordListingsOpen}
                />
              </Suspense>
            </div>

            <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-600 w-full px-6 flex justify-center">
              <div className="bg-neutral-900/60 backdrop-blur-xl rounded-2xl p-2.5 shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-white/5 w-fit flex items-center gap-3.5 cursor-default">
                <div className="w-8 h-8 bg-[#2252D6] rounded-xl flex items-center justify-center shadow-lg shrink-0">
                  <Navigation size={16} className="text-white fill-white/20" />
                </div>
                <div className="flex flex-col pr-2">
                  <h4 className="text-xs font-black text-white leading-tight">
                    {listing.location}
                  </h4>
                  <p className="text-[8px] font-bold text-white/30 mt-0.5 uppercase tracking-wider">
                    {listing.lat?.toFixed(4)}°, {listing.lng?.toFixed(4)}°
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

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

      {selectedReview && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setSelectedReview(null)}
        >
          <div
            className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center gap-3">
                <img
                  src={selectedReview.userImage}
                  loading="lazy"
                  className="w-12 h-12 rounded-full object-cover bg-neutral-100 ring-2 ring-white shadow-sm"
                  alt={selectedReview.userName}
                />
                <div className="flex flex-col">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-neutral-900 text-base leading-tight">
                      {selectedReview.userName}
                    </span>
                    <BadgeCheck size={18} className="text-[#2252D6]" />
                  </div>
                  <span className="text-neutral-500 text-sm font-medium leading-tight mt-0.5">
                    @
                    {selectedReview.userName.toLowerCase().replace(/\s+/g, "_")}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {isLandlord && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setReviewToDelete(selectedReview.id);
                    }}
                    className="p-2 text-neutral-400 text-red-500 bg-red-50 rounded-full transition-colors focus:outline-none cursor-pointer"
                    aria-label="Delete review"
                  >
                    <Trash2 size={20} />
                  </button>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedReview(null);
                  }}
                  className="p-2 bg-neutral-200 rounded-full transition-colors focus:outline-none"
                >
                  <X size={20} className="text-neutral-600" />
                </button>
              </div>
            </div>

            <p className="text-neutral-800 leading-relaxed text-base md:text-lg">
              {selectedReview.comment}
            </p>

            <div className="mt-8 text-neutral-500 text-sm font-medium">
              {selectedReview.date}
            </div>
          </div>
        </div>
      )}

      {reviewToDelete && (
        <div
          className="fixed inset-0 z-200 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setReviewToDelete(null)}
        >
          <div
            className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-neutral-900 mb-2">
              Delete review?
            </h3>
            <p className="text-neutral-500 text-sm mb-6">
              This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setReviewToDelete(null)}
                className="flex-1 px-4 py-2.5 border border-neutral-200 rounded-xl font-semibold text-neutral-700 bg-neutral-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteReview(reviewToDelete)}
                className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-xl font-semibold transition cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
