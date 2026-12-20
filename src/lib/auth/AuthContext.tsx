// @context: AuthProvider + useAuth() — the app's single auth state machine
// @purpose: Resolves sessions into the four-state model (loading | signed_out |
//           tenant | landlord) so guards, mode toggle, and pages never observe
//           a fifth state or a client-claimed account type.
// @behavior: On mount: getSession() -> resolveProfile() -> status, then
//           onAuthChange re-resolves on token refresh / cross-tab sign-out.
//           Operation failures are recorded in `error` AND rethrown, so a
//           caller can branch on rejection while the banner reads `error`.
// @invariant: accountType comes from app_metadata first, profile row second;
//           an unresolvable session presents as signed_out (design §5.2).

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createAuthService } from "./service";
import { AuthOperationError } from "./types";
import type {
  AccountType,
  AuthContextValue,
  AuthError,
  AuthProfile,
  AuthSession,
  AuthService,
  SignInInput,
  SignUpInput,
  SignUpResult,
} from "./types";

/** Account types that map onto a real AuthStatus (admin never does). */
type SessionAccountType = Extract<AccountType, "tenant" | "landlord">;

interface AuthState {
  status: "loading" | "signed_out" | SessionAccountType;
  user: AuthContextValue["user"];
  accountType: AccountType | null;
  profile: AuthProfile | null;
}

const SIGNED_OUT: AuthState = {
  status: "signed_out",
  user: null,
  accountType: null,
  profile: null,
};

export interface ResolvedAuth {
  accountType: SessionAccountType;
  profile: AuthProfile | null;
}

/** Profile reads must never crash the state machine — treat failure as absence. */
async function safeGetProfile(
  getProfile: AuthService["getProfile"],
  userId: string,
): Promise<AuthProfile | null> {
  try {
    return await getProfile(userId);
  } catch {
    return null;
  }
}

/**
 * Resolves a session into an account type + profile row, or null when the
 * session cannot be trusted as tenant/landlord (design §5.2 resolution order):
 *   1. `app_metadata.account_type` (written by the DB signup trigger) wins.
 *   2. Otherwise fall back to profile-table membership (tenant/landlord row).
 *   3. admin or anything unresolvable -> null -> presented as signed_out.
 */
export async function resolveProfile(
  session: AuthSession,
  getProfile: AuthService["getProfile"],
): Promise<ResolvedAuth | null> {
  const meta = session.user.app_metadata?.account_type;

  if (meta !== undefined) {
    if (meta !== "tenant" && meta !== "landlord") {
      return null; // admin (or any non self-assignable type) -> signed_out
    }
    return {
      accountType: meta,
      profile: await safeGetProfile(getProfile, session.user.id),
    };
  }

  const profile = await safeGetProfile(getProfile, session.user.id);
  if (!profile) return null;
  if (
    profile.account_type !== "tenant" &&
    profile.account_type !== "landlord"
  ) {
    return null;
  }
  return { accountType: profile.account_type, profile };
}

function toAuthError(err: unknown): AuthError {
  if (err instanceof AuthOperationError) {
    return { code: err.code, message: err.message };
  }
  if (err instanceof Error && /not configured/i.test(err.message)) {
    return { code: "unknown", message: err.message };
  }
  return {
    code: "unknown",
    message: "Something went wrong. Please try again.",
  };
}

const AuthContext = createContext<AuthContextValue | null>(null);

export interface AuthProviderProps {
  children: ReactNode;
  /** Injectable for tests; defaults to createAuthService() (Supabase). */
  service?: AuthService;
}

export function AuthProvider({ children, service }: AuthProviderProps) {
  // service ?? short-circuits, so an injected service never constructs the default.
  const [fallbackService] = useState<AuthService>(
    () => service ?? createAuthService(),
  );
  const svc = service ?? fallbackService;

  const [state, setState] = useState<AuthState>({
    status: "loading",
    user: null,
    accountType: null,
    profile: null,
  });
  const [error, setError] = useState<AuthError | null>(null);

  // Guards setState against in-flight resolutions that finish after unmount.
  const mountedRef = useRef(true);
  // Guards applySession against stale resolutions finishing out of order.
  const generationRef = useRef(0);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const setStateIfMounted = useCallback((next: AuthState) => {
    if (mountedRef.current) setState(next);
  }, []);

  /** Presents a session (or its absence) as one of the four legal states. */
  const applySession = useCallback(
    async (session: AuthSession | null) => {
      const generation = ++generationRef.current;
      if (!session) {
        setStateIfMounted(SIGNED_OUT);
        return;
      }
      const resolved = await resolveProfile(session, (userId) =>
        svc.getProfile(userId),
      );
      if (!mountedRef.current || generation !== generationRef.current) return;
      if (!resolved) {
        setStateIfMounted(SIGNED_OUT);
        return;
      }
      setStateIfMounted({
        status: resolved.accountType,
        user: session.user,
        accountType: resolved.accountType,
        profile: resolved.profile,
      });
    },
    [svc, setStateIfMounted],
  );

  // Mount: restore the session, then subscribe for refresh / cross-tab events.
  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    void (async () => {
      try {
        const session = await svc.getSession();
        if (cancelled) return;
        await applySession(session);
      } catch {
        if (!cancelled) setStateIfMounted(SIGNED_OUT);
      }
      if (cancelled) return;
      unsubscribe = svc.onAuthChange((session) => {
        void applySession(session);
      });
    })();

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [svc, applySession, setStateIfMounted]);

  /** Runs an operation: clears stale errors, records failures, rethrows them. */
  const runOp = useCallback(async <T,>(op: () => Promise<T>): Promise<T> => {
    setError(null);
    try {
      return await op();
    } catch (err) {
      setError(toAuthError(err));
      throw err;
    }
  }, []);

  const signIn = useCallback(
    (input: SignInInput) =>
      runOp(async () => {
        const session = await svc.signIn(input);
        await applySession(session);
      }),
    [runOp, svc, applySession],
  );

  const signUp = useCallback(
    (input: SignUpInput): Promise<SignUpResult> =>
      runOp(() => svc.signUp(input)),
    [runOp, svc],
  );

  const signOut = useCallback(
    () =>
      runOp(async () => {
        await svc.signOut();
        await applySession(null);
      }),
    [runOp, svc, applySession],
  );

  const resetPassword = useCallback(
    (email: string) => runOp(() => svc.resetPassword(email)),
    [runOp, svc],
  );

  const resendConfirmation = useCallback(
    (email: string) => runOp(() => svc.resendConfirmation(email)),
    [runOp, svc],
  );

  const updatePassword = useCallback(
    (password: string) => runOp(() => svc.updatePassword(password)),
    [runOp, svc],
  );

  const exchangeCodeForSession = useCallback(
    (code: string) =>
      runOp(async () => {
        const session = await svc.exchangeCodeForSession(code);
        await applySession(session);
      }),
    [runOp, svc, applySession],
  );

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      error,
      signIn,
      signUp,
      signOut,
      resetPassword,
      resendConfirmation,
      updatePassword,
      exchangeCodeForSession,
      clearError,
    }),
    [
      state,
      error,
      signIn,
      signUp,
      signOut,
      resetPassword,
      resendConfirmation,
      updatePassword,
      exchangeCodeForSession,
      clearError,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Throws when used outside <AuthProvider> — a wiring bug, not a user state. */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
