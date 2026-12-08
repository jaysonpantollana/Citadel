// @context: Auth service contracts — the provider-agnostic boundary for all auth
// @purpose: AuthContext depends only on these types, so mock and Supabase are
//           interchangeable behind VITE_USE_MOCK without touching UI code.
// @invariant: accountType comes from the DB profile row, never from a client claim.

export type AccountType = "tenant" | "landlord" | "admin";

/** Session lifecycle — the product never exposes a fifth state. */
export type AuthStatus = "loading" | "signed_out" | "tenant" | "landlord";

/** Where the session was persisted: "local" = remember me, "session" = tab only. */
export type StorageMode = "local" | "session";

export interface AuthUser {
  id: string;
  email: string;
  /** False until the confirmation link is clicked (Supabase email flow). */
  emailConfirmed: boolean;
  createdAt: string;
  /**
   * Mirrors Supabase's `raw_app_meta_data`, written by the signup trigger.
   * AuthContext resolution reads this FIRST; it is the only copy of
   * account_type that never comes from a client claim.
   */
  app_metadata?: {
    account_type?: AccountType;
  };
}

export interface AuthSession {
  user: AuthUser;
  storageMode: StorageMode;
  /** Present only for Supabase sessions; never logged or persisted by app code. */
  accessToken?: string;
}

export interface AuthProfile {
  id: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  account_type: AccountType;
  /** Landlords only — gates publishing until an admin approves. */
  verification_status?: "pending" | "approved" | "rejected";
  business_name?: string | null;
}

/**
 * Error codes map to generic, non-enumerating UI copy.
 * invalid_credentials must be returned for BOTH unknown email and wrong
 * password so the API never reveals whether an email exists.
 */
export type AuthErrorCode =
  | "invalid_credentials"
  | "email_not_confirmed"
  | "user_exists"
  | "weak_password"
  | "rate_limited"
  | "network"
  | "unknown";

export interface AuthError {
  code: AuthErrorCode;
  message: string;
}

export interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
  accountType: "tenant" | "landlord";
  phone?: string;
  businessName?: string;
}

export interface SignInInput {
  email: string;
  password: string;
  remember: boolean;
}

export interface SignUpResult {
  user: AuthUser | null;
  /** True when the account exists but email confirmation is still pending. */
  needsConfirmation: boolean;
}

/** The single interface every auth provider implements. */
export interface AuthService {
  signUp(input: SignUpInput): Promise<SignUpResult>;
  signIn(input: SignInInput): Promise<AuthSession>;
  signOut(): Promise<void>;
  resetPassword(email: string): Promise<void>;
  resendConfirmation(email: string): Promise<void>;
  /**
   * Set a new password for the currently signed-in user (recovery flow).
   * Requires an active session — the email link establishes it first.
   */
  updatePassword(password: string): Promise<void>;
  getSession(): Promise<AuthSession | null>;
  /**
   * Fetch the profile row for a user id (tenant_profiles / landlord_profiles).
   * Used by AuthContext's profile-membership fallback when app_metadata is
   * missing. Returns null when no row exists (e.g. unconfirmed signup).
   */
  getProfile(userId: string): Promise<AuthProfile | null>;
  onAuthChange(cb: (session: AuthSession | null) => void): () => void;
  exchangeCodeForSession(code: string): Promise<AuthSession>;
}

/** Shape returned by useAuth(). */
export interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  accountType: AccountType | null;
  profile: AuthProfile | null;
  error: AuthError | null;
  signIn(input: SignInInput): Promise<void>;
  signUp(input: SignUpInput): Promise<SignUpResult>;
  signOut(): Promise<void>;
  resetPassword(email: string): Promise<void>;
  resendConfirmation(email: string): Promise<void>;
  updatePassword(password: string): Promise<void>;
  exchangeCodeForSession(code: string): Promise<void>;
  clearError(): void;
}

/** Thrown by service methods; carries a stable code for UI mapping. */
export class AuthOperationError extends Error {
  readonly code: AuthErrorCode;

  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.name = "AuthOperationError";
    this.code = code;
  }
}
