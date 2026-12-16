// @context: Profile page hero section — avatar/name/tags/bio glass card
// @purpose: Presentational extraction from Profile.tsx (markup unchanged).
// @behavior: Tag chips are edited in local state only (no DB column yet).

import { useState } from "react";
import {
  Building,
  Edit2,
  KeyRound,
  MapPin,
  Megaphone,
  MoreVertical,
  X,
  type LucideIcon,
} from "lucide-react";

interface ProfileHeroProps {
  profileName: string;
  profileAvatar: string;
  isOnline: boolean;
  isLandlord: boolean;
  profileDetails: string;
  occupationLabel: string;
  occupationIcon: LucideIcon;
  profileLocation: string;
  profileTags: string[];
  onTagsChange: (tags: string[]) => void;
  profileBio: string;
  onOpenEditProfile: () => void;
  onOpenAnnouncements: () => void;
}

export function ProfileHero({
  profileName,
  profileAvatar,
  isOnline,
  isLandlord,
  profileDetails,
  occupationLabel,
  occupationIcon: OccupationIcon,
  profileLocation,
  profileTags,
  onTagsChange,
  profileBio,
  onOpenEditProfile,
  onOpenAnnouncements,
}: ProfileHeroProps) {
  const [isEditingTags, setIsEditingTags] = useState(false);
  const [newTagInput, setNewTagInput] = useState("");

  const commitTag = () => {
    const trimmed = newTagInput.trim();
    if (trimmed && !profileTags.includes(trimmed)) {
      onTagsChange([...profileTags, trimmed]);
    }
    setNewTagInput("");
    setIsEditingTags(false);
  };

  return (
    <div className="relative min-h-90 md:min-h-125 w-full bg-black flex flex-col justify-end">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: 'url("/bg_2.webp")', opacity: 0.6 }}
      />
      <div className="absolute inset-0 bg-linear-to-r from-black/80 via-black/40 to-transparent" />

      <div className="absolute top-0 left-0 right-0 flex items-center justify-end py-4 md:py-6 px-4 md:px-12 gap-4 z-50 text-white pointer-events-none">
        <button
          aria-label="Announcements"
          onClick={onOpenAnnouncements}
          className="flex items-center justify-center w-10 h-10 md:w-16 md:h-16 bg-transparent text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-full pointer-events-auto cursor-pointer"
        >
          <Megaphone className="w-5 h-5 md:w-8 md:h-8" />
        </button>
      </div>

      <div className="relative md:absolute md:inset-0 w-full px-4 sm:px-6 lg:px-12 flex flex-col md:flex-row items-center z-10 pt-16 pb-2 md:pt-24 md:pb-12 gap-4 md:gap-0">
        <div className="relative w-full overflow-hidden rounded-4xl border border-white/25 bg-black/35 p-6 md:p-8 text-white shadow-[0_0_4px_rgba(0,0,0,0.35),0_0_60px_rgba(0,0,0,0.5)] backdrop-blur-2xl backdrop-saturate-150 ring-1 ring-white/10">
          {/* Frosted glass sheen + top edge highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 bg-linear-to-br from-white/20 via-white/5 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-0 z-0 h-px bg-linear-to-r from-transparent via-white/50 to-transparent"
          />
          <button
            onClick={onOpenEditProfile}
            aria-label="Edit profile details"
            className="absolute top-4 right-4 z-20 bg-white/15 backdrop-blur-md border border-white/25 p-2 rounded-full hover:bg-white/25 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            title="Edit Profile Details"
          >
            <MoreVertical className="w-5 h-5 text-white" />
          </button>
          <div className="relative z-10 flex items-center gap-5">
            <div className="relative shrink-0">
              {profileAvatar ? (
                <img
                  src={profileAvatar}
                  alt="Profile"
                  className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-full object-cover bg-white shadow-[0_0_2px_rgba(0,0,0,0.3),0_0_30px_rgba(0,0,0,0.45)] ring-2 ring-white/60"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-full bg-white/20 flex items-center justify-center text-white text-2xl font-bold shadow-[0_0_2px_rgba(0,0,0,0.3),0_0_30px_rgba(0,0,0,0.45)] ring-2 ring-white/60"
                >
                  {(profileName || "?").trim().charAt(0).toUpperCase()}
                </div>
              )}
              <div
                aria-hidden="true"
                className={`absolute bottom-0.5 right-0.5 w-6 h-6 sm:w-7 sm:h-7 rounded-full border-3 border-[#161616] ${
                  isOnline ? "bg-emerald-500" : "bg-neutral-400"
                } shadow-lg transition-colors duration-300`}
              />
              <span className="sr-only">{isOnline ? "Online" : "Offline"}</span>
            </div>
            <div className="flex-1 min-w-0 text-left">
              <h1 className="text-2xl md:text-[28px] leading-tight font-bold tracking-tight text-white wrap-break-word [text-shadow:0_0_2px_rgba(0,0,0,0.4),0_0_8px_rgba(0,0,0,0.45)]">
                {profileName || "Your Name"}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm text-white/85">
                <span className="inline-flex items-center gap-1.5 font-medium text-white">
                  {isLandlord ? (
                    <Building className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  {isLandlord ? "Landlord" : "Tenant"}
                </span>
                {profileDetails && (
                  <>
                    <span aria-hidden="true" className="text-white/50">
                      ·
                    </span>
                    <span>{profileDetails}</span>
                  </>
                )}
                {occupationLabel && (
                  <>
                    <span aria-hidden="true" className="text-white/50">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <OccupationIcon
                        className="w-4 h-4 shrink-0"
                        aria-hidden="true"
                      />
                      {occupationLabel}
                    </span>
                  </>
                )}
                {profileLocation && (
                  <>
                    <span aria-hidden="true" className="text-white/50">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                      {profileLocation}
                    </span>
                  </>
                )}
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
                      onTagsChange(profileTags.filter((t) => t !== tag))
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
                    commitTag();
                  }}
                  className="inline-flex"
                >
                  <input
                    autoFocus
                    type="text"
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    onBlur={commitTag}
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
          {!isLandlord && profileBio && (
            <div className="relative z-10 mt-5 pt-5 border-t border-white/20">
              <button
                type="button"
                className="group relative block w-full max-w-2xl text-left cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                onClick={onOpenEditProfile}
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
          {/* No bio yet — prompt the user to add one (same edit flow) */}
          {!isLandlord && !profileBio && (
            <div className="relative z-10 mt-5 pt-5 border-t border-white/20">
              <button
                type="button"
                className="group relative mx-auto block w-full max-w-2xl cursor-pointer rounded-lg text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                onClick={onOpenEditProfile}
                title="Add a bio"
                aria-label="Add your bio"
              >
                <span className="block text-[15px] font-semibold text-white/90 transition-colors group-hover:text-white">
                  + Add a bio
                </span>
                <span className="mx-auto mt-1 block max-w-xl text-sm leading-relaxed text-white/70 transition-colors group-hover:text-white/85">
                  Tell landlords and roommates a little about yourself — your
                  routine, interests, or what you&rsquo;re looking for. A short
                  bio helps you stand out.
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
  );
}
