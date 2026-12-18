// @context: Profile page data hook — localStorage-free profile state
// @purpose: Owns profile fields + edit-form temp state for Profile.tsx.
// @behavior: DB-backed fields (full_name, avatar_url, bio, *_url socials,
//            plus location, details, occupation, tags) are fetched from /
//            saved to public.profiles via getSupabase — same pattern
//            Profile.tsx used before. The extra columns come from
//            supabase/migrations/20261216120000_profile_extra_fields.sql;
//            until that migration is applied, both the load and the save
//            below fall back to the legacy column set (see fallbacks).
// @side-effects: Purges legacy user_profile_* / user_occupation keys on mount.

import { useEffect, useMemo, useState } from "react";
import { Briefcase, Clock, GraduationCap } from "lucide-react";

import type { LandlordSocials } from "../../types";
import type { LegacyUser } from "../../lib/AuthContext";
import { MOCK_DATA_ENABLED, MOCK_PROFILE } from "../../lib/mockData";
import { getSupabase } from "../../lib/supabaseClient";
import { isSafeSocialUrl } from "../../components/tenantSchemas";
import { useToast } from "../../components/ToastProvider";
import { reportError } from "../../lib/errorReporting";
import { purgeLegacyProfileKeys } from "../../lib/legacyProfileKeys";

const EMPTY_SOCIALS: Record<keyof LandlordSocials, string> = {
  facebook: "",
  instagram: "",
  x: "",
  tiktok: "",
};

// Column list for the initial load. The extended list depends on
// 20261216120000_profile_extra_fields.sql being applied; the legacy list
// is the pre-migration fallback (identical to what this hook selected
// before the extra-fields columns existed).
const PROFILE_SELECT_WITH_EXTRAS =
  "full_name, avatar_url, phone, bio, facebook_url, instagram_url, x_url, tiktok_url, location, details, occupation, tags";
const PROFILE_SELECT_LEGACY =
  "full_name, avatar_url, phone, bio, facebook_url, instagram_url, x_url, tiktok_url";

/** True when PostgREST/Postgres rejected a query for a missing column —
 *  e.g. the profile extra-fields migration has not been applied to this
 *  database yet (Postgres 42703, or PostgREST PGRST204 schema-cache miss). */
function isMissingColumnError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const { code, message, details } = error as {
    code?: string;
    message?: string;
    details?: string;
  };
  if (code === "42703" || code === "PGRST204") return true;
  const text = `${message ?? ""} ${details ?? ""}`.toLowerCase();
  return text.includes("does not exist") || text.includes("could not find the");
}

export function useProfileData(user: LegacyUser | null) {
  const { showToast } = useToast();

  const [profileName, setProfileName] = useState(
    () => user?.email?.split("@")[0] ?? "",
  );
  const [profileDetails, setProfileDetails] = useState("");
  const [profileLocation, setProfileLocation] = useState("");
  const [profileAvatar, setProfileAvatar] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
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
  const [tempPhone, setTempPhone] = useState("");
  const [tempAvatar, setTempAvatar] = useState("");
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
        const profileResult = await sb
          .from("profiles")
          .select(PROFILE_SELECT_WITH_EXTRAS)
          .eq("id", authUser.id)
          .maybeSingle();
        let myProfile = profileResult.data;
        const profileError = profileResult.error;
        if (profileError) {
          // Pre-migration database (extra columns missing): retry with the
          // legacy column list so name/avatar/bio/socials still load.
          reportError(profileError, { scope: "profile-load" });
          ({ data: myProfile } = await sb
            .from("profiles")
            .select(PROFILE_SELECT_LEGACY)
            .eq("id", authUser.id)
            .maybeSingle());
        }
        if (!myProfile) return;
        if (myProfile.full_name) setProfileName(myProfile.full_name);
        if (myProfile.avatar_url) setProfileAvatar(myProfile.avatar_url);
        if (myProfile.phone) setProfilePhone(myProfile.phone);
        if (myProfile.bio) setProfileBio(myProfile.bio);
        if (myProfile.location) setProfileLocation(myProfile.location);
        if (myProfile.details) setProfileDetails(myProfile.details);
        if (myProfile.occupation) setProfileOccupation(myProfile.occupation);
        if (Array.isArray(myProfile.tags)) setProfileTags(myProfile.tags);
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

  /** Uploads a new avatar to the avatars bucket (owner folder policy)
   *  and stages its public URL for the next profile save. */
  const handleAvatarFile = async (file: File) => {
    if (!user) {
      showToast("Sign in to change your photo", "error");
      return;
    }
    if (!file.type.startsWith("image/")) {
      showToast("Please choose an image file", "error");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast("Image must be under 5 MB", "error");
      return;
    }
    const sb = getSupabase();
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${user.id}/avatar-${Date.now()}.${ext}`;
    const { error } = await sb.storage.from("avatars").upload(path, file);
    if (error) {
      showToast(error.message, "error");
      return;
    }
    const url = sb.storage.from("avatars").getPublicUrl(path).data.publicUrl;
    setTempAvatar(url);
    showToast("Photo ready — save to apply", "success");
  };

  const handleOpenEditProfile = () => {
    setTempPhone(profilePhone);
    setTempAvatar(profileAvatar);
    setTempName(profileName);
    setTempDetails(profileDetails);
    setTempLocation(profileLocation);
    setTempBio(profileBio);
    setTempOccupation(profileOccupation);
    setTempSocials({ ...profileSocials });
    setTempIsOnline(isOnline);
    setIsEditProfileOpen(true);
  };

  /** Hero tag chips persist immediately (not only on profile save). */
  const handleTagsChange = (next: string[]) => {
    const previous = profileTags;
    setProfileTags(next);
    if (!user) return;
    void (async () => {
      try {
        const { error } = await getSupabase()
          .from("profiles")
          .update({ tags: next })
          .eq("id", user.id);
        if (error) {
          if (isMissingColumnError(error)) {
            reportError(error, { scope: "profile-tags" });
            return; // pre-migration DB: tags are local-only there
          }
          setProfileTags(previous);
          showToast(error.message, "error");
        }
      } catch {
        setProfileTags(previous);
      }
    })();
  };

  const handleSaveProfile = async () => {
    const socialValues = Object.values(tempSocials);
    if (!socialValues.every((v) => isSafeSocialUrl(v))) {
      showToast("Social links must be http:// or https:// URLs", "error");
      return;
    }
    const baseProfileUpdate = {
      full_name: tempName,
      avatar_url: tempAvatar || null,
      phone: tempPhone.trim() || null,
      bio: tempBio,
      facebook_url: tempSocials.facebook.trim() || null,
      instagram_url: tempSocials.instagram.trim() || null,
      x_url: tempSocials.x.trim() || null,
      tiktok_url: tempSocials.tiktok.trim() || null,
    };
    if (user) {
      try {
        const sb = getSupabase();
        const { error } = await sb
          .from("profiles")
          .update({
            ...baseProfileUpdate,
            // Extra-fields columns (20261216120000_profile_extra_fields.sql).
            location: tempLocation,
            details: tempDetails,
            occupation: tempOccupation,
            tags: profileTags,
          })
          .eq("id", user.id);
        if (error) {
          if (!isMissingColumnError(error)) {
            showToast(error.message, "error");
            return; // keep the form open; nothing was saved
          }
          // Pre-migration database: retry without the new columns so
          // saving the existing fields never breaks.
          reportError(error, { scope: "profile-save" });
          const { error: retryError } = await sb
            .from("profiles")
            .update(baseProfileUpdate)
            .eq("id", user.id);
          if (retryError) {
            showToast(retryError.message, "error");
            return;
          }
        }
      } catch (e) {
        showToast(
          e instanceof Error ? e.message : "Could not save profile",
          "error",
        );
        return;
      }
    }
    setProfileName(tempName);
    setProfileAvatar(tempAvatar);
    setProfilePhone(tempPhone);
    setProfileDetails(tempDetails);
    setProfileLocation(tempLocation);
    setProfileBio(tempBio);
    setProfileOccupation(tempOccupation);
    setProfileSocials(tempSocials);
    setIsOnline(tempIsOnline);
    setIsEditProfileOpen(false);
    showToast("Profile saved", "success");
  };

  return {
    profileName,
    profileDetails,
    profileLocation,
    profileAvatar,
    profileBio,
    profileTags,
    setProfileTags,
    handleTagsChange,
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
    tempPhone,
    setTempPhone,
    tempAvatar,
    handleAvatarFile,
  };
}
