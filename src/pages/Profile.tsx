// @context: Profile page — user account and settings (orchestrator)
// @purpose: Wires profile data hook + listings hook to section components
//           under ./profile/ (hero, stats, properties, settings, modals).
//           Profile PII lives in Supabase `profiles` / component
//           state only — never localStorage (see ./profile/useProfileData).
// @behavior: Opens EditProfileModal, LandlordSignupModal, LogoutModal, InquiriesModal, StatCardModal (via ProfileModals)

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import type { Listing, TenantInfo } from "../types";
import { MessageSquare, Star, Settings, Bell, Mail } from "lucide-react";
import BottomNav from "../components/BottomNav";
import Footer from "../components/Footer";
import { useAuth } from "../lib/AuthContext";
import { useLandlord } from "../lib/LandlordContext";
import { ProfileSkeleton } from "../components/skeleton/ProfileSkeleton";
import { useProfileData } from "./profile/useProfileData";
import { useProfileListings } from "./profile/useProfileListings";
import { ProfileHero } from "./profile/ProfileHero";
import { ProfileStats } from "./profile/ProfileStats";
import { ProfileProperties } from "./profile/ProfileProperties";
import { ProfileSettings } from "./profile/ProfileSettings";
import { ProfileModals } from "./profile/ProfileModals";

export default function Profile() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { isLandlord } = useLandlord();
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
          {
            title: "Viewing inquiries",
            icon: Mail,
            action: () => setIsInquiriesModalOpen(true),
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
      // Opens the profile editor — the same form that persists name,
      // bio, location, occupation and socials to Supabase.
      action: () => profile.handleOpenEditProfile(),
    },
  ];

  const {
    myListings,
    loadingListings,
    loadingProfileData,
    editingListing,
    setEditingListing,
    listingVisibility,
    isPhotoGalleryOpen,
    setIsPhotoGalleryOpen,
    galleryImages,
    savedRoommates,
    effectiveSavedHouses,
    effectiveBookingListings,
    effectiveSavedLandlords,
    effectiveTenantInfos,
    getTenantsForListing,
    handleOpenGallery,
    handleToggleListing,
    handleCancelBooking,
    fetchMyListings,
  } = useProfileListings(user, isLandlord);

  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [showAllProperties, setShowAllProperties] = useState(false);
  const [activeStatModal, setActiveStatModal] = useState<
    "houses" | "roommate" | "landlord" | null
  >(null);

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
        onTagsChange={profile.handleTagsChange}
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
          onCancelBooking={handleCancelBooking}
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
        tempPhone={profile.tempPhone}
        setTempPhone={profile.setTempPhone}
        tempAvatar={profile.tempAvatar}
        onAvatarFile={(f) => void profile.handleAvatarFile(f)}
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
