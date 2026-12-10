// @context: Auth error mapping — one place turns service errors into safe copy
// @purpose: Every auth surface shows the same generic messages so no flow can
//           leak whether an email exists in the system (design §6.1).
// @behavior: AuthOperationError codes map to fixed strings; every other code
//            and every non-AuthOperationError falls back to the generic message.

import { AuthOperationError } from "./types";

type AuthErrorCode = AuthOperationError["code"];

const ERROR_MESSAGES: Record<AuthErrorCode, string> = {
  invalid_credentials: "Invalid email or password.",
  user_exists: "Could not create account. Please try again.",
  weak_password: "Password must be at least 8 characters.",
  email_not_confirmed: "Please confirm your email before signing in.",
  rate_limited: "Too many attempts. Please wait a moment and try again.",
  network: "Something went wrong. Please try again.",
  unknown: "Something went wrong. Please try again.",
};

/**
 * Maps an auth service rejection to user-facing copy.
 *
 * Never forwards `error.message` — Supabase messages can reveal whether an
 * account exists, which the product must not disclose.
 *
 * @param error - Rejection from any AuthService operation.
 * @returns Safe, generic copy for the error banner.
 */
export function mapAuthError(error: unknown): string {
  if (error instanceof AuthOperationError) {
    return (
      ERROR_MESSAGES[error.code] ?? "Something went wrong. Please try again."
    );
  }
  return "Something went wrong. Please try again.";
}
