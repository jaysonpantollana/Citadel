import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { AuthProvider, useAuth } from "./AuthContext";
import { createMockAuthService, resetMockAuthState } from "./mockAuth";
import { AUTH_SESSION_KEY } from "./storage";
import type {
  AccountType,
  AuthProfile,
  AuthService,
  AuthSession,
  StorageMode,
} from "./types";
import { MOCK_PASSWORD } from "../../mocks/db";

const TENANT_EMAIL = "juan.delacruz@citadel.test";

type Listener = (session: AuthSession | null) => void;

/** Injectable fake: lets each test script getSession/getProfile/signIn. */
interface FakeService extends AuthService {
  subscribeCount: number;
  unsubscribeCount: number;
  emit(session: AuthSession | null): void;
}

function makeService(overrides: Partial<AuthService> = {}): FakeService {
  let listener: Listener | null = null;
  const fake: FakeService = {
    subscribeCount: 0,
    unsubscribeCount: 0,
    emit(session) {
      listener?.(session);
    },
    async getSession() {
      return null;
    },
    async getProfile() {
      return null;
    },
    onAuthChange(cb) {
      listener = cb;
      fake.subscribeCount += 1;
      return () => {
        listener = null;
        fake.unsubscribeCount += 1;
      };
    },
    async signUp() {
      return { user: null, needsConfirmation: true };
    },
    async signIn() {
      throw new Error("signIn not stubbed for this test");
    },
    async signOut() {
      listener?.(null);
    },
    async resetPassword() {},
    async resendConfirmation() {},
    async updatePassword() {},
    async exchangeCodeForSession() {
      throw new Error("exchangeCodeForSession not stubbed for this test");
    },
    ...overrides,
  };
  return fake;
}

function sessionFor(
  id: string,
  accountType?: AccountType,
  storageMode: StorageMode = "local",
): AuthSession {
  return {
    user: {
      id,
      email: `${id}@citadel.test`,
      emailConfirmed: true,
      createdAt: "2026-12-05T00:00:00.000Z",
      app_metadata: accountType ? { account_type: accountType } : undefined,
    },
    storageMode,
  };
}

function profileFor(id: string, accountType: AccountType): AuthProfile {
  return {
    id,
    full_name: "Test User",
    phone: null,
    avatar_url: null,
    account_type: accountType,
  };
}

function renderAuth(service: AuthService) {
  return renderHook(() => useAuth(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <AuthProvider service={service}>{children}</AuthProvider>
    ),
  });
}

describe("AuthProvider state machine", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    resetMockAuthState();
  });

  it("starts in loading and resolves to signed_out when getSession returns null", async () => {
    let release: (session: AuthSession | null) => void = () => {};
    const pending = new Promise<AuthSession | null>((resolve) => {
      release = resolve;
    });
    const svc = makeService({ getSession: () => pending });

    const { result } = renderAuth(svc);
    expect(result.current.status).toBe("loading");

    await act(async () => {
      release(null);
    });
    expect(result.current.status).toBe("signed_out");
    expect(result.current.user).toBeNull();
    expect(result.current.accountType).toBeNull();
    expect(result.current.profile).toBeNull();
  });

  it("resolves to tenant when session + tenant profile exist", async () => {
    const svc = makeService({
      getSession: async () => sessionFor("u-tenant", "tenant"),
      getProfile: async () => profileFor("u-tenant", "tenant"),
    });

    const { result } = renderAuth(svc);
    await waitFor(() => expect(result.current.status).toBe("tenant"));
    expect(result.current.accountType).toBe("tenant");
    expect(result.current.user?.id).toBe("u-tenant");
    expect(result.current.profile?.full_name).toBe("Test User");
  });

  it("resolves to landlord when session + landlord profile exist", async () => {
    const svc = makeService({
      getSession: async () => sessionFor("u-landlord", "landlord"),
      getProfile: async () => profileFor("u-landlord", "landlord"),
    });

    const { result } = renderAuth(svc);
    await waitFor(() => expect(result.current.status).toBe("landlord"));
    expect(result.current.accountType).toBe("landlord");
    expect(result.current.user?.id).toBe("u-landlord");
    expect(result.current.profile?.account_type).toBe("landlord");
  });

  it("treats unresolvable account type as signed_out (never a fifth state)", async () => {
    const svc = makeService({
      getSession: async () => sessionFor("u-ghost"),
      getProfile: async () => null,
    });

    const { result } = renderAuth(svc);
    await waitFor(() => expect(result.current.status).toBe("signed_out"));
    expect(result.current.status).not.toBe("loading");
    expect(result.current.user).toBeNull();
    expect(result.current.accountType).toBeNull();
  });

  it("falls back to profile membership when app_metadata is missing", async () => {
    const svc = makeService({
      getSession: async () => sessionFor("u-tenant"),
      getProfile: async () => profileFor("u-tenant", "tenant"),
    });

    const { result } = renderAuth(svc);
    await waitFor(() => expect(result.current.status).toBe("tenant"));
    expect(result.current.accountType).toBe("tenant");
    expect(result.current.profile?.id).toBe("u-tenant");
  });

  it("maps admin account type to signed_out (never a fifth state)", async () => {
    // Admin arriving via app_metadata (the metadata path).
    const viaMetadata = makeService({
      getSession: async () => sessionFor("u-admin", "admin"),
      getProfile: async () => null,
    });
    const first = renderAuth(viaMetadata);
    await waitFor(() => expect(first.result.current.status).toBe("signed_out"));
    first.unmount();

    // Admin arriving via a profile row only (the membership path).
    const viaProfile = makeService({
      getSession: async () => sessionFor("u-admin"),
      getProfile: async () => profileFor("u-admin", "admin"),
    });
    const second = renderAuth(viaProfile);
    await waitFor(() =>
      expect(second.result.current.status).toBe("signed_out"),
    );
    expect(second.result.current.accountType).toBeNull();
  });

  it("signIn updates status and profile", async () => {
    const svc = makeService({
      signIn: async () => sessionFor("u-tenant", "tenant"),
      getProfile: async () => profileFor("u-tenant", "tenant"),
    });

    const { result } = renderAuth(svc);
    await waitFor(() => expect(result.current.status).toBe("signed_out"));

    await act(async () => {
      await result.current.signIn({
        email: TENANT_EMAIL,
        password: MOCK_PASSWORD,
        remember: true,
      });
    });

    expect(result.current.status).toBe("tenant");
    expect(result.current.user?.id).toBe("u-tenant");
    expect(result.current.accountType).toBe("tenant");
    expect(result.current.profile?.full_name).toBe("Test User");
  });

  it("signOut resets to signed_out and clears user", async () => {
    const svc = makeService({
      signIn: async () => sessionFor("u-tenant", "tenant"),
      getProfile: async () => profileFor("u-tenant", "tenant"),
    });

    const { result } = renderAuth(svc);
    await waitFor(() => expect(result.current.status).toBe("signed_out"));

    await act(async () => {
      await result.current.signIn({
        email: TENANT_EMAIL,
        password: MOCK_PASSWORD,
        remember: true,
      });
    });
    expect(result.current.status).toBe("tenant");

    await act(async () => {
      await result.current.signOut();
    });
    expect(result.current.status).toBe("signed_out");
    expect(result.current.user).toBeNull();
    expect(result.current.accountType).toBeNull();
    expect(result.current.profile).toBeNull();
  });

  it("switching storage mode on signIn persists to the chosen store", async () => {
    const svc = createMockAuthService();
    const { result } = renderAuth(svc);
    await waitFor(() => expect(result.current.status).toBe("signed_out"));

    // Remember me OFF -> tab-only sessionStorage, localStorage untouched.
    await act(async () => {
      await result.current.signIn({
        email: TENANT_EMAIL,
        password: MOCK_PASSWORD,
        remember: false,
      });
    });
    expect(result.current.status).toBe("tenant");
    expect(window.sessionStorage.getItem(AUTH_SESSION_KEY)).not.toBeNull();
    expect(window.localStorage.getItem(AUTH_SESSION_KEY)).toBeNull();

    await act(async () => {
      await result.current.signOut();
    });

    // Remember me ON -> survives the tab, sessionStorage cleared.
    await act(async () => {
      await result.current.signIn({
        email: TENANT_EMAIL,
        password: MOCK_PASSWORD,
        remember: true,
      });
    });
    expect(result.current.status).toBe("tenant");
    expect(window.localStorage.getItem(AUTH_SESSION_KEY)).not.toBeNull();
    expect(window.sessionStorage.getItem(AUTH_SESSION_KEY)).toBeNull();
  });

  it("subscribe is cleaned up on unmount (no state update after unmount)", async () => {
    const svc = makeService({
      getSession: async () => sessionFor("u-tenant", "tenant"),
      getProfile: async () => profileFor("u-tenant", "tenant"),
    });

    const { result, unmount } = renderAuth(svc);
    await waitFor(() => expect(result.current.status).toBe("tenant"));
    expect(svc.subscribeCount).toBe(1);

    unmount();
    expect(svc.unsubscribeCount).toBe(1);

    // A late emit must be a no-op: the listener is gone, nothing throws.
    expect(() => svc.emit(sessionFor("u-tenant", "tenant"))).not.toThrow();
  });
});
