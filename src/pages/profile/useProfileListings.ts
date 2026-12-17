// @context: Profile page listings hook — listings/bookings/favorites state
// @purpose: Owns my-listings, saved houses/landlords, bookings/tenant infos,
//           editing-listing + photo-gallery state, and their handlers for
//           Profile.tsx (extracted verbatim from Profile.tsx).
// @behavior: Loads favorites + bookings on mount (sets loadingProfileData
//            false when done); landlords fetch their own listings; dev-only
//            mock fallbacks (?mock=1) populate empty sections.

import { useCallback, useEffect, useState } from "react";

import type { Listing, Roommate, TenantInfo } from "../../types";
import type { LegacyUser } from "../../lib/AuthContext";
import { useToast } from "../../components/ToastProvider";
import { getListings, updateListing } from "../../lib/api/listings";
import {
  MOCK_DATA_ENABLED,
  MOCK_LISTINGS,
  MOCK_SAVED_LANDLORDS,
  MOCK_TENANTS,
} from "../../lib/mockData";
import { getSupabase } from "../../lib/supabaseClient";

interface FavoriteRow {
  property_id: string;
}

interface ProfileBookingRow {
  id: string;
  tenant_id: string;
  status: string | null;
  move_in_date: string | null;
  profiles: {
    full_name: string | null;
    phone: string | null;
    avatar_url: string | null;
  } | null;
  rooms: {
    name?: string | null;
    property_id?: string | null;
    properties: {
      id: string;
      title: string | null;
      owner_id: string | null;
    } | null;
  } | null;
}

interface OwnedPropertyRow {
  id: string;
}

export function useProfileListings(
  user: LegacyUser | null,
  isLandlord: boolean,
) {
  const { showToast } = useToast();

  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [loadingListings, setLoadingListings] = useState(true);
  const [loadingProfileData, setLoadingProfileData] = useState(true);
  const [editingListing, setEditingListing] = useState<Listing | null>(null);

  const [listingVisibility, setListingVisibility] = useState<
    Record<string, boolean>
  >({});

  const [isPhotoGalleryOpen, setIsPhotoGalleryOpen] = useState(false);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);

  const [tenantInfos, setTenantInfos] = useState<TenantInfo[]>([]);
  const [savedHouses, setSavedHouses] = useState<Listing[]>([]);
  const [savedRoommates] = useState<Roommate[]>([]);
  const [bookingListings, setBookingListings] = useState<Listing[]>([]);
  const [savedLandlords, setSavedLandlords] = useState<
    {
      id: string;
      name: string;
      image: string;
      listings: number;
      rating: number;
    }[]
  >([]);

  // Dev-only mock preview (?mock=1): derived fallbacks so stat counts, the
  // living-space section, and the Saved modals render populated.
  const effectiveSavedHouses =
    MOCK_DATA_ENABLED && savedHouses.length === 0
      ? MOCK_LISTINGS.slice(0, 2)
      : savedHouses;
  const effectiveBookingListings =
    MOCK_DATA_ENABLED && bookingListings.length === 0
      ? MOCK_LISTINGS.slice(0, 1)
      : bookingListings;
  const effectiveSavedLandlords =
    MOCK_DATA_ENABLED && savedLandlords.length === 0
      ? MOCK_SAVED_LANDLORDS
      : savedLandlords;
  const effectiveTenantInfos =
    MOCK_DATA_ENABLED && tenantInfos.length === 0 ? MOCK_TENANTS : tenantInfos;

  useEffect(() => {
    (async () => {
      try {
        const sb = getSupabase();
        const {
          data: { user: favUser },
        } = await sb.auth.getUser();
        if (favUser) {
          const { data: listings } = await getListings();
          const { data: favs } = await sb
            .from("favorites")
            .select("property_id")
            .eq("user_id", favUser.id);
          const favIds = new Set(
            (favs ?? []).map((f: FavoriteRow) => f.property_id),
          );
          const saved = listings.filter((l) => favIds.has(l.id));
          setSavedHouses(saved);
          // Saved landlords = distinct owners of favorited listings.
          if (favIds.size > 0) {
            const { data: favProps } = await sb
              .from("properties")
              .select("id, owner_id, rating_avg")
              .in("id", [...favIds]);
            const ownerIds = [
              ...new Set((favProps ?? []).map((p) => p.owner_id)),
            ];
            if (ownerIds.length > 0) {
              const { data: owners } = await sb
                .from("public_profiles")
                .select("id, full_name, avatar_url")
                .in("id", ownerIds);
              const countByOwner = new Map<string, number>();
              const ratingByOwner = new Map<string, number[]>();
              for (const p of favProps ?? []) {
                countByOwner.set(
                  p.owner_id,
                  (countByOwner.get(p.owner_id) ?? 0) + 1,
                );
                if (p.rating_avg) {
                  ratingByOwner.set(p.owner_id, [
                    ...(ratingByOwner.get(p.owner_id) ?? []),
                    Number(p.rating_avg),
                  ]);
                }
              }
              setSavedLandlords(
                (owners ?? []).map((o) => ({
                  id: o.id,
                  name: o.full_name ?? "Landlord",
                  image: o.avatar_url ?? "",
                  listings: countByOwner.get(o.id) ?? 0,
                  rating: (() => {
                    const rs = ratingByOwner.get(o.id) ?? [];
                    return rs.length
                      ? rs.reduce((a, b) => a + b, 0) / rs.length
                      : 0;
                  })(),
                })),
              );
            }
          }
        }
      } catch {
        /* empty */
      }
      try {
        const sb = getSupabase();
        const { data: userData } = await sb.auth.getUser();
        if (userData.user) {
          const { data: bookings } = await sb
            .from("bookings")
            .select(
              "*, profiles:tenant_id(full_name, phone, avatar_url), rooms:room_id(name, properties:property_id(id, title, owner_id))",
            );
          setTenantInfos(
            (bookings ?? [])
              .filter(
                (b: ProfileBookingRow) =>
                  b.rooms?.properties?.owner_id === userData.user!.id ||
                  b.tenant_id === userData.user!.id,
              )
              .map((b: ProfileBookingRow) => ({
                id: b.id,
                name: b.profiles?.full_name ?? "Tenant",
                image: b.profiles?.avatar_url ?? "",
                email: "",
                phone: b.profiles?.phone ?? undefined,
                moveInDate: b.move_in_date ?? "",
                status:
                  b.status === "cancelled"
                    ? "moved_out"
                    : b.status === "active"
                      ? "active"
                      : "leaving",
                paymentStatus: "pending" as const,
                bookingStatus: b.status ?? undefined,
                propertyId:
                  b.rooms?.properties?.id ?? b.rooms?.property_id ?? undefined,
              })),
          );
          const bookingPropertyIds = new Set(
            (bookings ?? [])
              .filter(
                (b: ProfileBookingRow) => b.tenant_id === userData.user!.id,
              )
              .map(
                (b: ProfileBookingRow) =>
                  b.rooms?.properties?.id ?? b.rooms?.property_id,
              )
              .filter(Boolean),
          );
          if (bookingPropertyIds.size > 0) {
            const { data: allListings } = await getListings();
            setBookingListings(
              allListings.filter((l) => bookingPropertyIds.has(l.id)),
            );
          }
        }
      } catch {
        /* empty */
      }
      setLoadingProfileData(false);
    })();
  }, []);

  const getTenantsForListing = useCallback(
    (listingId: string): TenantInfo[] =>
      effectiveTenantInfos.filter((t) => t.propertyId === listingId),
    [effectiveTenantInfos],
  );

  const handleOpenGallery = (
    listing: Listing | null,
    fallbackSrc: string = "",
  ) => {
    let imgs: string[] = [];
    if (
      listing?.gallery &&
      Array.isArray(listing.gallery) &&
      listing.gallery.length > 0
    ) {
      imgs = listing.gallery;
    } else if (listing?.image) {
      imgs = [listing.image];
    } else if (fallbackSrc) {
      imgs = [fallbackSrc];
    }
    if (imgs.length === 0) return;
    setGalleryImages(imgs);
    setIsPhotoGalleryOpen(true);
  };

  useEffect(() => {
    if (myListings.length > 0) {
      const initial: Record<string, boolean> = {};
      myListings.forEach((l) => {
        initial[l.id] = l.isActive !== false;
      });
      setListingVisibility(initial);
    }
  }, [myListings]);

  const handleToggleListing = useCallback(
    async (listingId: string) => {
      const currentVisible = listingVisibility[listingId] !== false;
      const newVisible = !currentVisible;
      setListingVisibility((prev) => ({ ...prev, [listingId]: newVisible }));
      setMyListings((prev) =>
        prev.map((l) =>
          l.id === listingId ? { ...l, isActive: newVisible } : l,
        ),
      );
      const { error } = await updateListing(listingId, {
        isActive: newVisible,
      });
      if (error) {
        setListingVisibility((prev) => ({
          ...prev,
          [listingId]: currentVisible,
        }));
        setMyListings((prev) =>
          prev.map((l) =>
            l.id === listingId ? { ...l, isActive: currentVisible } : l,
          ),
        );
        showToast("Failed to update listing", "error");
      } else {
        showToast(
          newVisible ? "Listing is now active" : "Listing hidden from search",
          "success",
        );
      }
    },
    [listingVisibility, showToast],
  );

  /** Tenant cancels their own pending/approved application (guarded by
   *  the guard_booking_decision trigger; landlord gets notified). */
  const handleCancelBooking = useCallback(
    async (bookingId: string) => {
      const previous = tenantInfos;
      setTenantInfos((prev) =>
        prev.map((t) =>
          t.id === bookingId
            ? { ...t, status: "moved_out" as const, bookingStatus: "cancelled" }
            : t,
        ),
      );
      const { error } = await getSupabase()
        .from("bookings")
        .update({ status: "cancelled" })
        .eq("id", bookingId);
      if (error) {
        setTenantInfos(previous);
        showToast(error.message, "error");
        return;
      }
      showToast("Application cancelled", "success");
    },
    [tenantInfos, showToast],
  );

  const fetchMyListings = useCallback(async () => {
    if (!user) return;
    setLoadingListings(true);
    try {
      // Includes archived listings so the visibility toggle can bring
      // them back; property_cards only returns published ones.
      const { getOwnerListings } = await import("../../lib/api/listings");
      const { data } = await getOwnerListings(user.id);
      setMyListings(data);
    } catch {
      setMyListings([]);
    }
    setLoadingListings(false);
  }, [user]);

  useEffect(() => {
    if (user && isLandlord) {
      fetchMyListings();
    }
  }, [user, isLandlord, fetchMyListings]);

  // Dev-only mock preview: landlord with no listings sees populated cards.
  useEffect(() => {
    if (
      MOCK_DATA_ENABLED &&
      isLandlord &&
      !loadingListings &&
      myListings.length === 0
    ) {
      setMyListings(MOCK_LISTINGS.slice(0, 2));
    }
  }, [isLandlord, loadingListings, myListings.length]);

  return {
    myListings,
    loadingListings,
    loadingProfileData,
    editingListing,
    setEditingListing,
    listingVisibility,
    isPhotoGalleryOpen,
    setIsPhotoGalleryOpen,
    galleryImages,
    tenantInfos,
    savedHouses,
    savedRoommates,
    bookingListings,
    savedLandlords,
    effectiveSavedHouses,
    effectiveBookingListings,
    effectiveSavedLandlords,
    effectiveTenantInfos,
    getTenantsForListing,
    handleOpenGallery,
    handleToggleListing,
    handleCancelBooking,
    fetchMyListings,
  };
}
