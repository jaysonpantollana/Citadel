// @context: Auth error → UI copy mapping (plan T5.4, design §5.1)
// @purpose: Keeps every auth surface on the same generic, non-enumerating
//           strings so a rejected sign-in can never reveal whether an email
//           is registered (invalid_credentials is returned for both unknown
//           email and wrong password — types.ts invariant).
// @behavior: Maps by stable AuthErrorCode, never by the raw service message.
//           sign_in and sign_up have different defaults per design §5.1:
//           sign-in failures read as credential failures, sign-up failures
//           as a generic "could not create account".

import { AuthOperationError } from "./types";
import type { AuthErrorCode } from "./types";

/** Which flow produced the failure — selects the default copy. */
export type AuthErrorFlow = "sign_in" | "sign_up";

const SIGN_IN_COPY: Record<AuthErrorCode, string> = {
  invalid_credentials: "Invalid email or password",
  email_not_confirmed:
    "Check your email to confirm your account, then try again.",
  user_exists: "Invalid email or password",
  weak_password: "Invalid email or password",
  rate_limited: "Too many attempts. Please wait a moment and try again.",
  network: "You appear to be offline. Check your connection and try again.",
  unknown: "Something went wrong. Please try again.",
};

const SIGN_UP_DEFAULT = "Could not create account. Please try again.";

const SIGN_UP_COPY: Partial<Record<AuthErrorCode, string>> = {
  weak_password: "Password must be at least 8 characters.",
  rate_limited: "Too many attempts. Please wait a moment and try again.",
  network: "You appear to be offline. Check your connection and try again.",
};

/** Extracts a stable code from either a thrown service error or a stored AuthError. */
function codeOf(error: unknown): AuthErrorCode | null {
  if (error instanceof AuthOperationError) return error.code;
  if (
    error !== null &&
    typeof error === "object" &&
    "code" in error &&
    typeof (error as { code: unknown }).code === "string"
  ) {
    return (error as { code: AuthErrorCode }).code;
  }
  return null;
}

/**
 * Maps an auth failure to generic, user-facing copy.
 *
 * @param error - Rejected value from an AuthService/AuthContext operation.
 * @param flow  - Which operation failed; selects the default message.
 * @returns The message to render in an ErrorBanner (role="alert").
 */
export function mapAuthError(error: unknown, flow: AuthErrorFlow): string {
  // fetch() failures surface as TypeError — treat them as connectivity.
  if (error instanceof TypeError) return SIGN_IN_COPY.network;

  const code = codeOf(error);
  if (!code) {
    return flow === "sign_in" ? SIGN_IN_COPY.unknown : SIGN_UP_DEFAULT;
  }
  if (flow === "sign_in") return SIGN_IN_COPY[code];
  return SIGN_UP_COPY[code] ?? SIGN_UP_DEFAULT;
}
