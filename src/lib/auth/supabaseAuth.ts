// @context: Supabase AuthService — the production auth provider
// @purpose: Implements AuthService against supabase.auth + public.profiles so
//           AuthContext/UI never change between environments.

import type {
  AuthError as SupabaseAuthError,
  Session,
  User,
} from "@supabase/supabase-js";
import { purgeLegacyProfileKeys } from "../legacyProfileKeys";
import { getSupabase } from "../supabaseClient";
import { MIN_PASSWORD_LENGTH } from "./schemas";
import { authStorage } from "./storage";
import {
  AuthOperationError,
  type AuthProfile,
  type AuthService,
  type AuthSession,
  type AuthUser,
  type SignUpInput,
} from "./types";

type Client = ReturnType<typeof getSupabase>;
// Typed client: createClient<Database> in supabaseClient (db.ts Rows are
// type aliases with Relationships, so supabase-js generics resolve).

function toAuthUser(user: User): AuthUser {
  const meta = user.app_metadata as { account_type?: string } | undefined;
  const accountType =
    meta?.account_type === "tenant" ||
    meta?.account_type === "landlord" ||
    meta?.account_type === "admin"
      ? meta.account_type
      : undefined;
  return {
    id: user.id,
    email: user.email ?? "",
    emailConfirmed: Boolean(user.email_confirmed_at),
    createdAt: user.created_at,
    app_metadata: accountType ? { account_type: accountType } : undefined,
  };
}

function toSession(session: Session): AuthSession {
  return {
    user: toAuthUser(session.user),
    storageMode: authStorage.getRemember() ? "local" : "session",
    accessToken: session.access_token,
  };
}

function toOperationError(
  error: SupabaseAuthError | Error,
): AuthOperationError {
  const status = (error as SupabaseAuthError).status;
  const msg = error.message.toLowerCase();
  if (status === 429 || msg.includes("rate limit"))
    return new AuthOperationError(
      "rate_limited",
      "Too many attempts. Please wait a moment and try again.",
    );
  if (
    msg.includes("already registered") ||
    msg.includes("already exists") ||
    msg.includes("user_exists")
  )
    return new AuthOperationError(
      "user_exists",
      "Could not create account. Please try again.",
    );
  if (
    msg.includes("password") &&
    (msg.includes("should be") ||
      msg.includes("at least") ||
      msg.includes("weak"))
  )
    return new AuthOperationError(
      "weak_password",
      "Password must be at least 8 characters.",
    );
  if (msg.includes("email not confirmed"))
    return new AuthOperationError(
      "email_not_confirmed",
      "Please confirm your email before signing in.",
    );
  if (
    msg.includes("invalid login") ||
    msg.includes("invalid credentials") ||
    status === 400 ||
    status === 401
  )
    return new AuthOperationError(
      "invalid_credentials",
      "Invalid email or password.",
    );
  if (msg.includes("fetch") || msg.includes("network"))
    return new AuthOperationError(
      "network",
      "Something went wrong. Please try again.",
    );
  return new AuthOperationError(
    "unknown",
    "Something went wrong. Please try again.",
  );
}

export function createSupabaseAuthService(client?: Client): AuthService {
  // Resolve lazily per operation: construction runs during AuthProvider
  // render, so an eager getSupabase() throw (missing env) would crash the
  // whole page via ErrorBoundary instead of degrading to signed_out.
  const sb = (): Client => client ?? getSupabase();
  return {
    async signUp(input: SignUpInput) {
      if (input.password.length < MIN_PASSWORD_LENGTH) {
        throw new AuthOperationError(
          "weak_password",
          "Password must be at least 8 characters.",
        );
      }
      // Fresh sign-up session persists like the default remember-checked
      // sign-in; stamp before supabase-js writes through the storage adapter.
      authStorage.setRemember(true, "local");
      const { data, error } = await sb().auth.signUp({
        email: input.email.trim(),
        password: input.password,
        options: {
          data: {
            role: input.accountType,
            full_name: input.fullName,
            phone: input.phone?.trim() || undefined,
            business_name: input.businessName?.trim() || undefined,
          },
        },
      });
      if (error) throw toOperationError(error);
      return {
        user: data.user ? toAuthUser(data.user) : null,
        needsConfirmation: !data.session,
      };
    },

    async signIn(input) {
      // Stamp the remember-me choice BEFORE supabase-js persists the new
      // session through the storage adapter in supabaseClient.
      authStorage.setRemember(
        input.remember,
        input.remember ? "local" : "session",
      );
      const { data, error } = await sb().auth.signInWithPassword({
        email: input.email.trim(),
        password: input.password,
      });
      if (error) throw toOperationError(error);
      if (!data.session)
        throw new AuthOperationError(
          "unknown",
          "Something went wrong. Please try again.",
        );
      return toSession(data.session);
    },

    async signOut() {
      // Purge before the await so legacy PII keys are cleared even if the
      // Supabase sign-out request fails or throws.
      purgeLegacyProfileKeys();
      const { error } = await sb().auth.signOut();
      if (error) throw toOperationError(error);
    },

    async resetPassword(email: string) {
      const { error } = await sb().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });
      if (error) throw toOperationError(error);
    },

    async resendConfirmation(email: string) {
      const { error } = await sb().auth.resend({
        type: "signup",
        email: email.trim(),
      });
      if (error) throw toOperationError(error);
    },

    async updatePassword(password: string) {
      if (password.length < MIN_PASSWORD_LENGTH) {
        throw new AuthOperationError(
          "weak_password",
          "Password must be at least 8 characters.",
        );
      }
      const { error } = await sb().auth.updateUser({ password });
      if (error) throw toOperationError(error);
    },

    async getSession() {
      const { data, error } = await sb().auth.getSession();
      if (error) throw toOperationError(error);
      return data.session ? toSession(data.session) : null;
    },

    async getProfile(userId: string): Promise<AuthProfile | null> {
      const { data, error } = await sb()
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();
      if (error || !data) return null;
      return {
        id: data.id,
        full_name: data.full_name,
        phone: data.phone,
        avatar_url: data.avatar_url,
        account_type: data.role,
        verification_status: data.is_verified ? "approved" : "pending",
      };
    },

    onAuthChange(cb) {
      try {
        const { data } = sb().auth.onAuthStateChange((_event, session) => {
          cb(session ? toSession(session) : null);
        });
        return () => data.subscription.unsubscribe();
      } catch {
        return () => {}; // unconfigured: no session events will ever fire
      }
    },

    async exchangeCodeForSession(code: string) {
      authStorage.setRemember(true, "local");
      const { data, error } = await sb().auth.exchangeCodeForSession(code);
      if (error) throw toOperationError(error);
      if (!data.session)
        throw new AuthOperationError(
          "unknown",
          "This confirmation link is invalid or expired",
        );
      return toSession(data.session);
    },
  };
}
