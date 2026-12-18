// @context: Profile page modals — extracted from Profile.tsx (markup unchanged, actions via callbacks)

import { lazy, Suspense, type Dispatch, type SetStateAction } from "react";
import { useNavigate } from "react-router-dom";
import type {
  Listing,
  Roommate,
  TenantInfo,
  LandlordSocials,
} from "../../types";
import { EditListingModal } from "../../components/EditListingModal";
import EditProfileModal from "../../components/profile/EditProfileModal";
import ConfirmDialog from "../../components/ConfirmDialog";
import TenantProfileModal from "../../components/TenantProfileModal";
import { AnnouncementsOverlay } from "../../components/AnnouncementsOverlay";
import { InquiriesModal } from "../../components/InquiriesModal";
import { ListingDetailModal } from "../../components/ListingDetailModal";
import { ItemsPopup } from "../../components/ItemsPopup";
import ListingCard from "../../components/ListingCard";
import RoommateCard from "../../components/RoommateCard";

const PhotoCarouselOverlay = lazy(() =>
  import("../../components/PhotoCarouselOverlay").then((m) => ({
    default: m.PhotoCarouselOverlay,
  })),
);

interface ProfileModalsProps {
  editingListing: Listing | null;
  fetchMyListings: () => void;
  onCloseEditingListing: () => void;
  isEditProfileOpen: boolean;
  onCloseEditProfile: () => void;
  tempName: string;
  tempDetails: string;
  tempLocation: string;
  tempBio: string;
  tempIsOnline: boolean;
  tempOccupation: string;
  tempSocials: Record<keyof LandlordSocials, string>;
  setTempSocials: Dispatch<
    SetStateAction<Record<keyof LandlordSocials, string>>
  >;
  setTempName: (v: string) => void;
  setTempDetails: (v: string) => void;
  setTempLocation: (v: string) => void;
  setTempBio: (v: string) => void;
  setTempIsOnline: (v: boolean) => void;
  setTempOccupation: (v: string) => void;
  tempPhone: string;
  setTempPhone: (v: string) => void;
  tempAvatar: string;
  onAvatarFile: (file: File) => void;
  handleSaveProfile: () => void;
  isLogoutModalOpen: boolean;
  onCloseLogout: () => void;
  onConfirmLogout: () => void;
  isPhotoGalleryOpen: boolean;
  galleryImages: string[];
  onCloseGallery: () => void;
  isAnnouncementsOpen: boolean;
  onCloseAnnouncements: () => void;
  isInquiriesModalOpen: boolean;
  onCloseInquiries: () => void;
  selectedListingDetail: Listing | null;
  onCloseListingDetail: () => void;
  onOpenListingDetail: (listing: Listing) => void;
  selectedTenants: TenantInfo[];
  onCloseTenants: () => void;
  activeStatModal: "houses" | "roommate" | "landlord" | null;
  onCloseStatModal: () => void;
  effectiveSavedHouses: Listing[];
  savedRoommates: Roommate[];
  effectiveSavedLandlords: {
    id: string;
    name: string;
    image: string;
    listings: number;
    rating: number;
  }[];
}

export function ProfileModals(props: ProfileModalsProps) {
  const navigate = useNavigate();
  const {
    editingListing,
    fetchMyListings,
    onCloseEditingListing,
    isEditProfileOpen,
    onCloseEditProfile,
    tempName,
    tempDetails,
    tempLocation,
    tempBio,
    tempIsOnline,
    tempOccupation,
    tempSocials,
    setTempSocials,
    setTempName,
    setTempDetails,
    setTempLocation,
    setTempBio,
    setTempIsOnline,
    setTempOccupation,
    tempPhone,
    setTempPhone,
    tempAvatar,
    onAvatarFile,
    handleSaveProfile,
    isLogoutModalOpen,
    onCloseLogout,
    onConfirmLogout,
    isPhotoGalleryOpen,
    galleryImages,
    onCloseGallery,
    isAnnouncementsOpen,
    onCloseAnnouncements,
    isInquiriesModalOpen,
    onCloseInquiries,
    selectedListingDetail,
    onCloseListingDetail,
    onOpenListingDetail,
    selectedTenants,
    onCloseTenants,
    activeStatModal,
    onCloseStatModal,
    effectiveSavedHouses,
    savedRoommates,
    effectiveSavedLandlords,
  } = props;
  return (
    <>
      {/* Modals */}
      {editingListing && (
        <EditListingModal
          isOpen={true}
          listing={editingListing}
          onClose={() => onCloseEditingListing()}
          onSuccess={() => {
            fetchMyListings();
            onCloseEditingListing();
          }}
        />
      )}

      <EditProfileModal
        isOpen={isEditProfileOpen}
        onClose={() => onCloseEditProfile()}
        tempName={tempName}
        tempDetails={tempDetails}
        tempLocation={tempLocation}
        tempBio={tempBio}
        tempIsOnline={tempIsOnline}
        tempOccupation={tempOccupation}
        tempSocials={tempSocials}
        onTempSocialsChange={(key, v) =>
          setTempSocials((prev) => ({ ...prev, [key]: v }))
        }
        onTempNameChange={setTempName}
        onTempDetailsChange={setTempDetails}
        onTempLocationChange={setTempLocation}
        onTempBioChange={setTempBio}
        onTempIsOnlineChange={setTempIsOnline}
        onTempOccupationChange={setTempOccupation}
        tempPhone={tempPhone}
        onTempPhoneChange={setTempPhone}
        tempAvatar={tempAvatar}
        onAvatarFile={onAvatarFile}
        onSave={handleSaveProfile}
      />

      <ConfirmDialog
        isOpen={isLogoutModalOpen}
        onClose={() => onCloseLogout()}
        onConfirm={() => {
          onConfirmLogout();
          onCloseLogout();
        }}
        title="Are you absolutely sure?"
        message="This action cannot be undone. This will permanently log you out of your account and remove your active session from our servers."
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
            images={galleryImages}
            initialIndex={0}
            onClose={() => onCloseGallery()}
          />
        </Suspense>
      )}
      <AnnouncementsOverlay
        isOpen={isAnnouncementsOpen}
        onClose={() => onCloseAnnouncements()}
      />
      <InquiriesModal
        isOpen={isInquiriesModalOpen}
        onClose={onCloseInquiries}
      />
      {selectedListingDetail && (
        <ListingDetailModal
          isOpen={true}
          onClose={() => onCloseListingDetail()}
          listing={selectedListingDetail}
        />
      )}
      <TenantProfileModal
        tenants={selectedTenants}
        isOpen={selectedTenants.length > 0}
        onClose={() => onCloseTenants()}
      />

      {/* Stat Card Modals */}
      <ItemsPopup
        isOpen={activeStatModal === "houses"}
        onClose={() => onCloseStatModal()}
        title="Saved Houses"
        items={effectiveSavedHouses}
        onItemClick={(listing) => onOpenListingDetail(listing)}
        emptyText="No saved houses yet."
        renderItem={(listing) => (
          <ListingCard
            listing={listing}
            onClick={() => onOpenListingDetail(listing)}
          />
        )}
      />

      <ItemsPopup
        isOpen={activeStatModal === "roommate"}
        onClose={() => onCloseStatModal()}
        title="Saved Roommates"
        items={savedRoommates}
        onItemClick={() => {}}
        emptyText="No saved roommates yet."
        renderItem={(roommate) => (
          <RoommateCard roommate={roommate} onProfileClick={() => {}} />
        )}
      />

      <ItemsPopup
        isOpen={activeStatModal === "landlord"}
        onClose={() => onCloseStatModal()}
        title="Saved Landlords"
        items={effectiveSavedLandlords}
        onItemClick={(landlord) => {
          onCloseStatModal();
          navigate(`/landlord/profile/${encodeURIComponent(landlord.name)}`);
        }}
        emptyText="No saved landlords yet."
        renderItem={(landlord) => (
          <button
            type="button"
            onClick={() => {
              onCloseStatModal();
              navigate(
                `/landlord/profile/${encodeURIComponent(landlord.name)}`,
              );
            }}
            className="w-full bg-white rounded-2xl p-5 shadow-[0_0_2px_rgb(0,0,0,0.04),0_0_30px_rgb(0,0,0,0.05)] border border-neutral-100 flex flex-col items-center text-center cursor-pointer"
          >
            <img
              src={landlord.image}
              alt={landlord.name}
              className="w-16 h-16 rounded-full object-cover mb-3"
            />
            <h3 className="font-bold text-neutral-900">{landlord.name}</h3>
            <p className="text-sm text-neutral-500">
              {landlord.listings} listings
            </p>
          </button>
        )}
      />
    </>
  );
}
