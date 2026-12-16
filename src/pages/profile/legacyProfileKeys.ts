// @context: Legacy localStorage profile keys (pre-Supabase-profile era)
// @purpose: Single list of PII-bearing keys older builds wrote to localStorage,
//           so owned surfaces can actively purge them on mount. Profile PII
//           must not live in localStorage (XSS-readable, stale vs DB).
// @behavior: removeItem only — never reads values, never touches non-sensitive
//            keys (theme, search history, mock flag, auth mode/session).

export const LEGACY_PROFILE_KEYS = [
  "user_profile_name",
  "user_profile_location",
  "user_profile_bio",
  "user_profile_tags",
  "user_profile_avatar_url",
  "user_profile_phone",
  "user_profile_email",
  "user_profile_social_links",
  "user_profile_socials",
  "user_profile_gender",
  "user_profile_age",
  "user_profile_university",
  "user_profile_budget",
  "user_profile_preferred_place",
  "user_occupation",
] as const;

export function purgeLegacyProfileKeys(): void {
  for (const key of LEGACY_PROFILE_KEYS) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* storage unavailable — nothing to purge */
    }
  }
}
