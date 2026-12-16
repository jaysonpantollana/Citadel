// @context: Profile page — user account and settings (orchestrator)
// @purpose: Wires profile data hook + listings/bookings state to section
//           components under ./profile/ (hero, stats, properties, settings,
//           modals). Profile PII lives in Supabase `profiles` / component
//           state only — never localStorage (see ./profile/useProfileData).
// @behavior: Opens EditProfileModal, LandlordSignupModal, LogoutModal, InquiriesModal, StatCardModal (via ProfileModals)

import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";

import { Listing, TenantInfo } from "../types";
import { MessageSquare, Star, Settings, Bell } from "lucide-react";
import BottomNav from "../components/BottomNav";
import Footer from "../components/Footer";
import { useAuth } from "../lib/AuthContext";
import { useLandlord } from "../lib/LandlordContext";
import { useToast } from "../components/ToastProvider";
import { updateListing, getListings } from "../lib/api/listings";
import {
  MOCK_DATA_ENABLED,
  MOCK_LISTINGS,
  MOCK_TENANTS,
  MOCK_SAVED_LANDLORDS,
} from "../lib/mockData";
import { getSupabase } from "../lib/supabaseClient";
import { Roommate } from "../types";
import { ProfileSkeleton } from "../components/skeleton/ProfileSkeleton";
import { useProfileData } from "./profile/useProfileData";
import { ProfileHero } from "./profile/ProfileHero";
import { ProfileStats } from "./profile/ProfileStats";
import { ProfileProperties } from "./profile/ProfileProperties";
import { ProfileSettings } from "./profile/ProfileSettings";
import { ProfileModals } from "./profile/ProfileModals";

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

export default function Profile() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { isLandlord } = useLandlord();
  const { showToast } = useToast();
  const profile = useProfileData(user);

  const [isInquiriesModalOpen, setIsInquiriesModalOpen] = useState(false);
  const [selectedListingDetail, setSelectedListingDetail] =
    useState<Listing | null>(null);
  const [selectedTenants, setSelectedTenants] = useState<TenantInfo[]>([]);
  const [isAnnouncementsOpen, setIsAnnouncementsOpen] = useState(false);

  useEffect(() => {
    document.title = "Profile | CITADEL";
  }, []);

  const menuItems = [
    ...(!isLandlord
      ? [{ title: "To Rate", icon: Star, action: () => navigate("/to-rate") }]
      : []),
    ...(isLandlord
      ? [
          {
            title: "Reviews",
            icon: MessageSquare,
            action: () => navigate("/landlord/reviews"),
          },
        ]
      : []),
    {
      title: "Notifications",
      icon: Bell,
      action: () => setIsAnnouncementsOpen(true),
    },
    {
      title: "Account settings",
      icon: Settings,
      action: () => showToast("Account settings clicked", "info"),
    },
  ];

  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [loadingListings, setLoadingListings] = useState(true);
  const [loadingProfileData, setLoadingProfileData] = useState(true);
  const [editingListing, setEditingListing] = useState<Listing | null>(null);

  const [listingVisibility, setListingVisibility] = useState<
    Record<string, boolean>
  >({});

  const [isPhotoGalleryOpen, setIsPhotoGalleryOpen] = useState(false);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [showAllProperties, setShowAllProperties] = useState(false);
  const [activeStatModal, setActiveStatModal] = useState<
    "houses" | "roommate" | "landlord" | null
  >(null);

  const [tenantInfos, setTenantInfos] = useState<TenantInfo[]>([]);
  const [savedHouses, setSavedHouses] = useState<Listing[]>([]);
  const [savedRoommates] = useState<Roommate[]>([]);
  const [bookingListings, setBookingListings] = useState<Listing[]>([]);
  const [savedLandlords] = useState<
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
          setSavedHouses(listings.filter((l) => favIds.has(l.id)));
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

  const isAnyModalOpen = useMemo(
    () =>
      isInquiriesModalOpen ||
      profile.isEditProfileOpen ||
      editingListing !== null ||
      isPhotoGalleryOpen ||
      isAnnouncementsOpen ||
      isLogoutModalOpen ||
      selectedListingDetail !== null ||
      activeStatModal !== null,
    [
      isInquiriesModalOpen,
      profile.isEditProfileOpen,
      editingListing,
      isPhotoGalleryOpen,
      isAnnouncementsOpen,
      isLogoutModalOpen,
      selectedListingDetail,
      activeStatModal,
    ],
  );

  useEffect(() => {
    if (isAnyModalOpen) {
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isAnyModalOpen]);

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

  const fetchMyListings = useCallback(async () => {
    if (!user) return;
    setLoadingListings(true);
    const { getListings } = await import("../lib/api/listings");
    const { data } = await getListings();
    try {
      const sb = getSupabase();
      const { data: myProps } = await sb
        .from("properties")
        .select("id")
        .eq("owner_id", user.id);
      const myIds = new Set((myProps ?? []).map((x: OwnedPropertyRow) => x.id));
      setMyListings((data || []).filter((l) => myIds.has(l.id)) as Listing[]);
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

  const statCards = isLandlord
    ? [
        {
          title: "Properties",
          count: String(myListings.length),
          sub: "Listed",
        },
        {
          title: "Tenants",
          count: String(
            effectiveTenantInfos.filter((t) => t.status === "active").length,
          ),
          sub: "Active",
        },
      ]
    : [
        {
          title: "Houses",
          count: String(effectiveSavedHouses.length),
          sub: "Saved",
        },
        {
          title: "Landlord",
          count: String(effectiveSavedLandlords.length),
          sub: "Saved",
        },
      ];

  const handleStatClick = (title: string) => {
    if (title === "Tenants") navigate("/landlord/tenants");
    else if (title === "Properties") navigate("/landlord/properties");
    else if (title === "Houses") setActiveStatModal("houses");
    else if (title === "Landlord") setActiveStatModal("landlord");
  };

  // Full-page skeleton while profile (and, for landlords, listings) load —
  // prevents flashing fallback defaults like "Your Name" / "?" avatar.
  const profileLoading = loadingProfileData || (isLandlord && loadingListings);
  if (profileLoading) {
    return (
      <div className="min-h-dvh bg-[#F9F9F9] pb-40">
        <ProfileSkeleton />
        <Footer />
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#F9F9F9] pb-40 transition-colors duration-300">
      <ProfileHero
        profileName={profile.profileName}
        profileAvatar={profile.profileAvatar}
        isOnline={profile.isOnline}
        isLandlord={isLandlord}
        profileDetails={profile.profileDetails}
        occupationLabel={profile.occupationLabel}
        occupationIcon={profile.occupationIcon}
        profileLocation={profile.profileLocation}
        profileTags={profile.profileTags}
        onTagsChange={profile.setProfileTags}
        profileBio={profile.profileBio}
        onOpenEditProfile={profile.handleOpenEditProfile}
        onOpenAnnouncements={() => setIsAnnouncementsOpen(true)}
      />

      {/* Main Content Body */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20 mt-2 md:mt-8">
        <ProfileStats
          statCards={statCards}
          onStatClick={handleStatClick}
          isLandlord={isLandlord}
          loadingListings={loadingListings}
          loadingProfileData={loadingProfileData}
        />

        <ProfileProperties
          isLandlord={isLandlord}
          loadingListings={loadingListings}
          loadingProfileData={loadingProfileData}
          myListings={myListings}
          listingVisibility={listingVisibility}
          showAllProperties={showAllProperties}
          effectiveBookingListings={effectiveBookingListings}
          getTenantsForListing={getTenantsForListing}
          handleToggleListing={handleToggleListing}
          handleOpenGallery={handleOpenGallery}
          onOpenListingDetail={setSelectedListingDetail}
          onEditListing={setEditingListing}
          onSelectTenants={setSelectedTenants}
          onToggleShowAllProperties={() => setShowAllProperties((v) => !v)}
          onAddListing={() => navigate("/landlord/properties")}
        />

        <ProfileSettings
          menuItems={menuItems}
          onOpenLogout={() => setIsLogoutModalOpen(true)}
        />
      </div>

      <Footer />
      <BottomNav />

      <ProfileModals
        editingListing={editingListing}
        fetchMyListings={fetchMyListings}
        onCloseEditingListing={() => setEditingListing(null)}
        isEditProfileOpen={profile.isEditProfileOpen}
        onCloseEditProfile={() => profile.setIsEditProfileOpen(false)}
        tempName={profile.tempName}
        tempDetails={profile.tempDetails}
        tempLocation={profile.tempLocation}
        tempBio={profile.tempBio}
        tempIsOnline={profile.tempIsOnline}
        tempOccupation={profile.tempOccupation}
        tempSocials={profile.tempSocials}
        setTempSocials={profile.setTempSocials}
        setTempName={profile.setTempName}
        setTempDetails={profile.setTempDetails}
        setTempLocation={profile.setTempLocation}
        setTempBio={profile.setTempBio}
        setTempIsOnline={profile.setTempIsOnline}
        setTempOccupation={profile.setTempOccupation}
        handleSaveProfile={profile.handleSaveProfile}
        isLogoutModalOpen={isLogoutModalOpen}
        onCloseLogout={() => setIsLogoutModalOpen(false)}
        onConfirmLogout={() => {
          signOut();
          navigate("/");
        }}
        isPhotoGalleryOpen={isPhotoGalleryOpen}
        galleryImages={galleryImages}
        onCloseGallery={() => setIsPhotoGalleryOpen(false)}
        isAnnouncementsOpen={isAnnouncementsOpen}
        onCloseAnnouncements={() => setIsAnnouncementsOpen(false)}
        isInquiriesModalOpen={isInquiriesModalOpen}
        onCloseInquiries={() => setIsInquiriesModalOpen(false)}
        selectedListingDetail={selectedListingDetail}
        onCloseListingDetail={() => setSelectedListingDetail(null)}
        onOpenListingDetail={setSelectedListingDetail}
        selectedTenants={selectedTenants}
        onCloseTenants={() => setSelectedTenants([])}
        activeStatModal={activeStatModal}
        onCloseStatModal={() => setActiveStatModal(null)}
        effectiveSavedHouses={effectiveSavedHouses}
        savedRoommates={savedRoommates}
        effectiveSavedLandlords={effectiveSavedLandlords}
      />
    </div>
  );
}
