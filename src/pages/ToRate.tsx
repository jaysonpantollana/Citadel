// @context: To Rate page — rate properties from "My Living Space"
// @purpose: Allows tenants to add star ratings and comments for properties they are registered in
// @behavior: Shows reservation list with rating form (stars + comment); submitted ratings shown as review cards
// @dependencies: lucide-react, useNavigate, BottomNav, ToastProvider, shared reservations

import { useState, useEffect, useRef, lazy, Suspense } from "react";
import {
  Star,
  MapPin,
  Send,
  Users,
  ChevronDown,
  User,
  Loader2,
} from "lucide-react";

import { useToast } from "../components/ToastProvider";
const PhotoCarouselOverlay = lazy(() =>
  import("../components/PhotoCarouselOverlay").then((m) => ({
    default: m.PhotoCarouselOverlay,
  })),
);
import { getSupabase, storageUrl } from "../lib/supabaseClient";
import { ToRateSkeleton } from "../components/skeleton/ToRateSkeleton";
import PageHeader from "../components/ui/PageHeader";
import { purgeLegacyProfileKeys } from "../lib/legacyProfileKeys";

interface TenantRef {
  name: string;
  image: string;
}
interface Reservation {
  id: string;
  bookingId: string;
  propertyId: string;
  title: string;
  location: string;
  image: string;
  gallery: string[];
  price: number;
  rating: number;
  reviewCount: number;
  amenities: string[];
  available: string;
  tenants: TenantRef[];
}

interface BookingPropertyRow {
  id: string;
  room_id: string;
  monthly_price_snapshot: number | null;
  rooms: {
    monthly_price: number | null;
    property_id: string | null;
    properties: {
      id?: string;
      title: string | null;
      address: string | null;
      barangay: string | null;
      city: string | null;
      rating_avg: number | null;
      review_count: number | null;
    } | null;
  } | null;
}

interface BookingTenantRow {
  // PostgREST many-to-one embeds arrive as an object at runtime, but
  // supabase-js infers an array here — accept both shapes.
  profiles:
    | {
        full_name: string | null;
        avatar_url: string | null;
      }
    | {
        full_name: string | null;
        avatar_url: string | null;
      }[]
    | null;
}

interface RatingData {
  rating: number;
  comment: string;
  isAnonymous: boolean;
}

function getAnonymousName(_propertyId: string): string {
  return "Anonymous member";
}

export default function ToRate() {
  const { showToast } = useToast();
  const [ratings, setRatings] = useState<Record<string, RatingData>>({});

  const [isAnonymous, setIsAnonymous] = useState<Record<string, boolean>>({});
  const [isRatingExpanded, setIsRatingExpanded] = useState<
    Record<string, boolean>
  >({});
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [galleryIndex, setGalleryIndex] = useState(0);

  const [realUserName, setRealUserName] = useState("You");
  const [realAvatarUrl, setRealAvatarUrl] = useState("");
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loadingReservations, setLoadingReservations] = useState(true);
  const [submittedIds, setSubmittedIds] = useState<Record<string, boolean>>({});
  const [submittingIds, setSubmittingIds] = useState<Record<string, boolean>>(
    {},
  );
  const submittingRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const sb = getSupabase();
        const { data: userData } = await sb.auth.getUser();
        if (!userData.user || cancelled) return;
        const { data: myProfile } = await sb
          .from("profiles")
          .select("full_name, avatar_url")
          .eq("id", userData.user.id)
          .maybeSingle();
        if (cancelled) return;
        if (myProfile?.avatar_url) setRealAvatarUrl(myProfile.avatar_url);
        if (myProfile?.full_name) setRealUserName(myProfile.full_name);
        else if (userData.user.email)
          setRealUserName(userData.user.email.split("@")[0]);
        const { data: bookings } = await sb
          .from("bookings")
          .select(
            "*, rooms:room_id(monthly_price, property_id, properties:property_id(title, address, barangay, city, rating_avg, review_count))",
          )
          .eq("tenant_id", userData.user.id);
        const mapped: Reservation[] = [];
        for (const b of (bookings ?? []) as BookingPropertyRow[]) {
          const prop = b.rooms?.properties;
          const roomPropertyId = b.rooms?.property_id;
          if (!prop || !roomPropertyId) continue;
          const [{ data: images }, { data: propertyRooms }] = await Promise.all(
            [
              sb
                .from("property_images")
                .select("*")
                .eq("property_id", prop.id ?? roomPropertyId)
                .order("sort_order"),
              sb.from("rooms").select("id").eq("property_id", roomPropertyId),
            ],
          );
          const gallery = (images ?? []).map((i) => storageUrl(i.storage_path));
          const roomIds = (propertyRooms ?? []).map((r) => r.id);
          const { data: allBookings } = roomIds.length
            ? await sb
                .from("bookings")
                .select("tenant_id, profiles:tenant_id(full_name, avatar_url)")
                .in("room_id", roomIds)
            : { data: [] };
          mapped.push({
            id: prop.id ?? b.id,
            bookingId: b.id,
            propertyId: prop.id ?? roomPropertyId,
            title: prop.title ?? "Property",
            location: [prop.address, prop.barangay, prop.city]
              .filter(Boolean)
              .join(", "),
            image: gallery[0] ?? "",
            gallery,
            price: b.rooms?.monthly_price ?? b.monthly_price_snapshot ?? 0,
            rating: Number(prop.rating_avg ?? 0),
            reviewCount: prop.review_count ?? 0,
            amenities: [],
            available: "",
            tenants: (allBookings ?? []).map((x: BookingTenantRow) => {
              const prof = Array.isArray(x.profiles)
                ? x.profiles[0]
                : x.profiles;
              return {
                name: prof?.full_name ?? "Tenant",
                image: prof?.avatar_url ?? "",
              };
            }),
          });
        }
        if (cancelled) return;
        setReservations(mapped);
      } catch {
        /* signed out / not configured */
      } finally {
        if (!cancelled) setLoadingReservations(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    purgeLegacyProfileKeys();
  }, []);

  useEffect(() => {
    document.title = "To Rate | CITADEL";
  }, []);

  const handleRatingChange = (propertyId: string, value: number) => {
    setRatings((prev) => ({
      ...prev,
      [propertyId]: {
        ...prev[propertyId],
        rating: value,
        comment: prev[propertyId]?.comment || "",
        isAnonymous: prev[propertyId]?.isAnonymous || false,
      },
    }));
  };

  const handleCommentChange = (propertyId: string, comment: string) => {
    setRatings((prev) => ({
      ...prev,
      [propertyId]: {
        ...prev[propertyId],
        comment,
        rating: prev[propertyId]?.rating || 0,
        isAnonymous: prev[propertyId]?.isAnonymous || false,
      },
    }));
  };

  const handleAnonymousToggle = (propertyId: string) => {
    setIsAnonymous((prev) => {
      const newValue = !prev[propertyId];
      setRatings((prevRatings) => ({
        ...prevRatings,
        [propertyId]: {
          ...prevRatings[propertyId],
          isAnonymous: newValue,
          rating: prevRatings[propertyId]?.rating || 0,
          comment: prevRatings[propertyId]?.comment || "",
        },
      }));
      return { ...prev, [propertyId]: newValue };
    });
  };

  const handleSubmit = async (propertyId: string, propertyTitle: string) => {
    const data = ratings[propertyId];
    if (!data || data.rating === 0) {
      showToast("Please select a star rating", "error");
      return;
    }
    if (submittingRef.current.has(propertyId)) return;
    submittingRef.current.add(propertyId);
    setSubmittingIds((prev) => ({ ...prev, [propertyId]: true }));
    try {
      const sb = getSupabase();
      const { data: userData } = await sb.auth.getUser();
      const res = reservations.find((r) => r.id === propertyId);
      if (!userData.user || !res)
        throw new Error("You must be signed in to submit a review");
      const { error } = await sb.from("reviews").insert({
        booking_id: res.bookingId,
        reviewer_id: userData.user.id,
        property_id: res.propertyId,
        rating_overall: data.rating,
        rating_cleanliness: data.rating,
        rating_location: data.rating,
        rating_value: data.rating,
        comment: data.comment,
      });
      if (error) throw error;
    } catch (e) {
      showToast(
        e instanceof Error ? e.message : "Failed to submit review",
        "error",
      );
      return;
    } finally {
      submittingRef.current.delete(propertyId);
      setSubmittingIds((prev) => {
        const next = { ...prev };
        delete next[propertyId];
        return next;
      });
    }
    const anonymityText = data.isAnonymous ? " (Anonymous)" : "";
    showToast(
      `Rated "${propertyTitle}" — ${data.rating} star${data.rating > 1 ? "s" : ""}${anonymityText}`,
      "success",
    );
    setSubmittedIds((prev) => ({ ...prev, [propertyId]: true }));
    setIsRatingExpanded((prev) => ({ ...prev, [propertyId]: false }));
  };

  const handleOpenGallery = (images: string[], index: number) => {
    setGalleryImages(images);
    setGalleryIndex(index);
    setIsGalleryOpen(true);
  };

  return (
    <div className="min-h-dvh bg-grouped pb-24">
      <PageHeader title="To Rate" />

      {/* Property list */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        {loadingReservations ? (
          <ToRateSkeleton />
        ) : reservations.length === 0 ? (
          <p className="py-16 text-center text-neutral-500">
            No reservations to rate yet.
          </p>
        ) : (
          reservations.map((res) => {
            const submitted = Boolean(submittedIds[res.id]);
            const submitting = Boolean(submittingIds[res.id]);
            const anon = isAnonymous[res.id] || false;
            const displayName = anon ? getAnonymousName(res.id) : realUserName;
            return (
              <div key={res.id} className="space-y-5">
                {/* Listing card */}
                <div className="bg-white rounded-3xl md:rounded-4xl p-3 md:p-4 flex flex-col lg:flex-row gap-4 md:gap-6 shadow-[0_0_2px_rgb(0,0,0,0.04),0_0_30px_rgb(0,0,0,0.05)] border border-neutral-100 mx-auto max-w-85 md:max-w-none w-full">
                  <div
                    className="w-full lg:w-95 aspect-4/3 lg:aspect-auto h-auto lg:h-65 relative overflow-hidden rounded-2xl md:rounded-3xl group cursor-zoom-in shrink-0"
                    onClick={() =>
                      handleOpenGallery([res.image, ...res.gallery], 0)
                    }
                  >
                    <img
                      src={res.image}
                      alt={res.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors pointer-events-none" />
                  </div>
                  <div className="flex-1 flex flex-col justify-between py-1 px-1 md:py-2 md:px-2 md:pr-4">
                    <div>
                      <div className="flex flex-col sm:flex-row justify-between items-start gap-2 md:gap-4 mb-2">
                        <h3 className="text-lg md:text-2xl font-bold text-neutral-900 tracking-tight leading-tight">
                          {res.title}
                        </h3>
                        <span className="bg-[#4E4F50] text-white text-[9px] md:text-xs font-bold px-2.5 py-1 md:px-3 md:py-1.5 rounded-full uppercase tracking-wider whitespace-nowrap self-start sm:self-auto">
                          {res.available}
                        </span>
                      </div>
                      <p className="text-neutral-500 text-xs md:text-base mb-3 md:mb-4 flex items-center gap-1">
                        <MapPin size={16} className="shrink-0" /> {res.location}
                      </p>
                      <div className="flex flex-wrap items-center gap-4">
                        <div className="flex items-center gap-1 bg-white border border-neutral-100 px-3 py-1 rounded-full shadow-sm">
                          <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                          <span className="text-sm font-bold text-neutral-800">
                            {res.rating.toFixed(2)}
                          </span>
                          <span className="text-sm text-neutral-400">
                            ({res.reviewCount})
                          </span>
                        </div>
                        <div className="flex gap-2">
                          {res.amenities.map((amenity) => (
                            <span
                              key={amenity}
                              className="px-4 py-1.5 border border-neutral-200 rounded-full text-xs font-bold text-neutral-700"
                            >
                              {amenity}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="mt-4 pt-3 border-t border-neutral-100">
                        <div className="flex items-center gap-2 mb-2">
                          <Users size={16} className="text-neutral-600" />
                          <span className="text-xs font-bold text-neutral-800 uppercase tracking-wider">
                            Tenants
                          </span>
                        </div>
                        <div className="flex items-center">
                          {res.tenants.slice(0, 4).map((t, i) => (
                            <div
                              key={i}
                              className="w-9 h-9 rounded-full bg-[#17294F]/10 flex items-center justify-center border-2 border-white shadow-sm cursor-pointer hover:ring-2 hover:ring-[#17294F] hover:ring-offset-1 transition-all overflow-hidden"
                              style={{
                                marginLeft: i > 0 ? "-8px" : "0",
                                zIndex: res.tenants.length - i,
                              }}
                              title={t.name}
                            >
                              {t.image && (
                                <img
                                  src={t.image}
                                  alt={t.name}
                                  className="w-full h-full object-cover"
                                />
                              )}
                            </div>
                          ))}
                          {res.tenants.length > 4 && (
                            <span
                              className="w-9 h-9 rounded-full bg-[#4E4F50] text-white text-[10px] font-bold flex items-center justify-center border-2 border-white shadow-sm cursor-pointer hover:bg-[#3a3b3c] transition-colors"
                              style={{ marginLeft: "-8px", zIndex: 0 }}
                            >
                              +{res.tenants.length - 4}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mt-8 md:mt-0 pt-4 border-t border-neutral-50 lg:border-none lg:pt-0">
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl md:text-[28px] font-black text-black">
                          ₱{res.price.toLocaleString()}
                        </span>
                        <span className="text-sm md:text-base font-medium text-neutral-500">
                          /month
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Rating card */}
                <div
                  className={
                    submitted || isRatingExpanded[res.id]
                      ? "bg-white rounded-3xl md:rounded-4xl p-4 md:p-5 shadow-[0_0_2px_rgb(0,0,0,0.04),0_0_30px_rgb(0,0,0,0.05)] border border-neutral-100"
                      : ""
                  }
                >
                  {submitted ? (
                    <div className="bg-green-50 border border-green-200 rounded-2xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              size={16}
                              className={
                                s <= (ratings[res.id]?.rating || 0)
                                  ? "text-amber-400 fill-amber-400"
                                  : "text-neutral-300"
                              }
                            />
                          ))}
                        </div>
                        <span className="text-sm font-bold text-green-800">
                          {ratings[res.id]?.isAnonymous
                            ? "Anonymous review"
                            : "Your review"}
                        </span>
                      </div>
                      <p className="text-sm text-green-900">
                        {ratings[res.id]?.comment}
                      </p>
                      <button
                        onClick={() => {
                          setRatings((prev) => {
                            const next = { ...prev };
                            delete next[res.id];
                            return next;
                          });
                          setIsAnonymous((prev) => {
                            const next = { ...prev };
                            delete next[res.id];
                            return next;
                          });
                          setSubmittedIds((prev) => {
                            const next = { ...prev };
                            delete next[res.id];
                            return next;
                          });
                        }}
                        className="mt-3 text-xs font-semibold text-green-700 hover:text-green-900 underline cursor-pointer"
                      >
                        Edit review
                      </button>
                    </div>
                  ) : isRatingExpanded[res.id] ? (
                    <>
                      {/* Header with identity + title + collapse */}
                      <div
                        className="flex items-center justify-between cursor-pointer pb-3 mb-4 border-b border-neutral-100"
                        onClick={() =>
                          setIsRatingExpanded((prev) => ({
                            ...prev,
                            [res.id]: false,
                          }))
                        }
                      >
                        <div className="flex items-center gap-2.5">
                          {anon ? (
                            <span
                              className="w-8 h-8 rounded-full bg-neutral-200 flex items-center justify-center shrink-0"
                              aria-hidden="true"
                            >
                              <User size={16} className="text-neutral-500" />
                            </span>
                          ) : realAvatarUrl ? (
                            <img
                              src={realAvatarUrl}
                              alt={realUserName}
                              loading="lazy"
                              decoding="async"
                              className="w-8 h-8 rounded-full object-cover shrink-0"
                            />
                          ) : (
                            <span
                              className="w-8 h-8 rounded-full bg-neutral-200 flex items-center justify-center font-bold text-[#17294F] shrink-0"
                              aria-hidden="true"
                            >
                              {realUserName.charAt(0).toUpperCase()}
                            </span>
                          )}
                          <span className="text-sm font-semibold text-neutral-800">
                            {displayName}
                          </span>
                          <button
                            role="switch"
                            aria-checked={anon}
                            aria-label="Toggle anonymous posting"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAnonymousToggle(res.id);
                            }}
                            className={`relative w-11 h-6 rounded-full transition-colors duration-300 cursor-pointer shrink-0 ${anon ? "bg-[#4E4F50]" : "bg-neutral-300"}`}
                          >
                            <div
                              className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-all duration-300 ${anon ? "left-6" : "left-1"}`}
                            />
                          </button>
                        </div>
                        <ChevronDown
                          size={24}
                          className="text-neutral-400 rotate-180 transition-transform mr-4"
                        />
                      </div>

                      <p className="text-sm font-bold text-neutral-800 mt-6 mb-2">
                        Rate your living experience
                      </p>

                      {/* Stars */}
                      <div className="flex items-center gap-1.5 mb-5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => handleRatingChange(res.id, star)}
                            className="p-0.5 cursor-pointer"
                          >
                            <Star
                              size={28}
                              className={`transition-colors ${
                                star <= (ratings[res.id]?.rating || 0)
                                  ? "text-amber-400 fill-amber-400"
                                  : "text-neutral-300"
                              }`}
                            />
                          </button>
                        ))}
                        {ratings[res.id]?.rating > 0 && (
                          <span className="ml-2 text-sm font-semibold text-neutral-600">
                            {ratings[res.id].rating}/5
                          </span>
                        )}
                      </div>

                      {/* Comment */}
                      <textarea
                        value={ratings[res.id]?.comment || ""}
                        onChange={(e) =>
                          handleCommentChange(res.id, e.target.value)
                        }
                        placeholder="Write a comment about your experience..."
                        rows={3}
                        className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 rounded-2xl text-sm text-neutral-800 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#17294F]/30 focus:border-[#17294F] resize-none transition-all mb-4"
                      />

                      {/* Submit */}
                      <div className="flex justify-center">
                        <button
                          onClick={() => handleSubmit(res.id, res.title)}
                          disabled={submitting}
                          aria-busy={submitting}
                          className="flex items-center justify-center gap-2 px-8 py-3 bg-[#17294F] text-white text-sm font-bold rounded-2xl hover:bg-[#1e3466] transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          {submitting ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : (
                            <Send size={16} />
                          )}
                          Submit Rating
                        </button>
                      </div>
                    </>
                  ) : (
                    <button
                      onClick={() =>
                        setIsRatingExpanded((prev) => ({
                          ...prev,
                          [res.id]: true,
                        }))
                      }
                      className="mx-auto flex items-center justify-center gap-2 px-6 py-3 bg-[#17294F] text-white rounded-full cursor-pointer hover:bg-[#1e3466] transition-colors"
                    >
                      <span className="text-sm font-bold">Add review</span>
                      <ChevronDown size={18} className="transition-transform" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {isGalleryOpen && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-100 bg-black/80 flex items-center justify-center">
              <div className="text-white animate-pulse">Loading gallery...</div>
            </div>
          }
        >
          <PhotoCarouselOverlay
            isOpen={isGalleryOpen}
            images={galleryImages}
            initialIndex={galleryIndex}
            onClose={() => setIsGalleryOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
