// @context: Mock AuthService — local, dependency-free auth provider for VITE_USE_MOCK=true
// @purpose: Full auth flows against a seeded credential store so every auth screen,
//           guard, and redirect is exercisable without Supabase (ADR-002 mock-first).
// @behavior: Credentials + profiles persist in localStorage under MOCK_SEED_KEY so a
//           "page reload" (fresh service instance) still resolves the session. The
//           session itself follows the remember flag via authStorage (local|session).
// @invariant: Unknown email and wrong password both yield invalid_credentials.

import { MOCK_PASSWORD, mockUserEmails, profiles } from "../../mocks/db";
import type { Profile } from "../../types/db";
import { MIN_PASSWORD_LENGTH } from "./schemas";
import { authStorage, AUTH_SESSION_KEY, type StorageMode } from "./storage";
import {
  AuthOperationError,
  type AccountType,
  type AuthProfile,
  type AuthService,
  type AuthSession,
  type AuthUser,
  type SignUpInput,
  type SignUpResult,
} from "./types";

/** localStorage key holding the seeded credential + profile map. */
export const MOCK_SEED_KEY = "citadel-mock-auth-seed";

interface SeedUser {
  id: string;
  email: string;
  password: string;
  /** Seeded accounts are pre-confirmed; signUp-created ones await the link. */
  emailConfirmed: boolean;
}

interface MockSeed {
  users: SeedUser[];
  profiles: AuthProfile[];
}

/** MockAuthService adds test helpers on top of the shared contract. */
export interface MockAuthService extends AuthService {
  /** Test hook: last confirmation code issued by signUp (mock has no real email). */
  getLastIssuedCodeForTests(): string | null;
}

function toAuthProfile(p: Profile): AuthProfile {
  return {
    id: p.id,
    full_name: p.full_name,
    phone: p.phone,
    avatar_url: p.avatar_url,
    account_type: p.role,
    verification_status: p.is_verified ? "approved" : "pending",
    business_name: null,
  };
}

function buildSeed(): MockSeed {
  const users: SeedUser[] = Object.entries(mockUserEmails).map(
    ([id, email]) => ({
      id,
      email,
      password: MOCK_PASSWORD,
      emailConfirmed: true,
    }),
  );
  return { users, profiles: profiles.map(toAuthProfile) };
}

function readSeed(): MockSeed {
  try {
    const raw = window.localStorage.getItem(MOCK_SEED_KEY);
    if (raw) return JSON.parse(raw) as MockSeed;
  } catch {
    // Corrupt seed — fall through to a fresh build.
  }
  const seed = buildSeed();
  writeSeed(seed);
  return seed;
}

function writeSeed(seed: MockSeed): void {
  window.localStorage.setItem(MOCK_SEED_KEY, JSON.stringify(seed));
}

function newMockId(): string {
  // Deterministic-looking uuid v4 shape without a crypto dependency.
  const hex = () =>
    Math.floor(Math.random() * 0x10000)
      .toString(16)
      .padStart(4, "0");
  return `${hex()}${hex()}-${hex()}-4${hex().slice(1)}-a${hex().slice(1)}-${hex()}${hex()}${hex()}`;
}

// ------------------------------------------------------------
// Module-level listener registry: a "reload" (fresh instance) still notifies.
// ------------------------------------------------------------
const listeners = new Set<(session: AuthSession | null) => void>();
/** Confirmation codes issued this tab: code -> userId. */
const issuedCodes = new Map<string, string>();
let lastIssuedCode: string | null = null;

function notify(session: AuthSession | null): void {
  for (const listener of listeners) listener(session);
}

function readStoredSession(): AuthSession | null {
  const raw = authStorage.getItem(AUTH_SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthSession;
  } catch {
    authStorage.removeItem(AUTH_SESSION_KEY);
    return null;
  }
}

function persistSession(session: AuthSession, remember: boolean): void {
  const mode: StorageMode = remember ? "local" : "session";
  authStorage.setRemember(remember, mode);
  authStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session), mode);
}

/**
 * Resets in-memory auth state between tests.
 *
 * @param options.keepStorage - Keep persisted seed/session (simulates a reload
 *   where only module state is fresh).
 */
export function resetMockAuthState(
  options: { keepStorage?: boolean } = {},
): void {
  listeners.clear();
  issuedCodes.clear();
  lastIssuedCode = null;
  if (!options.keepStorage) {
    window.localStorage.removeItem(MOCK_SEED_KEY);
    authStorage.removeItem(AUTH_SESSION_KEY);
    window.localStorage.removeItem("citadel-auth-remember");
    window.sessionStorage.removeItem("citadel-auth-remember");
  }
}

/**
 * Builds a session for a seed user. `accountType` mirrors what the Supabase
 * signup trigger writes into raw_app_meta_data, so the mock exercises the
 * same app_metadata-first resolution path as production.
 */
function userFrom(
  seedUser: SeedUser,
  storageMode: StorageMode,
  accountType?: AccountType,
): AuthSession {
  const user: AuthUser = {
    id: seedUser.id,
    email: seedUser.email,
    emailConfirmed: seedUser.emailConfirmed,
    createdAt: new Date().toISOString(),
    app_metadata: accountType ? { account_type: accountType } : undefined,
  };
  return { user, storageMode };
}

/** Profile-row account type for a user id, or undefined when no row exists. */
function profileTypeFor(
  seed: MockSeed,
  userId: string,
): AccountType | undefined {
  return seed.profiles.find((p) => p.id === userId)?.account_type;
}

/**
 * Builds the mock provider. Safe to call repeatedly — each call reads the
 * persisted seed, matching how a page reload re-creates the Supabase client.
 */
export function createMockAuthService(): MockAuthService {
  return {
    async signUp(input: SignUpInput): Promise<SignUpResult> {
      const seed = readSeed();
      const normalized = input.email.trim().toLowerCase();
      if (seed.users.some((u) => u.email.toLowerCase() === normalized)) {
        throw new AuthOperationError(
          "user_exists",
          "An account with this email already exists",
        );
      }

      const id = newMockId();
      seed.users.push({
        id,
        email: normalized,
        password: input.password,
        emailConfirmed: false,
      });
      seed.profiles.push({
        id,
        full_name: input.fullName,
        phone: input.phone?.trim() || null,
        avatar_url: null,
        account_type: input.accountType,
        // New landlords start unapproved — they may draft, never publish.
        verification_status:
          input.accountType === "landlord" ? "pending" : undefined,
        business_name: input.businessName?.trim() || null,
      });
      writeSeed(seed);

      const code = `mock-code-${id}`;
      issuedCodes.set(code, id);
      lastIssuedCode = code;

      const user: AuthUser = {
        id,
        email: normalized,
        emailConfirmed: false,
        createdAt: new Date().toISOString(),
        app_metadata: { account_type: input.accountType },
      };
      // needsConfirmation=true: the UI routes to the check-email screen.
      return { user, needsConfirmation: true };
    },

    async signIn(input): Promise<AuthSession> {
      const seed = readSeed();
      const normalized = input.email.trim().toLowerCase();
      const found = seed.users.find(
        (u) => u.email.toLowerCase() === normalized,
      );
      // Same error for "no such email" and "wrong password".
      if (!found || found.password !== input.password) {
        throw new AuthOperationError(
          "invalid_credentials",
          "Invalid email or password",
        );
      }
      const session = userFrom(
        found,
        input.remember ? "local" : "session",
        profileTypeFor(seed, found.id),
      );
      persistSession(session, input.remember);
      notify(session);
      return session;
    },

    async signOut(): Promise<void> {
      // Leaves the explicit remember=0 opt-out so a later session cannot
      // silently re-enable persistence after an intentional sign-out.
      authStorage.clearAuth();
      notify(null);
    },

    async resetPassword(_email: string): Promise<void> {
      // Mock: no email is sent; the UI proceeds to the check-email screen.
    },

    async resendConfirmation(_email: string): Promise<void> {
      // Mock: no email is sent; the cooldown still runs in the UI.
    },

    async updatePassword(password: string): Promise<void> {
      if (password.length < MIN_PASSWORD_LENGTH) {
        throw new AuthOperationError(
          "weak_password",
          "Password must be at least 8 characters",
        );
      }
      const session = readStoredSession();
      const seed = readSeed();
      const found = session
        ? seed.users.find((u) => u.id === session.user.id)
        : undefined;
      if (!found) {
        // Mirrors Supabase: updateUser fails without an active (recovery) session.
        throw new AuthOperationError(
          "unknown",
          "No active session for a password update",
        );
      }
      found.password = password;
      writeSeed(seed);
    },

    async getSession(): Promise<AuthSession | null> {
      return readStoredSession();
    },

    onAuthChange(cb): () => void {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },

    async exchangeCodeForSession(code: string): Promise<AuthSession> {
      const userId = issuedCodes.get(code);
      if (!userId) {
        throw new AuthOperationError(
          "unknown",
          "This confirmation link is invalid or expired",
        );
      }
      const seed = readSeed();
      const found = seed.users.find((u) => u.id === userId);
      if (!found) {
        throw new AuthOperationError(
          "unknown",
          "This confirmation link is invalid or expired",
        );
      }
      // Confirmed by clicking the link.
      const session = userFrom(
        found,
        authStorage.getRemember() ? "local" : "session",
        profileTypeFor(seed, found.id),
      );
      const confirmed: AuthSession = {
        ...session,
        user: { ...session.user, emailConfirmed: true },
      };
      persistSession(confirmed, authStorage.getRemember());
      notify(confirmed);
      return confirmed;
    },

    async getProfile(userId: string): Promise<AuthProfile | null> {
      const seed = readSeed();
      return seed.profiles.find((p) => p.id === userId) ?? null;
    },

    getLastIssuedCodeForTests(): string | null {
      return lastIssuedCode;
    },
  };
}
