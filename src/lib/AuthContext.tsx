// @context: Authentication context — Supabase-backed session provider
// @purpose: Provides session, user, signIn, signUp, signOut, and isLoading via React context

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { purgeLegacyProfileKeys } from "./legacyProfileKeys";
import { getSupabase } from "./supabaseClient";

export interface LegacyUser {
  id: string;
  email?: string;
}

export interface LegacySession {
  user: LegacyUser;
}

interface AuthContextType {
  session: LegacySession | null;
  user: LegacyUser | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    email: string,
    password: string,
    fullName?: string,
    role?: "tenant" | "landlord",
  ) => Promise<{ needsConfirmation: boolean }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<LegacySession | null>(null);
  const [user, setUser] = useState<LegacyUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await getSupabase().auth.getSession();
        if (cancelled) return;
        const u = data.session?.user;
        setUser(u ? { id: u.id, email: u.email } : null);
        setSession(u ? { user: { id: u.id, email: u.email } } : null);
      } catch {
        // Supabase not configured / unreachable — present as signed out.
        if (!cancelled) {
          setUser(null);
          setSession(null);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    try {
      const { data } = getSupabase().auth.onAuthStateChange((_e, s) => {
        const u = s?.user;
        setUser(u ? { id: u.id, email: u.email } : null);
        setSession(u ? { user: { id: u.id, email: u.email } } : null);
        setIsLoading(false);
      });
      return () => {
        cancelled = true;
        data.subscription.unsubscribe();
      };
    } catch {
      return () => {
        cancelled = true;
      };
    }
  }, []);

  const signOut = useCallback(async () => {
    // Purge before the await so legacy PII keys are cleared even if the
    // Supabase sign-out request fails or throws.
    purgeLegacyProfileKeys();
    await getSupabase().auth.signOut();
    setSession(null);
    setUser(null);
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { data, error } = await getSupabase().auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw error;
    const u = data.user;
    setSession(u ? { user: { id: u.id, email: u.email } } : null);
    setUser(u ? { id: u.id, email: u.email } : null);
  }, []);

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      fullName?: string,
      role: "tenant" | "landlord" = "tenant",
    ) => {
      const { data, error } = await getSupabase().auth.signUp({
        email: email.trim(),
        password,
        options: { data: { role, full_name: fullName } },
      });
      if (error) throw error;
      return { needsConfirmation: !data.session };
    },
    [],
  );

  return (
    <AuthContext.Provider
      value={{ session, user, isLoading, signOut, signIn, signUp }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
