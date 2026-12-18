// @context: Edit profile modal — separated from Profile.tsx
// @purpose: Form for editing profile name, school/details, location, bio, and online status
// @behavior: Controlled component — all values and setters passed as props from parent (Profile.tsx)
// @behavior: Fields: full name, school/age/gender, location, bio/quote, online toggle
// @dependencies: motion, lucide-react

import {
  Edit2,
  GraduationCap,
  MapPin,
  Briefcase,
  Clock,
  X,
  Facebook,
  Instagram,
  Twitter,
  Music2,
} from "lucide-react";
import { FocusTrap } from "../ui/FocusTrap";
import type { LandlordSocials } from "../../types";

type SocialKey = keyof LandlordSocials;
const socialFields: {
  key: SocialKey;
  label: string;
  icon: typeof Facebook;
  placeholder: string;
}[] = [
  {
    key: "facebook",
    label: "Facebook",
    icon: Facebook,
    placeholder: "https://facebook.com/username",
  },
  {
    key: "instagram",
    label: "Instagram",
    icon: Instagram,
    placeholder: "https://instagram.com/username",
  },
  {
    key: "x",
    label: "X (Twitter)",
    icon: Twitter,
    placeholder: "https://x.com/username",
  },
  {
    key: "tiktok",
    label: "TikTok",
    icon: Music2,
    placeholder: "https://tiktok.com/@username",
  },
];

const occupationOptions = [
  { value: "student", label: "Student", icon: GraduationCap },
  { value: "professional", label: "Professional", icon: Briefcase },
  { value: "working-student", label: "Working Student", icon: Clock },
] as const;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  tempName: string;
  tempDetails: string;
  tempLocation: string;
  tempBio: string;
  tempIsOnline: boolean;
  tempOccupation: string;
  tempSocials: Record<SocialKey, string>;
  onTempSocialsChange: (key: SocialKey, v: string) => void;
  onTempNameChange: (v: string) => void;
  onTempDetailsChange: (v: string) => void;
  onTempLocationChange: (v: string) => void;
  onTempBioChange: (v: string) => void;
  onTempIsOnlineChange: (v: boolean) => void;
  onTempOccupationChange: (v: string) => void;
  tempPhone: string;
  onTempPhoneChange: (v: string) => void;
  tempAvatar: string;
  onAvatarFile: (file: File) => void;
  onSave: () => void;
}

export default function EditProfileModal({
  isOpen,
  onClose,
  tempName,
  tempDetails,
  tempLocation,
  tempBio,
  tempIsOnline,
  tempOccupation,
  tempSocials,
  onTempSocialsChange,
  onTempNameChange,
  onTempDetailsChange,
  onTempLocationChange,
  onTempBioChange,
  onTempIsOnlineChange,
  onTempOccupationChange,
  tempPhone,
  onTempPhoneChange,
  tempAvatar,
  onAvatarFile,
  onSave,
}: Props) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-1000 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      />
      <FocusTrap
        onClose={onClose}
        ariaLabel="Edit Profile"
        className="relative w-full max-w-lg bg-white rounded-4xl overflow-hidden shadow-2xl z-10 flex flex-col"
      >
        <div className="flex items-center justify-between p-6 border-b border-neutral-100 bg-neutral-50/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#17294F]/10 rounded-xl text-[#17294F]">
              <Edit2 size={20} />
            </div>
            <div className="text-left">
              <h2 className="text-xl font-bold text-neutral-900">
                Edit Profile Text
              </h2>
              <p className="text-xs text-neutral-500 font-medium">
                Update your public student card & description
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 bg-neutral-100 rounded-full transition-colors text-neutral-900 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
          <div className="flex items-center gap-4">
            {tempAvatar ? (
              <img
                src={tempAvatar}
                alt="Profile"
                className="w-16 h-16 rounded-full object-cover bg-neutral-100"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-[#17294F]/10 flex items-center justify-center text-[#17294F] text-xl font-bold">
                {(tempName || "?").trim().charAt(0).toUpperCase()}
              </div>
            )}
            <label className="cursor-pointer px-4 py-2.5 rounded-xl border border-neutral-300 text-sm font-bold text-neutral-700 hover:bg-neutral-50 transition-colors">
              Change photo
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                aria-label="Upload profile photo"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onAvatarFile(f);
                  e.target.value = "";
                }}
              />
            </label>
          </div>

          <div className="space-y-1.5 text-left">
            <label className="text-xs font-bold text-[#17294F] uppercase tracking-wider block">
              Full Name
            </label>
            <input
              type="text"
              value={tempName}
              onChange={(e) => onTempNameChange(e.target.value)}
              required
              placeholder="Enter your name"
              className="w-full px-4 py-3 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#17294F] focus:border-transparent transition-all bg-neutral-100 focus:bg-white text-base font-medium text-neutral-800"
            />
          </div>

          <div className="space-y-1.5 text-left">
            <label
              htmlFor="edit-profile-phone"
              className="text-xs font-bold text-[#17294F] uppercase tracking-wider block"
            >
              Phone (landlords: shown on your listings)
            </label>
            <input
              id="edit-profile-phone"
              type="tel"
              name="phone"
              autoComplete="tel"
              value={tempPhone}
              onChange={(e) => onTempPhoneChange(e.target.value)}
              placeholder="e.g. +63 912 345 6789"
              className="w-full px-4 py-3 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#17294F] focus:border-transparent transition-all bg-neutral-100 focus:bg-white text-base font-medium text-neutral-800"
            />
          </div>

          <div className="space-y-1.5 text-left">
            <label className="text-xs font-bold text-[#17294F] uppercase tracking-wider block">
              Gender
            </label>
            <div className="relative">
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400">
                <GraduationCap size={18} />
              </div>
              <input
                type="text"
                value={tempDetails}
                onChange={(e) => onTempDetailsChange(e.target.value)}
                placeholder="e.g. Female"
                className="w-full pl-11 pr-4 py-3 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#17294F] focus:border-transparent transition-all bg-neutral-100 focus:bg-white text-base font-medium text-neutral-800"
              />
            </div>
          </div>

          <div className="space-y-1.5 text-left">
            <label className="text-xs font-bold text-[#17294F] uppercase tracking-wider block">
              Living Location
            </label>
            <div className="relative">
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400">
                <MapPin size={18} />
              </div>
              <input
                type="text"
                value={tempLocation}
                onChange={(e) => onTempLocationChange(e.target.value)}
                placeholder="e.g. Tibanga, Iligan City"
                className="w-full pl-11 pr-4 py-3 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#17294F] focus:border-transparent transition-all bg-neutral-100 focus:bg-white text-base font-medium text-neutral-800"
              />
            </div>
          </div>

          <div className="space-y-1.5 text-left">
            <label className="text-xs font-bold text-[#17294F] uppercase tracking-wider block">
              Occupation
            </label>
            <div className="relative">
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400">
                {occupationOptions
                  .find((o) => o.value === tempOccupation)
                  ?.icon({ size: 18 }) || <Briefcase size={18} />}
              </div>
              <select
                value={tempOccupation}
                onChange={(e) => onTempOccupationChange(e.target.value)}
                className="w-full pl-11 pr-4 py-3 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#17294F] focus:border-transparent transition-all bg-neutral-50 focus:bg-white text-base font-medium text-neutral-800 appearance-none cursor-pointer"
              >
                {occupationOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5 text-left">
            <label className="text-xs font-bold text-[#17294F] uppercase tracking-wider block">
              Quote / Bio text
            </label>
            <textarea
              rows={4}
              value={tempBio}
              onChange={(e) => onTempBioChange(e.target.value)}
              placeholder="Add a bio or personal housing quote..."
              className="w-full px-4 py-3 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#17294F] focus:border-transparent transition-all bg-neutral-100 focus:bg-white text-base font-medium text-neutral-800 resize-none"
            />
          </div>

          <div className="space-y-3 text-left">
            <span className="text-xs font-bold text-[#17294F] uppercase tracking-wider block">
              Social Links
            </span>
            <p className="text-xs text-neutral-500 font-medium -mt-1">
              Shown as icons on your listings. Leave blank to hide.
            </p>
            {socialFields.map(({ key, label, icon: Icon, placeholder }) => (
              <div key={key} className="space-y-1.5">
                <label
                  htmlFor={`social-${key}`}
                  className="text-xs font-bold text-[#17294F] uppercase tracking-wider block"
                >
                  {label}
                </label>
                <div className="relative">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400">
                    <Icon size={18} />
                  </div>
                  <input
                    id={`social-${key}`}
                    type="url"
                    value={tempSocials[key]}
                    onChange={(e) => onTempSocialsChange(key, e.target.value)}
                    placeholder={placeholder}
                    className="w-full pl-11 pr-4 py-3 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#17294F] focus:border-transparent transition-all bg-neutral-100 focus:bg-white text-base font-medium text-neutral-800"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between p-4 border border-neutral-200 rounded-2xl bg-neutral-100/70 transition-all text-left">
            <div>
              <span className="text-xs font-bold text-[#17294F] uppercase tracking-wider block">
                Online Status
              </span>
              <p className="text-xs text-neutral-500 font-medium mt-0.5">
                Show roommates whether you are currently active
              </p>
            </div>
            <button
              type="button"
              onClick={() => onTempIsOnlineChange(!tempIsOnline)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${tempIsOnline ? "bg-emerald-500" : "bg-neutral-300"}`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${tempIsOnline ? "translate-x-5" : "translate-x-0"}`}
              />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 p-6 border-t border-neutral-100 bg-neutral-50/50">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 border-[1.5px] border-neutral-300 text-neutral-600 font-bold rounded-full transition text-sm cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            className="px-8 py-2.5 bg-[#17294F] hover:bg-[#1e3466] text-white font-bold rounded-full transition text-sm shadow-md shadow-[#17294F]/20 cursor-pointer"
          >
            Save Changes
          </button>
        </div>
      </FocusTrap>
    </div>
  );
}
