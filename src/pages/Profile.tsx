// @context: Profile page — user account and settings
// @purpose: Displays user avatar, name, details, stats (saved/reservations/roommate/invitations), and action modals
// @behavior: Opens EditProfileModal, LandlordSignupModal, LogoutModal, InquiriesModal, StatCardModal
// @dependencies: useAuth, BottomNav, EditProfileModal, LandlordSignupModal, LogoutModal, InquiriesModal, StatCardModal, motion, lucide-react

import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  lazy,
  Suspense,
} from "react";
import { useNavigate } from "react-router-dom";

import { Listing, TenantInfo } from "../types";
import {
  Megaphone,
  GraduationCap,
  MapPin,
  Edit2,
  ArrowUpRight,
  Star,
  Settings,
  LogOut,
  Bell,
  Building,
  Check,
  X,
  MoreVertical,
  Users,
  MessageSquare,
  Briefcase,
  Clock,
  KeyRound,
} from "lucide-react";
import BottomNav from "../components/BottomNav";
import Footer from "../components/Footer";
import { useAuth } from "../lib/AuthContext";
import { useLandlord } from "../lib/LandlordContext";
import { useToast } from "../components/ToastProvider";
import { updateListing, getListings } from "../lib/api/listings";
import { getRoommates } from "../lib/api/roommates";
import { getSupabase } from "../lib/supabaseClient";
import { EditListingModal } from "../components/EditListingModal";

const PhotoCarouselOverlay = lazy(() =>
  import("../components/PhotoCarouselOverlay").then((m) => ({
    default: m.PhotoCarouselOverlay,
  })),
);
import { AnnouncementsOverlay } from "../components/AnnouncementsOverlay";

import { InquiriesModal } from "../components/InquiriesModal";
import { ListingDetailModal } from "../components/ListingDetailModal";
import EditProfileModal from "../components/profile/EditProfileModal";
import ConfirmDialog from "../components/ConfirmDialog";
import TenantProfileModal from "../components/TenantProfileModal";
import { ItemsPopup } from "../components/ItemsPopup";
import ListingCard from "../components/ListingCard";
import RoommateCard from "../components/RoommateCard";
import { Roommate } from "../types";

export default function Profile() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { isLandlord, setIsLandlord } = useLandlord();
  const { showToast } = useToast();
  const [isInquiriesModalOpen, setIsInquiriesModalOpen] = useState(false);
  const [selectedListingDetail, setSelectedListingDetail] =
    useState<Listing | null>(null);
  const [selectedTenants, setSelectedTenants] = useState<TenantInfo[]>([]);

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
  const [loadingListings, setLoadingListings] = useState(false);
  const [editingListing, setEditingListing] = useState<Listing | null>(null);

  const [listingVisibility, setListingVisibility] = useState<
    Record<string, boolean>
  >({});
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const [profileName, setProfileName] = useState(() => {
    return localStorage.getItem("user_profile_name") || "Micheal B. Jordan";
  });
  const [profileDetails, setProfileDetails] = useState("Female");
  const [profileLocation, setProfileLocation] = useState(
    "Tibanga, Iligan City",
  );
  const [profileBio, setProfileBio] = useState(
    '"Clean and organized. Looking for a place near the city center. I cook often and enjoy a shared meal!"',
  );
  const [profileTags, setProfileTags] = useState<string[]>(() => {
    const saved = localStorage.getItem("user_profile_tags");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {
        console.warn("Error loading tags in profile:", e);
      }
    }
    return ["Introvert", "Pet-friendly", "Night owl", "Studious", "Non-smoker"];
  });

  const [profileOccupation, setProfileOccupation] = useState(() => {
    return localStorage.getItem("user_occupation") || "";
  });

  const occupationLabel = useMemo(() => {
    const labels: Record<string, string> = {
      student: "Student",
      professional: "Professional",
      "working-student": "Working Student",
    };
    return labels[profileOccupation] || "";
  }, [profileOccupation]);

  const occupationIcon = useMemo(() => {
    if (profileOccupation === "professional") return Briefcase;
    if (profileOccupation === "working-student") return Clock;
    return GraduationCap;
  }, [profileOccupation]);

  useEffect(() => {
    localStorage.setItem("user_profile_tags", JSON.stringify(profileTags));
  }, [profileTags]);

  useEffect(() => {
    localStorage.setItem("user_profile_name", profileName);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [isEditingTags, setIsEditingTags] = useState(false);
  const [newTagInput, setNewTagInput] = useState("");
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [tempIsOnline, setTempIsOnline] = useState(true);
  const [tempName, setTempName] = useState("");
  const [tempDetails, setTempDetails] = useState("");
  const [tempLocation, setTempLocation] = useState("");
  const [tempBio, setTempBio] = useState("");
  const [tempOccupation, setTempOccupation] = useState("");

  const handleOpenEditProfile = () => {
    setTempName(profileName);
    setTempDetails(profileDetails);
    setTempLocation(profileLocation);
    setTempBio(profileBio);
    setTempOccupation(profileOccupation);
    setTempIsOnline(isOnline);
    setIsEditProfileOpen(true);
  };

  const handleSaveProfile = () => {
    setProfileName(tempName);
    localStorage.setItem("user_profile_name", tempName);
    setProfileDetails(tempDetails);
    setProfileLocation(tempLocation);
    setProfileBio(tempBio);
    setProfileOccupation(tempOccupation);
    localStorage.setItem("user_occupation", tempOccupation);
    setIsOnline(tempIsOnline);
    setIsEditProfileOpen(false);
  };

  const [isPhotoGalleryOpen, setIsPhotoGalleryOpen] = useState(false);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [isAnnouncementsOpen, setIsAnnouncementsOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [showAllProperties, setShowAllProperties] = useState(false);
  const [activeStatModal, setActiveStatModal] = useState<
    "houses" | "roommate" | "landlord" | null
  >(null);

  const [tenantInfos, setTenantInfos] = useState<TenantInfo[]>([]);
  const [savedHouses, setSavedHouses] = useState<Listing[]>([]);
  const [savedRoommates, setSavedRoommates] = useState<Roommate[]>([]);
  const [savedLandlords, setSavedLandlords] = useState<
    {
      id: string;
      name: string;
      image: string;
      listings: number;
      rating: number;
    }[]
  >([]);

  useEffect(() => {
    (async () => {
      try {
        const { data: listings } = await getListings();
        setSavedHouses(listings.slice(0, 12));
      } catch {
        /* empty */
      }
      try {
        const { data: roommates } = await getRoommates();
        setSavedRoommates(roommates.slice(0, 6));
      } catch {
        /* empty */
      }
      try {
        const sb = getSupabase();
        const { data: landlords } = await sb
          .from("public_profiles")
          .select("*")
          .eq("role", "landlord")
          .limit(20);
        setSavedLandlords(
          (landlords ?? []).map((l) => ({
            id: l.id,
            name: l.full_name,
            image: l.avatar_url ?? "",
            listings: 0,
            rating: 0,
          })),
        );
        const { data: userData } = await sb.auth.getUser();
        if (userData.user) {
          const { data: bookings } = await sb
            .from("bookings")
            .select(
              "*, profiles:tenant_id(full_name, phone, avatar_url), rooms:room_id(name, properties:property_id(title, owner_id))",
            );
          setTenantInfos(
            (bookings ?? [])
              .filter(
                (b: any) =>
                  b.rooms?.properties?.owner_id === userData.user!.id ||
                  b.tenant_id === userData.user!.id,
              )
              .map((b: any) => ({
                id: b.id,
                name: b.profiles?.full_name ?? "Tenant",
                image: b.profiles?.avatar_url ?? "",
                email: "",
                phone: b.profiles?.phone ?? undefined,
                moveInDate: b.move_in_date,
                status:
                  b.status === "cancelled"
                    ? "moved_out"
                    : b.status === "active"
                      ? "active"
                      : "leaving",
                paymentStatus: "pending" as const,
              })),
          );
        }
      } catch {
        /* empty */
      }
    })();
  }, []);

  const getTenantsForListing = useCallback(
    (listingId: string): TenantInfo[] => {
      const hash = listingId
        .split("")
        .reduce((acc, c) => acc + c.charCodeAt(0), 0);
      const count = (hash % 4) + 2;
      return tenantInfos.slice(0, Math.min(count, tenantInfos.length));
    },
    [tenantInfos],
  );

  const handleOpenGallery = (
    listing: Listing | null,
    fallbackSrc: string = "",
  ) => {
    const fallbackImages = [
      "https://images.unsplash.com/photo-1555819485-99aaa4aee26b?auto=format&fit=crop&q=80&w=800",
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&q=80&w=800",
      "https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&q=80&w=800",
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&q=80&w=800",
    ];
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
    if (imgs.length < 4) {
      imgs = [...imgs, ...fallbackImages.slice(0, 4 - imgs.length)];
    }
    setGalleryImages(imgs);
    setIsPhotoGalleryOpen(true);
  };

  const isAnyModalOpen = useMemo(
    () =>
      isInquiriesModalOpen ||
      isEditProfileOpen ||
      editingListing !== null ||
      isPhotoGalleryOpen ||
      isAnnouncementsOpen ||
      isLogoutModalOpen ||
      selectedListingDetail !== null ||
      activeStatModal !== null,
    [
      isInquiriesModalOpen,
      isEditProfileOpen,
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

  useEffect(() => {
    const handleClickOutside = () => setOpenMenuId(null);
    if (openMenuId) {
      document.addEventListener("click", handleClickOutside);
      return () => document.removeEventListener("click", handleClickOutside);
    }
  }, [openMenuId]);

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
    [listingVisibility, showToast, setListingVisibility, setMyListings],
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
      const myIds = new Set((myProps ?? []).map((x: any) => x.id));
      setMyListings((data || []).filter((l) => myIds.has(l.id)) as Listing[]);
    } catch {
      setMyListings([]);
    }
    setLoadingListings(false);
  }, [user, setLoadingListings, setMyListings]);

  useEffect(() => {
    if (user && isLandlord) {
      fetchMyListings();
    }
  }, [user, isLandlord, fetchMyListings]);

  const statCards = isLandlord
    ? [
        { title: "Properties", count: "4", sub: "Listed" },
        { title: "Tenants", count: "12", sub: "Active" },
      ]
    : [
        { title: "Houses", count: "12", sub: "Saved" },
        { title: "Landlord", count: "0", sub: "Saved" },
      ];

  const listingVisible = listingVisibility["listing-visibility"] ?? true;

  const handleStatClick = (title: string) => {
    if (title === "Tenants") navigate("/landlord/tenants");
    else if (title === "Properties") navigate("/landlord/properties");
    else if (title === "Houses") setActiveStatModal("houses");
    else if (title === "Landlord") setActiveStatModal("landlord");
  };

  return (
    <div className="min-h-dvh bg-[#F9F9F9] pb-40 transition-colors duration-300">
      {/* Hero Section */}
      <div className="relative min-h-[360px] md:min-h-[500px] w-full bg-black flex flex-col justify-end">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: 'url("/bg_2.webp")', opacity: 0.6 }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent" />

        <div className="absolute top-0 left-0 right-0 flex items-center justify-end py-4 md:py-6 px-4 md:px-12 gap-4 z-50 text-white pointer-events-none">
          <button
            aria-label="Announcements"
            onClick={() => setIsAnnouncementsOpen(true)}
            className="flex items-center justify-center w-10 h-10 md:w-16 md:h-16 bg-transparent text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-full pointer-events-auto cursor-pointer"
          >
            <Megaphone className="w-5 h-5 md:w-8 md:h-8" />
          </button>
        </div>

        <div className="relative md:absolute md:inset-0 w-full px-4 sm:px-6 lg:px-12 flex flex-col md:flex-row items-center z-10 pt-16 pb-2 md:pt-24 md:pb-12 gap-4 md:gap-0">
          <div className="relative w-full overflow-hidden rounded-[2rem] border border-white/25 bg-black/35 p-6 md:p-8 text-white shadow-[0_25px_60px_-20px_rgba(0,0,0,0.7)] backdrop-blur-2xl backdrop-saturate-150 ring-1 ring-white/10">
            {/* Frosted glass sheen + top edge highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-br from-white/20 via-white/5 to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 top-0 z-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent"
            />
            <button
              onClick={handleOpenEditProfile}
              aria-label="Edit profile details"
              className="absolute top-4 right-4 z-20 bg-white/15 backdrop-blur-md border border-white/25 p-2 rounded-full hover:bg-white/25 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              title="Edit Profile Details"
            >
              <MoreVertical className="w-5 h-5 text-white" />
            </button>
            <div className="relative z-10 flex items-center gap-5">
              <div className="relative shrink-0">
                <img
                  src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200"
                  alt="Profile"
                  className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-full object-cover bg-white shadow-[0_10px_30px_rgba(0,0,0,0.45)] ring-2 ring-white/60"
                />
                <div
                  aria-hidden="true"
                  className={`absolute bottom-0.5 right-0.5 w-6 h-6 sm:w-7 sm:h-7 rounded-full border-[3px] border-[#161616] ${
                    isOnline ? "bg-emerald-500" : "bg-neutral-400"
                  } shadow-lg transition-colors duration-300`}
                />
                <span className="sr-only">
                  {isOnline ? "Online" : "Offline"}
                </span>
              </div>
              <div className="flex-1 min-w-0 text-left">
                <h1 className="text-2xl md:text-[28px] leading-tight font-bold tracking-tight text-white break-words [text-shadow:0_1px_4px_rgba(0,0,0,0.45)]">
                  {profileName || "Your Name"}
                </h1>
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm text-white/85">
                  <span className="inline-flex items-center gap-1.5 font-medium text-white">
                    {isLandlord ? (
                      <Building
                        className="w-4 h-4 shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <KeyRound
                        className="w-4 h-4 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    {isLandlord ? "Landlord" : "Tenant"}
                  </span>
                  <span aria-hidden="true" className="text-white/50">
                    ·
                  </span>
                  <span>{profileDetails}</span>
                  {occupationLabel && (
                    <>
                      <span aria-hidden="true" className="text-white/50">
                        ·
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        {(() => {
                          const Icon = occupationIcon;
                          return (
                            <Icon
                              className="w-4 h-4 shrink-0"
                              aria-hidden="true"
                            />
                          );
                        })()}
                        {occupationLabel}
                      </span>
                    </>
                  )}
                  <span aria-hidden="true" className="text-white/50">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {profileLocation}
                  </span>
                </div>
              </div>
            </div>
            {!isLandlord && (
              <div className="relative z-10 mt-4 flex flex-wrap items-center gap-2">
                {profileTags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1.5 rounded-full border border-white/25 text-xs font-medium text-white bg-white/10 backdrop-blur-md hover:bg-white/15 transition cursor-default group relative"
                  >
                    {tag}
                    <button
                      type="button"
                      aria-label={`Remove tag ${tag}`}
                      onClick={() =>
                        setProfileTags(profileTags.filter((t) => t !== tag))
                      }
                      className="absolute -top-1 -right-1 bg-neutral-800 text-white rounded-full w-4 h-4 flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
                    >
                      <X size={10} aria-hidden="true" />
                    </button>
                  </span>
                ))}
                {isEditingTags ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (
                        newTagInput.trim() &&
                        !profileTags.includes(newTagInput.trim())
                      ) {
                        setProfileTags([...profileTags, newTagInput.trim()]);
                      }
                      setNewTagInput("");
                      setIsEditingTags(false);
                    }}
                    className="inline-flex"
                  >
                    <input
                      autoFocus
                      type="text"
                      value={newTagInput}
                      onChange={(e) => setNewTagInput(e.target.value)}
                      onBlur={() => {
                        if (
                          newTagInput.trim() &&
                          !profileTags.includes(newTagInput.trim())
                        ) {
                          setProfileTags([...profileTags, newTagInput.trim()]);
                        }
                        setNewTagInput("");
                        setIsEditingTags(false);
                      }}
                      placeholder="Add tag…"
                      aria-label="New tag"
                      className="px-3 py-1.5 rounded-full border border-white/40 text-base md:text-xs font-medium bg-white/15 backdrop-blur-md text-white outline-none w-24 placeholder:text-white/50 focus:border-white/70 focus-visible:ring-2 focus-visible:ring-white/70 transition"
                    />
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditingTags(true)}
                    className="px-3 py-1.5 rounded-full border border-dashed border-white/40 text-xs font-medium bg-transparent text-white/80 hover:bg-white/10 hover:text-white transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    + Add tag
                  </button>
                )}
              </div>
            )}
            {/* Bio / Quote — plain text under a divider, no inner pill */}
            {!isLandlord && (
              <div className="relative z-10 mt-5 pt-5 border-t border-white/20">
                <button
                  type="button"
                  className="group relative block w-full max-w-2xl text-left cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  onClick={handleOpenEditProfile}
                  title="Edit Quote/Bio"
                  aria-label="Edit quote and bio"
                >
                  <span className="block text-[15px] leading-relaxed text-white/90 italic">
                    {profileBio}
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute -top-1 right-0 hidden text-white/70 opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100 md:block"
                  >
                    <Edit2 size={14} />
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Body */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20 mt-2 md:mt-8">
        {/* Stat Cards */}
        <div className="grid grid-cols-2 gap-4 md:gap-6 drop-shadow-sm">
          {statCards.map((stat) => (
            <div
              key={stat.title}
              onClick={() => handleStatClick(stat.title)}
              className="bg-white rounded-[1.5rem] p-5 md:p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-neutral-100 flex flex-col relative group cursor-pointer"
            >
              <div className="absolute top-5 right-5 md:top-6 md:right-6">
                <ArrowUpRight className="w-4 h-4 md:w-5 md:h-5 text-neutral-900" />
              </div>
              <h3 className="text-base md:text-lg font-bold text-neutral-900 mb-2 md:mb-4 pr-6">
                {stat.title}
              </h3>
              <div className="flex items-baseline gap-2 mt-auto">
                <span className="text-3xl md:text-[40px] font-bold text-[#17294F] leading-none">
                  {stat.count}
                </span>
                <span className="text-sm md:text-base text-neutral-500 font-medium">
                  {stat.sub}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Properties Section */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mt-12 mb-6 px-1 gap-4">
          <h2 className="text-2xl md:text-3xl font-bold text-black">
            {isLandlord ? "My Properties" : "My Living Space"}
          </h2>
        </div>

        {isLandlord ? (
          loadingListings ? (
            <div className="flex flex-col gap-6 mb-16">
              {[1, 2].map((i) => (
                <div
                  key={`prop-skeleton-${i}`}
                  className="bg-white rounded-[1.5rem] md:rounded-[2rem] p-3 md:p-4 flex flex-col lg:flex-row gap-4 md:gap-6 border border-neutral-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] mx-auto max-w-[340px] md:max-w-none w-full animate-pulse text-left"
                >
                  <div className="w-full lg:w-[380px] aspect-[4/3] lg:aspect-auto h-auto lg:h-[260px] bg-neutral-200 rounded-2xl md:rounded-[1.5rem] shrink-0" />
                  <div className="flex-1 flex flex-col justify-between py-1 px-1 md:py-2 md:px-2 md:pr-4">
                    <div>
                      <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-4">
                        <div className="h-7 bg-neutral-200 rounded-lg w-1/2" />
                        <div className="h-6 bg-neutral-200 rounded-full w-24 shrink-0" />
                      </div>
                      <div className="h-4 bg-neutral-200 rounded-md w-1/3 mb-4" />
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="h-6 bg-neutral-200 rounded-full w-12" />
                        <div className="h-6 bg-neutral-200 rounded-full w-16" />
                        <div className="h-6 bg-neutral-200 rounded-full w-16" />
                      </div>
                    </div>
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mt-8 md:mt-0 pt-4 border-t border-neutral-50 lg:border-none lg:pt-0">
                      <div>
                        <div className="h-8 bg-neutral-200 rounded-md w-28" />
                      </div>
                      <div className="flex gap-3 w-full md:w-auto">
                        <div className="h-11 bg-neutral-200 rounded-full w-20" />
                        <div className="h-11 bg-neutral-200 rounded-full w-32" />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : myListings.length === 0 ? (
            <>
              <div
                className={`bg-white rounded-[1.5rem] md:rounded-[2rem] p-3 md:p-4 flex flex-col lg:flex-row gap-4 md:gap-6 border border-neutral-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] mx-auto max-w-[340px] md:max-w-none w-full text-left relative overflow-hidden transition-colors mb-6 ${!listingVisible ? "opacity-60" : ""}`}
              >
                <img
                  src="https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&q=80&w=800"
                  alt="Listing"
                  className="w-full lg:w-[380px] aspect-[4/3] lg:aspect-auto h-auto lg:h-[260px] object-cover rounded-2xl md:rounded-[1.5rem] shrink-0"
                />
                <div className="flex-1 flex flex-col justify-between py-1 px-1 md:py-2 md:px-2 md:pr-4">
                  <div>
                    <div className="flex flex-col sm:flex-row justify-between items-start gap-2 md:gap-4 mb-2">
                      <h3 className="text-lg md:text-2xl font-bold text-neutral-900 tracking-tight leading-tight line-clamp-1">
                        Premium Apartment
                      </h3>
                      <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                        <span className="bg-[#4E4F50] text-white text-[9px] md:text-xs font-bold px-2.5 py-1 md:px-3 md:py-1.5 rounded-full uppercase tracking-wider whitespace-nowrap">
                          6 Available
                        </span>
                      </div>
                    </div>
                    <p className="text-neutral-500 text-xs md:text-base mb-3 md:mb-4 flex items-center gap-1">
                      <MapPin size={16} className="shrink-0" /> Tibanga, Iligan
                      City
                    </p>
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="flex items-center gap-1 bg-white border border-neutral-100 px-3 py-1 rounded-full shadow-sm">
                        <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                        <span className="text-sm font-bold text-neutral-800">
                          5.00
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <span className="px-4 py-1.5 border border-neutral-200 rounded-full text-xs font-bold text-neutral-700">
                          Wifi
                        </span>
                        <span className="px-4 py-1.5 border border-neutral-200 rounded-full text-xs font-bold text-neutral-700">
                          AC
                        </span>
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
                        {tenantInfos.slice(0, 4).map((t, i) => (
                          <div
                            key={t.id}
                            className="w-7 h-7 rounded-full bg-[#b6e3f4] flex items-center justify-center border-2 border-white shadow-sm cursor-pointer hover:ring-2 hover:ring-[#2252D6] hover:ring-offset-1 transition-all overflow-hidden"
                            style={{
                              marginLeft: i > 0 ? "-6px" : "0",
                              zIndex: tenantInfos.length - i,
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedTenants(tenantInfos);
                            }}
                          >
                            <img
                              src={t.image}
                              alt={t.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ))}
                        {tenantInfos.length > 4 && (
                          <span
                            className="w-7 h-7 rounded-full bg-[#4E4F50] text-white text-[10px] font-bold flex items-center justify-center border-2 border-white shadow-sm cursor-pointer hover:bg-[#3a3b3c] transition-colors"
                            style={{ marginLeft: "-6px", zIndex: 0 }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedTenants(tenantInfos);
                            }}
                          >
                            +{tenantInfos.length - 4}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mt-8 md:mt-0 pt-4 border-t border-neutral-50 lg:border-none lg:pt-0">
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl md:text-[28px] font-black text-black">
                        ₱5,000
                      </span>
                      <span className="text-sm md:text-base font-medium text-neutral-500">
                        /month
                      </span>
                    </div>
                    <div
                      className="relative flex items-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        role="switch"
                        aria-checked={listingVisible}
                        aria-label="Toggle listing visibility"
                        onClick={() =>
                          setListingVisibility((prev) => ({
                            ...prev,
                            "listing-visibility": !listingVisible,
                          }))
                        }
                        className={`relative w-11 h-6 rounded-full transition-colors duration-300 cursor-pointer ${listingVisible ? "bg-[#4CAF50]" : "bg-neutral-300"}`}
                      >
                        <div
                          className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-all duration-300 ${listingVisible ? "left-6" : "left-1"}`}
                        />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              {showAllProperties && (
                <div className="bg-white rounded-[1.5rem] md:rounded-[2rem] p-3 md:p-4 flex flex-col lg:flex-row gap-4 md:gap-6 border border-neutral-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] mx-auto max-w-[340px] md:max-w-none w-full text-left relative overflow-hidden transition-colors mb-6">
                  <img
                    src="https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&q=80&w=800"
                    alt="Listing"
                    className="w-full lg:w-[380px] aspect-[4/3] lg:aspect-auto h-auto lg:h-[260px] object-cover rounded-2xl md:rounded-[1.5rem] shrink-0"
                  />
                  <div className="flex-1 flex flex-col justify-between py-1 px-1 md:py-2 md:px-2 md:pr-4">
                    <div>
                      <div className="flex flex-col sm:flex-row justify-between items-start gap-2 md:gap-4 mb-2">
                        <h3 className="text-lg md:text-2xl font-bold text-neutral-900 tracking-tight leading-tight line-clamp-1">
                          Sunset Boarding House
                        </h3>
                        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                          <span className="bg-[#4E4F50] text-white text-[9px] md:text-xs font-bold px-2.5 py-1 md:px-3 md:py-1.5 rounded-full uppercase tracking-wider whitespace-nowrap">
                            3 Available
                          </span>
                        </div>
                      </div>
                      <p className="text-neutral-500 text-xs md:text-base mb-3 md:mb-4 flex items-center gap-1">
                        <MapPin size={16} className="shrink-0" /> Pala-o, Iligan
                        City
                      </p>
                      <div className="flex flex-wrap items-center gap-4">
                        <div className="flex items-center gap-1 bg-white border border-neutral-100 px-3 py-1 rounded-full shadow-sm">
                          <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                          <span className="text-sm font-bold text-neutral-800">
                            4.75
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <span className="px-4 py-1.5 border border-neutral-200 rounded-full text-xs font-bold text-neutral-700">
                            Wifi
                          </span>
                          <span className="px-4 py-1.5 border border-neutral-200 rounded-full text-xs font-bold text-neutral-700">
                            Water
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mt-8 md:mt-0 pt-4 border-t border-neutral-50 lg:border-none lg:pt-0">
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl md:text-[28px] font-black text-black">
                          ₱3,500
                        </span>
                        <span className="text-sm md:text-base font-medium text-neutral-500">
                          /month
                        </span>
                      </div>
                      <div
                        className="relative flex items-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {(() => {
                          const listingVisible2 =
                            listingVisibility["listing-visibility-2"] ?? false;
                          return (
                            <button
                              role="switch"
                              aria-checked={listingVisible2}
                              aria-label="Toggle listing visibility"
                              onClick={() =>
                                setListingVisibility((prev) => ({
                                  ...prev,
                                  "listing-visibility-2": !listingVisible2,
                                }))
                              }
                              className={`relative w-11 h-6 rounded-full transition-colors duration-300 cursor-pointer ${listingVisible2 ? "bg-[#4CAF50]" : "bg-neutral-300"}`}
                            >
                              <div
                                className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-all duration-300 ${listingVisible2 ? "left-6" : "left-1"}`}
                              />
                            </button>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                </div>
              )}
              <div className="flex justify-center mb-8">
                <button
                  onClick={() => setShowAllProperties(!showAllProperties)}
                  className="px-6 py-2.5 border-[1.5px] border-neutral-300 text-neutral-600 rounded-full font-bold bg-neutral-100 transition text-sm"
                >
                  {showAllProperties ? "Show Less" : "Show All"}
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-6 mb-6">
              {(showAllProperties ? myListings : myListings.slice(0, 1)).map(
                (listing) => {
                  const isListed = listingVisibility[listing.id] ?? true;
                  return (
                    <div
                      key={listing.id}
                      onClick={() => setSelectedListingDetail(listing)}
                      className={`bg-white rounded-[1.5rem] md:rounded-[2rem] p-3 md:p-4 flex flex-col lg:flex-row gap-4 md:gap-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-neutral-100 mx-auto max-w-[340px] md:max-w-none w-full cursor-pointer ${!isListed ? "opacity-60" : ""}`}
                    >
                      <div className="w-full lg:w-[380px] aspect-[4/3] lg:aspect-auto h-auto lg:h-[260px] shrink-0 relative overflow-hidden rounded-2xl md:rounded-[1.5rem] group">
                        <img
                          src={
                            listing.image ||
                            "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&q=80&w=800"
                          }
                          alt={listing.title}
                          className="w-full h-full object-cover shrink-0"
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors pointer-events-none" />
                      </div>
                      <div className="flex-1 flex flex-col justify-between py-1 px-1 md:py-2 md:px-2 md:pr-4">
                        <div>
                          <div className="flex flex-col sm:flex-row justify-between items-start gap-2 md:gap-4 mb-2">
                            <h3 className="text-lg md:text-2xl font-bold text-neutral-900 tracking-tight leading-tight line-clamp-1">
                              {listing.title}
                            </h3>
                            <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                              <span className="bg-[#4E4F50] text-white text-[9px] md:text-xs font-bold px-2.5 py-1 md:px-3 md:py-1.5 rounded-full uppercase tracking-wider whitespace-nowrap">
                                {listing.date || "6 Available"}
                              </span>
                            </div>
                          </div>
                          <p className="text-neutral-500 text-xs md:text-base mb-3 md:mb-4 flex items-center gap-1">
                            <MapPin size={16} className="shrink-0" />{" "}
                            {listing.location}
                          </p>
                          <p className="text-neutral-500 text-xs md:text-sm mb-3 line-clamp-2 leading-relaxed">
                            {listing.description}
                          </p>
                          <div className="flex flex-wrap items-center gap-3 mb-3">
                            <span className="px-3 py-1 bg-neutral-50 border border-neutral-100 rounded-full text-xs font-bold text-neutral-600">
                              {listing.category}
                            </span>
                            <span className="px-3 py-1 bg-neutral-50 border border-neutral-100 rounded-full text-xs font-bold text-neutral-600">
                              {listing.date}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-4">
                            {listing.rating > 0 && (
                              <div className="flex items-center gap-1 bg-white border border-neutral-100 px-3 py-1 rounded-full shadow-sm">
                                <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                                <span className="text-sm font-bold text-neutral-800">
                                  {listing.rating.toFixed(1)}
                                </span>
                                <span className="text-xs text-neutral-400">
                                  ({listing.reviews.length})
                                </span>
                              </div>
                            )}
                            <div className="flex flex-wrap gap-2">
                              {listing.amenities
                                ?.slice(0, 4)
                                .map((amenity: string, idx: number) => (
                                  <span
                                    key={idx}
                                    className="px-3 py-1 border border-neutral-200 rounded-full text-xs font-bold text-neutral-700"
                                  >
                                    {amenity}
                                  </span>
                                ))}
                              {listing.amenities &&
                                listing.amenities.length > 4 && (
                                  <span className="px-3 py-1 border border-neutral-200 rounded-full text-xs font-bold text-neutral-400">
                                    +{listing.amenities.length - 4}
                                  </span>
                                )}
                            </div>
                          </div>
                          <div className="mt-4 pt-3 border-t border-neutral-100">
                            <div className="flex items-center gap-2 mb-2">
                              <Users size={16} className="text-neutral-600" />
                              <span className="text-xs font-bold text-neutral-800 uppercase tracking-wider">
                                Tenants
                              </span>
                            </div>
                            {(() => {
                              const listingTenants = getTenantsForListing(
                                listing.id,
                              );
                              const visible = listingTenants.slice(0, 4);
                              const remaining = listingTenants.length - 4;
                              return (
                                <div className="flex items-center">
                                  {visible.map((tenant, i) => (
                                    <div
                                      key={tenant.id}
                                      className="w-7 h-7 rounded-full bg-[#b6e3f4] flex items-center justify-center border-2 border-white shadow-sm cursor-pointer hover:ring-2 hover:ring-[#2252D6] hover:ring-offset-1 transition-all overflow-hidden"
                                      style={{
                                        marginLeft: i > 0 ? "-6px" : "0",
                                        zIndex: listingTenants.length - i,
                                      }}
                                      title={tenant.name}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedTenants(listingTenants);
                                      }}
                                    >
                                      <img
                                        src={tenant.image}
                                        alt={tenant.name}
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                  ))}
                                  {remaining > 0 && (
                                    <span
                                      className="w-7 h-7 rounded-full bg-[#4E4F50] text-white text-[10px] font-bold flex items-center justify-center border-2 border-white shadow-sm cursor-pointer hover:bg-[#3a3b3c] transition-colors"
                                      style={{ marginLeft: "-6px", zIndex: 0 }}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedTenants(listingTenants);
                                      }}
                                    >
                                      +{remaining}
                                    </span>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mt-8 md:mt-0 pt-4 border-t border-neutral-50 lg:border-none lg:pt-0">
                          <div className="flex items-baseline gap-1">
                            <span className="text-2xl md:text-[28px] font-black text-black">
                              ₱{listing.price.toLocaleString()}
                            </span>
                            <span className="text-sm md:text-base font-medium text-neutral-500">
                              /month
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center justify-end gap-3 w-full md:w-auto">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingListing(listing);
                              }}
                              className="flex-1 md:flex-none px-6 py-3 border-[1.5px] border-neutral-600 text-neutral-700 rounded-full font-bold bg-neutral-50 transition text-sm md:text-base whitespace-nowrap flex items-center justify-center gap-2"
                            >
                              <Edit2 size={16} className="text-neutral-600" />{" "}
                              Edit
                            </button>
                            <div
                              className="relative flex items-center"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                role="switch"
                                aria-checked={isListed}
                                aria-label="Toggle listing visibility"
                                onClick={() => handleToggleListing(listing.id)}
                                className={`relative w-11 h-6 rounded-full transition-colors duration-300 cursor-pointer ${isListed ? "bg-[#4CAF50]" : "bg-neutral-300"}`}
                              >
                                <div
                                  className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-all duration-300 ${isListed ? "left-6" : "left-1"}`}
                                />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                },
              )}
              <div className="flex justify-center mb-8">
                <button
                  onClick={() => setShowAllProperties(!showAllProperties)}
                  className="px-6 py-2.5 border-[1.5px] border-neutral-300 text-neutral-600 rounded-full font-bold bg-neutral-100 transition text-sm"
                >
                  {showAllProperties ? "Show Less" : "Show All"}
                </button>
              </div>
            </div>
          )
        ) : (
          (() => {
            const reservationsWithTenants = savedHouses
              .slice(0, 1)
              .map((res) => ({ ...res, reviews: 0, tenants: tenantInfos }));

            return (
              <div className="flex flex-col gap-6 mb-6">
                {reservationsWithTenants.slice(0, 1).map((res) => (
                  <div
                    key={res.id}
                    className="bg-white rounded-[1.5rem] md:rounded-[2rem] p-3 md:p-4 flex flex-col lg:flex-row gap-4 md:gap-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-neutral-100 mx-auto max-w-[340px] md:max-w-none w-full"
                  >
                    <div
                      className="w-full lg:w-[380px] aspect-[4/3] lg:aspect-auto h-auto lg:h-[260px] relative overflow-hidden rounded-2xl md:rounded-[1.5rem] group cursor-zoom-in shrink-0"
                      onClick={() => handleOpenGallery(null, res.image)}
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
                            {res.date}
                          </span>
                        </div>
                        <p className="text-neutral-500 text-xs md:text-base mb-3 md:mb-4 flex items-center gap-1">
                          <MapPin size={16} className="shrink-0" />{" "}
                          {res.location}
                        </p>
                        <div className="flex flex-wrap items-center gap-4">
                          <div className="flex items-center gap-1 bg-white border border-neutral-100 px-3 py-1 rounded-full shadow-sm">
                            <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                            <span className="text-sm font-bold text-neutral-800">
                              {res.rating.toFixed(2)}
                            </span>
                            <span className="text-sm text-neutral-400">
                              ({res.reviews})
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
                                key={t.id}
                                className="w-7 h-7 rounded-full bg-[#b6e3f4] flex items-center justify-center border-2 border-white shadow-sm cursor-pointer hover:ring-2 hover:ring-[#2252D6] hover:ring-offset-1 transition-all overflow-hidden"
                                style={{
                                  marginLeft: i > 0 ? "-6px" : "0",
                                  zIndex: res.tenants.length - i,
                                }}
                                title={t.name}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedTenants(res.tenants);
                                }}
                              >
                                <img
                                  src={t.image}
                                  alt={t.name}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ))}
                            {res.tenants.length > 4 && (
                              <span
                                className="w-7 h-7 rounded-full bg-[#4E4F50] text-white text-[10px] font-bold flex items-center justify-center border-2 border-white shadow-sm cursor-pointer hover:bg-[#3a3b3c] transition-colors"
                                style={{ marginLeft: "-6px", zIndex: 0 }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedTenants(res.tenants);
                                }}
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
                ))}
              </div>
            );
          })()
        )}

        {/* Settings & Preferences */}
        <div className="bg-white rounded-[1.5rem] md:rounded-[2rem] p-6 sm:p-8 md:p-10 shadow-[0_8px_30px_rgb(0,0,0,0.03)] border border-neutral-100 mb-16">
          <div className="flex flex-col gap-6 md:gap-7 my-2 pl-2">
            <div
              className="flex items-center justify-between w-full group cursor-pointer"
              onClick={() => setIsLandlord(!isLandlord)}
            >
              <div className="flex items-center gap-5">
                <div
                  className={`transition-colors duration-200 ${isLandlord ? "text-[#2252D6]" : "text-neutral-800 group-hover:text-[#2252D6]"}`}
                >
                  <Building className="w-6 h-6 stroke-[1.8]" />
                </div>
                <span
                  className={`text-lg font-medium transition-colors duration-200 ${isLandlord ? "text-neutral-950" : "text-neutral-800 group-hover:text-neutral-950"}`}
                >
                  Landlord Mode
                </span>
              </div>
              <div
                className={`relative w-12 h-6 rounded-full transition-colors duration-300 ${isLandlord ? "bg-[#2252D6]" : "bg-neutral-300"}`}
              >
                <div className="absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow-sm flex items-center justify-center">
                  {isLandlord && (
                    <Check className="w-3 h-3 text-[#2252D6]" strokeWidth={3} />
                  )}
                </div>
              </div>
            </div>

            {menuItems.map((item) => (
              <button
                key={item.title}
                onClick={item.action}
                className="flex items-center gap-5 text-left w-full group cursor-pointer"
              >
                <div className="text-neutral-800 group-hover:text-[#2252D6] transition-colors duration-200">
                  <item.icon className="w-6 h-6 stroke-[1.8]" />
                </div>
                <span className="text-lg font-medium text-neutral-800 group-hover:text-neutral-950 transition-colors duration-200">
                  {item.title}
                </span>
              </button>
            ))}

            <div className="h-px bg-neutral-100 my-2" />

            <button
              onClick={() => setIsLogoutModalOpen(true)}
              className="flex items-center gap-5 text-left w-full group cursor-pointer"
            >
              <div className="text-red-500 group-hover:text-red-600 transition-colors duration-200">
                <LogOut className="w-6 h-6 stroke-[1.8]" />
              </div>
              <span className="text-lg font-semibold text-red-500 group-hover:text-red-600 transition-colors duration-200">
                Log out
              </span>
            </button>
          </div>
        </div>
      </div>

      <Footer />
      <BottomNav />

      {/* Modals */}
      {editingListing && (
        <EditListingModal
          isOpen={true}
          listing={editingListing}
          onClose={() => setEditingListing(null)}
          onSuccess={() => {
            fetchMyListings();
            setEditingListing(null);
          }}
        />
      )}

      <EditProfileModal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        tempName={tempName}
        tempDetails={tempDetails}
        tempLocation={tempLocation}
        tempBio={tempBio}
        tempIsOnline={tempIsOnline}
        tempOccupation={tempOccupation}
        onTempNameChange={setTempName}
        onTempDetailsChange={setTempDetails}
        onTempLocationChange={setTempLocation}
        onTempBioChange={setTempBio}
        onTempIsOnlineChange={setTempIsOnline}
        onTempOccupationChange={setTempOccupation}
        onSave={handleSaveProfile}
      />

      <ConfirmDialog
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={() => {
          signOut();
          setIsLogoutModalOpen(false);
          navigate("/");
        }}
        title="Are you absolutely sure?"
        message="This action cannot be undone. This will permanently log you out of your account and remove your active session from our servers."
      />

      {isPhotoGalleryOpen && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center">
              <div className="text-white animate-pulse">Loading gallery...</div>
            </div>
          }
        >
          <PhotoCarouselOverlay
            isOpen={isPhotoGalleryOpen}
            images={galleryImages}
            initialIndex={0}
            onClose={() => setIsPhotoGalleryOpen(false)}
          />
        </Suspense>
      )}
      <AnnouncementsOverlay
        isOpen={isAnnouncementsOpen}
        onClose={() => setIsAnnouncementsOpen(false)}
      />
      <InquiriesModal
        isOpen={isInquiriesModalOpen}
        onClose={() => setIsInquiriesModalOpen(false)}
      />
      {selectedListingDetail && (
        <ListingDetailModal
          isOpen={true}
          onClose={() => setSelectedListingDetail(null)}
          listing={selectedListingDetail}
        />
      )}
      <TenantProfileModal
        tenants={selectedTenants}
        isOpen={selectedTenants.length > 0}
        onClose={() => setSelectedTenants([])}
      />

      {/* Stat Card Modals */}
      <ItemsPopup
        isOpen={activeStatModal === "houses"}
        onClose={() => setActiveStatModal(null)}
        title="Saved Houses"
        items={savedHouses}
        onItemClick={(listing) => setSelectedListingDetail(listing)}
        emptyText="No saved houses yet."
        renderItem={(listing) => (
          <ListingCard listing={listing} onClick={() => {}} />
        )}
      />

      <ItemsPopup
        isOpen={activeStatModal === "roommate"}
        onClose={() => setActiveStatModal(null)}
        title="Saved Roommates"
        items={savedRoommates}
        onItemClick={(roommate) => {}}
        emptyText="No saved roommates yet."
        renderItem={(roommate) => (
          <RoommateCard roommate={roommate} onProfileClick={() => {}} />
        )}
      />

      <ItemsPopup
        isOpen={activeStatModal === "landlord"}
        onClose={() => setActiveStatModal(null)}
        title="Saved Landlords"
        items={savedLandlords}
        onItemClick={(landlord) => {}}
        emptyText="No saved landlords yet."
        renderItem={(landlord) => (
          <div className="bg-white rounded-2xl p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-neutral-100 flex flex-col items-center text-center">
            <img
              src={landlord.image}
              alt={landlord.name}
              className="w-16 h-16 rounded-full object-cover mb-3"
            />
            <h3 className="font-bold text-neutral-900">{landlord.name}</h3>
            <p className="text-sm text-neutral-500">
              {landlord.listings} listings
            </p>
          </div>
        )}
      />
    </div>
  );
}
