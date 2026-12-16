// @context: Profile page data hook — localStorage-free profile state
// @purpose: Owns profile fields + edit-form temp state for Profile.tsx.
// @behavior: DB-backed fields (full_name, avatar_url, bio, *_url socials) are
//            fetched from / saved to public.profiles via getSupabase — same
//            pattern Profile.tsx used before. Fields with no DB column
//            (location, tags, occupation, details) live in component state
//            only and are lost on reload until a migration adds columns.
// @side-effects: Purges legacy user_profile_* / user_occupation keys on mount.

import { useEffect, useMemo, useState } from "react";
import { Briefcase, Clock, GraduationCap } from "lucide-react";

import type { LandlordSocials } from "../../types";
import type { LegacyUser } from "../../lib/AuthContext";
import { MOCK_DATA_ENABLED, MOCK_PROFILE } from "../../lib/mockData";
import { getSupabase } from "../../lib/supabaseClient";
import { isSafeSocialUrl } from "../../components/tenantSchemas";
import { useToast } from "../../components/ToastProvider";
import { purgeLegacyProfileKeys } from "./legacyProfileKeys";

const EMPTY_SOCIALS: Record<keyof LandlordSocials, string> = {
  facebook: "",
  instagram: "",
  x: "",
  tiktok: "",
};

export function useProfileData(user: LegacyUser | null) {
  const { showToast } = useToast();

  const [profileName, setProfileName] = useState(
    () => user?.email?.split("@")[0] ?? "",
  );
  const [profileDetails, setProfileDetails] = useState("");
  const [profileLocation, setProfileLocation] = useState("");
  const [profileAvatar, setProfileAvatar] = useState("");
  const [profileBio, setProfileBio] = useState("");
  const [profileTags, setProfileTags] = useState<string[]>([]);
  const [profileOccupation, setProfileOccupation] = useState("");
  const [profileSocials, setProfileSocials] =
    useState<Record<keyof LandlordSocials, string>>(EMPTY_SOCIALS);

  const [isOnline, setIsOnline] = useState(true);
  const [tempIsOnline, setTempIsOnline] = useState(true);
  const [tempName, setTempName] = useState("");
  const [tempDetails, setTempDetails] = useState("");
  const [tempLocation, setTempLocation] = useState("");
  const [tempBio, setTempBio] = useState("");
  const [tempOccupation, setTempOccupation] = useState("");
  const [tempSocials, setTempSocials] =
    useState<Record<keyof LandlordSocials, string>>(EMPTY_SOCIALS);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);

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

  // Purge legacy PII keys once, then load the DB profile row (source of truth).
  useEffect(() => {
    purgeLegacyProfileKeys();
    (async () => {
      try {
        const sb = getSupabase();
        const {
          data: { user: authUser },
        } = await sb.auth.getUser();
        if (!authUser) return;
        const { data: myProfile } = await sb
          .from("profiles")
          .select(
            "full_name, avatar_url, bio, facebook_url, instagram_url, x_url, tiktok_url",
          )
          .eq("id", authUser.id)
          .maybeSingle();
        if (!myProfile) return;
        if (myProfile.full_name) setProfileName(myProfile.full_name);
        if (myProfile.avatar_url) setProfileAvatar(myProfile.avatar_url);
        if (myProfile.bio) setProfileBio(myProfile.bio);
        setProfileSocials((prev) => ({
          facebook: myProfile.facebook_url ?? prev.facebook,
          instagram: myProfile.instagram_url ?? prev.instagram,
          x: myProfile.x_url ?? prev.x,
          tiktok: myProfile.tiktok_url ?? prev.tiktok,
        }));
      } catch {
        /* signed out / not configured — email-prefix fallback stands */
      }
    })();
  }, []);

  // Dev-only (?mock=1): force-fill the header so the full card — name,
  // details, occupation, location, tags, bio — is visible for UI review.
  useEffect(() => {
    if (!MOCK_DATA_ENABLED) return;
    setProfileName((n) => n || MOCK_PROFILE.name);
    setProfileDetails(MOCK_PROFILE.details);
    setProfileLocation(MOCK_PROFILE.location);
    setProfileOccupation(MOCK_PROFILE.occupation);
    setProfileBio(MOCK_PROFILE.bio);
    setProfileTags(MOCK_PROFILE.tags);
  }, []);

  const handleOpenEditProfile = () => {
    setTempName(profileName);
    setTempDetails(profileDetails);
    setTempLocation(profileLocation);
    setTempBio(profileBio);
    setTempOccupation(profileOccupation);
    setTempSocials({ ...profileSocials });
    setTempIsOnline(isOnline);
    setIsEditProfileOpen(true);
  };

  const handleSaveProfile = () => {
    const socialValues = Object.values(tempSocials);
    if (!socialValues.every((v) => isSafeSocialUrl(v))) {
      showToast("Social links must be http:// or https:// URLs");
      return;
    }
    setProfileName(tempName);
    setProfileDetails(tempDetails);
    setProfileLocation(tempLocation);
    setProfileBio(tempBio);
    setProfileOccupation(tempOccupation);
    setProfileSocials(tempSocials);
    if (user) {
      void getSupabase()
        .from("profiles")
        .update({
          full_name: tempName,
          bio: tempBio,
          facebook_url: tempSocials.facebook.trim() || null,
          instagram_url: tempSocials.instagram.trim() || null,
          x_url: tempSocials.x.trim() || null,
          tiktok_url: tempSocials.tiktok.trim() || null,
        })
        .eq("id", user.id);
    }
    setIsOnline(tempIsOnline);
    setIsEditProfileOpen(false);
  };

  return {
    profileName,
    profileDetails,
    profileLocation,
    profileAvatar,
    profileBio,
    profileTags,
    setProfileTags,
    profileOccupation,
    occupationLabel,
    occupationIcon,
    profileSocials,
    isOnline,
    isEditProfileOpen,
    setIsEditProfileOpen,
    tempName,
    tempDetails,
    tempLocation,
    tempBio,
    tempOccupation,
    tempSocials,
    tempIsOnline,
    setTempName,
    setTempDetails,
    setTempLocation,
    setTempBio,
    setTempOccupation,
    setTempSocials,
    setTempIsOnline,
    setProfileSocials,
    handleOpenEditProfile,
    handleSaveProfile,
  };
}
