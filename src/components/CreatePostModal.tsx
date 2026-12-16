// @context: Create roommate post modal â€” form for roommate listing
// @purpose: Form to create roommate post (applying or finding mode); includes personality traits/tags selection
// @behavior: Loads profile contact info (phone/name/avatar/socials) from Supabase profiles; lets user write description and select traits
// @behavior: Custom tag input with add functionality; creates Roommate-compatible post object
// @side-effects: Purges legacy user_profile_* localStorage keys on mount; calls onPostCreated with new Roommate
// @dependencies: Roommate type, motion, lucide-react
// @known-issues: New post ID uses Math.random() (not stable stable for SSR)

import React, { useState } from "react";

import { X, Phone, Mail, Instagram, Twitter, Facebook } from "lucide-react";
import { Roommate } from "../types";
import { FocusTrap } from "./ui/FocusTrap";
import { useAuth } from "../lib/AuthContext";
import { getSupabase } from "../lib/supabaseClient";
import { purgeLegacyProfileKeys } from "../pages/profile/legacyProfileKeys";

interface CreatePostModalProps {
  isOpen: boolean;
  onClose: () => void;
  postMode: "applying" | "finding";
  onPostCreated?: (newPost: Roommate) => void;
}

export default function CreatePostModal({
  isOpen,
  onClose,
  postMode,
  onPostCreated,
}: CreatePostModalProps) {
  const { user } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [content, setContent] = useState("");
  const [selectedTraits, setSelectedTraits] = useState<string[]>([]);
  const [isAddingTag, setIsAddingTag] = useState(false);
  const [newTagInput, setNewTagInput] = useState("");
  const [hidePhone, setHidePhone] = useState(false);
  const [hideEmail, setHideEmail] = useState(false);
  const [hideSocialLinks, setHideSocialLinks] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [emailAddress, setEmailAddress] = useState("");
  const [socialLinks, setSocialLinks] = useState<
    { platform: string; url: string }[]
  >([]);
  const [profileAvatar, setProfileAvatar] = useState("");

  // Tags have no DB column yet — component state only, reset on each open.
  const loadProfileData = async () => {
    setSelectedTraits([]);
    setPhoneNumber("");
    setEmailAddress(user?.email || "");
    setDisplayName(user?.email?.split("@")[0] || "");
    setSocialLinks([]);
    setProfileAvatar("");

    if (!user?.id) return;
    try {
      const { data: myProfile } = await getSupabase()
        .from("profiles")
        .select(
          "full_name, phone, avatar_url, facebook_url, instagram_url, x_url",
        )
        .eq("id", user.id)
        .maybeSingle();
      if (!myProfile) return;
      setPhoneNumber(myProfile.phone || "");
      if (myProfile.full_name) setDisplayName(myProfile.full_name);
      setProfileAvatar(myProfile.avatar_url || "");
      const links: { platform: string; url: string }[] = [];
      if (myProfile.facebook_url)
        links.push({ platform: "Facebook", url: myProfile.facebook_url });
      if (myProfile.instagram_url)
        links.push({ platform: "Instagram", url: myProfile.instagram_url });
      if (myProfile.x_url) links.push({ platform: "X", url: myProfile.x_url });
      setSocialLinks(links);
    } catch {
      /* signed out / not configured — fallbacks above stand */
    }
  };

  React.useEffect(() => {
    purgeLegacyProfileKeys();
  }, []);

  React.useEffect(() => {
    if (isOpen) {
      void loadProfileData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const handlePostSubmit = () => {
    if (!content.trim()) return;

    if (onPostCreated) {
      // gender/age/university/location/budget/preferredPlace have no DB
      // column yet — state-only defaults until a migration adds them.
      const newPost: Roommate = {
        id: `rm-${Date.now()}`,
        name: displayName || "You",
        age: 0,
        gender: "Other",
        university: "",
        location: "",
        bio: content.trim(),
        image: profileAvatar,
        tags: selectedTraits,
        budgetRange: "",
        preferredPlace: "",
        hidePhone,
        hideEmail,
        hideSocialLinks,
      };
      onPostCreated(newPost);
    }

    // Reset local state
    setContent("");
    setSelectedTraits([]);
    setHidePhone(false);
    setHideEmail(false);
    setHideSocialLinks(false);
    setPhoneNumber("");
    setEmailAddress("");
    setSocialLinks([]);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      <FocusTrap
        onClose={onClose}
        ariaLabel="Create Post"
        className="relative w-full max-w-lg bg-white rounded-xl shadow-2xl flex flex-col overflow-hidden max-h-[90dvh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-neutral-200 relative shrink-0">
          <h2 className="text-xl font-bold text-neutral-900 text-center w-full">
            Create post
          </h2>
          <button
            onClick={onClose}
            className="absolute right-4 p-2 bg-neutral-200 text-neutral-600 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-4 flex flex-col gap-4 overflow-y-auto">
          {/* User Info */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 rounded-full bg-neutral-200 flex items-center justify-center font-bold text-[#17294F] shrink-0">
              {(displayName || "Y").charAt(0).toUpperCase()}
            </div>
            <div className="flex flex-col justify-center">
              <span className="font-semibold text-neutral-900 text-[15px]">
                {displayName || "You"}
              </span>
            </div>
          </div>

          {/* Input form */}
          <div className="min-h-25 shrink-0">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                postMode === "finding"
                  ? `What kind of roommate are you looking for${displayName ? `, ${displayName.split(" ")[0]}` : ""}?`
                  : `What's on your mind${displayName ? `, ${displayName.split(" ")[0]}` : ""}?`
              }
              className="w-full bg-transparent text-lg md:text-xl text-neutral-900 placeholder-neutral-500 resize-none outline-none overflow-y-auto max-h-40"
              rows={3}
              autoFocus
            />
          </div>

          {/* Your Personality or Preference section loaded from profile */}
          <div className="flex flex-col gap-2 border-t border-neutral-100 pt-3 mt-1 shrink-0">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">
              {postMode === "finding" ? "Your preference" : "Your Personality"}
            </span>
            <div className="flex flex-wrap gap-1.5 items-center">
              {selectedTraits.map((trait) => (
                <span
                  key={trait}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-neutral-100 border border-neutral-200 text-neutral-800 rounded-full text-xs font-semibold"
                >
                  <span>{trait}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const updated = selectedTraits.filter((t) => t !== trait);
                      setSelectedTraits(updated);
                    }}
                    className="bg-neutral-250 p-0.5 rounded-full transition-colors flex items-center justify-center shrink-0 text-neutral-700"
                    title={`Remove ${trait}`}
                  >
                    <X size={10} className="stroke-3" />
                  </button>
                </span>
              ))}

              {isAddingTag ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = newTagInput.trim();
                    if (trimmed) {
                      if (!selectedTraits.includes(trimmed)) {
                        const updated = [...selectedTraits, trimmed];
                        setSelectedTraits(updated);
                      }
                    }
                    setNewTagInput("");
                    setIsAddingTag(false);
                  }}
                  className="inline-flex"
                >
                  <input
                    autoFocus
                    type="text"
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    onBlur={() => {
                      const trimmed = newTagInput.trim();
                      if (trimmed) {
                        if (!selectedTraits.includes(trimmed)) {
                          const updated = [...selectedTraits, trimmed];
                          setSelectedTraits(updated);
                        }
                      }
                      setNewTagInput("");
                      setIsAddingTag(false);
                    }}
                    placeholder="Add tag..."
                    className="px-3 py-1 bg-neutral-100 border border-neutral-300 text-neutral-800 rounded-full text-xs font-semibold outline-none w-24 focus:border-neutral-500 transition-colors"
                  />
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsAddingTag(true)}
                  className="inline-flex items-center justify-center px-3 py-1 bg-neutral-100 border border-dashed border-neutral-400 text-neutral-800 rounded-full text-xs font-semibold cursor-pointer shrink-0 transition-colors"
                >
                  + Add tag
                </button>
              )}
              {selectedTraits.length === 0 && !isAddingTag && (
                <span className="text-xs text-neutral-400 italic">
                  {postMode === "finding"
                    ? "No preference tags set."
                    : "No traits set on profile."}
                </span>
              )}
            </div>
          </div>

          {/* Privacy Settings */}
          <div className="flex flex-col gap-3 border-t border-neutral-100 pt-3 mt-1 shrink-0">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">
              Privacy Settings
            </span>
            <div className="flex flex-col gap-2">
              {/* Phone Number */}
              <label className="flex items-center justify-between cursor-pointer group py-1">
                <div className="flex items-center gap-2.5">
                  <Phone size={16} className="text-neutral-400" />
                  <span className="text-sm text-neutral-700 group-hover:text-neutral-900 transition-colors font-medium">
                    {phoneNumber || "Not set"}
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={hidePhone}
                    onChange={(e) => setHidePhone(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-neutral-200 rounded-full peer peer-checked:bg-neutral-900 transition-colors"></div>
                  <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow-sm peer-checked:translate-x-4 transition-transform"></div>
                </div>
              </label>

              {/* Email */}
              <label className="flex items-center justify-between cursor-pointer group py-1">
                <div className="flex items-center gap-2.5">
                  <Mail size={16} className="text-neutral-400" />
                  <span className="text-sm text-neutral-700 group-hover:text-neutral-900 transition-colors font-medium">
                    {emailAddress || "Not set"}
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={hideEmail}
                    onChange={(e) => setHideEmail(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-neutral-200 rounded-full peer peer-checked:bg-neutral-900 transition-colors"></div>
                  <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow-sm peer-checked:translate-x-4 transition-transform"></div>
                </div>
              </label>

              {/* Social Links */}
              <label className="flex items-center justify-between cursor-pointer group py-1">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center gap-2">
                    {socialLinks.map((link, idx) => {
                      if (link.platform === "Instagram")
                        return (
                          <Instagram
                            key={idx}
                            size={16}
                            className="text-pink-500"
                          />
                        );
                      if (link.platform === "X")
                        return (
                          <Twitter
                            key={idx}
                            size={16}
                            className="text-neutral-800"
                          />
                        );
                      if (link.platform === "Facebook")
                        return (
                          <Facebook
                            key={idx}
                            size={16}
                            className="text-blue-600"
                          />
                        );
                      return null;
                    })}
                  </div>
                  <span className="text-sm text-neutral-700 group-hover:text-neutral-900 transition-colors font-medium">
                    Social links
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={hideSocialLinks}
                    onChange={(e) => setHideSocialLinks(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-neutral-200 rounded-full peer peer-checked:bg-neutral-900 transition-colors"></div>
                  <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow-sm peer-checked:translate-x-4 transition-transform"></div>
                </div>
              </label>
            </div>
          </div>

          {/* Post button */}
          <button
            onClick={handlePostSubmit}
            disabled={!content.trim()}
            className={`w-full py-2.5 rounded-lg font-bold text-[15px] transition-colors mt-2 shrink-0 ${
              content.trim()
                ? "bg-neutral-800 text-white"
                : "bg-neutral-200 text-neutral-400 cursor-not-allowed"
            }`}
          >
            Post
          </button>
        </div>
      </FocusTrap>
    </div>
  );
}
