// @context: returnTo validator — guards the post-login redirect target
// @purpose: Only same-origin, absolute-path redirects are allowed so a crafted
//           ?returnTo= cannot bounce a fresh session to an attacker origin.
// @behavior: Accepts "/listing/42" and legacy HashRouter forms "/#/listing/42"
//           / "#/listing/42" (normalised to "/listing/42") so old shared links
//           still resolve under BrowserRouter. Rejects schemes, protocol-
//           relative "//host", backslash bypasses, and paths without a leading slash.

/** True when the string contains an ASCII control char (0x00-0x1F, 0x7F). */
function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 32 || code === 127) return true;
  }
  return false;
}

/**
 * Validates a post-authentication redirect target.
 *
 * @param raw - Candidate path from a query string, hash, or location.
 * @returns A safe in-app path, or null when the candidate must be ignored.
 */
export function sanitizeReturnTo(
  raw: string | null | undefined,
): string | null {
  if (typeof raw !== "string") return null;

  // No leading/trailing whitespace — " https://evil" must not pass the prefix check.
  const value = raw.trim();
  if (value === "") return null;

  // Legacy HashRouter stored the app path in location.hash, so old links may
  // hand us "/#/listing/42" or "#/listing/42". Strip an optional leading "/"
  // then a leading "#" so both normalise to "/listing/42" under BrowserRouter.
  let withoutHashPrefix = value;
  if (withoutHashPrefix.startsWith("/#")) {
    withoutHashPrefix = withoutHashPrefix.slice(1);
  }
  if (withoutHashPrefix.startsWith("#")) {
    withoutHashPrefix = withoutHashPrefix.slice(1);
  }

  // Must be an absolute path on this origin.
  if (!withoutHashPrefix.startsWith("/")) return null;

  // Protocol-relative ("//evil.com") and scheme ("javascript:", "https:") bypasses.
  if (withoutHashPrefix.startsWith("//")) return null;
  if (withoutHashPrefix.includes("://")) return null;

  // Browsers treat a backslash as a forward slash in URLs — block it entirely.
  if (withoutHashPrefix.includes("\\")) return null;

  // Reject control characters that could smuggle a newline into a header or log.
  if (hasControlChars(withoutHashPrefix)) return null;

  return withoutHashPrefix;
}
