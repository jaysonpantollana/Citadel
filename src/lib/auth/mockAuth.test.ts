import { describe, it, expect, beforeEach } from "vitest";
import { createMockAuthService, resetMockAuthState } from "./mockAuth";
import { AuthOperationError } from "./types";
import { MOCK_PASSWORD } from "../../mocks/db";

const TENANT_EMAIL = "juan.delacruz@citadel.test";
const LANDLORD_EMAIL = "maria.santos@citadel.test";

describe("MockAuthService", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    resetMockAuthState();
  });

  it("rejects an unknown email with invalid_credentials (no email-existence leak)", async () => {
    const svc = createMockAuthService();
    await expect(
      svc.signIn({
        email: "nobody@citadel.test",
        password: MOCK_PASSWORD,
        remember: true,
      }),
    ).rejects.toMatchObject({ code: "invalid_credentials" });
  });

  it("rejects a wrong password with invalid_credentials", async () => {
    const svc = createMockAuthService();
    await expect(
      svc.signIn({
        email: TENANT_EMAIL,
        password: "wrong-password-1",
        remember: true,
      }),
    ).rejects.toMatchObject({ code: "invalid_credentials" });
  });

  it("returns a session with storageMode from the remember flag", async () => {
    const svc = createMockAuthService();
    const session = await svc.signIn({
      email: TENANT_EMAIL,
      password: MOCK_PASSWORD,
      remember: true,
    });
    expect(session.storageMode).toBe("local");
    expect(session.user.email).toBe(TENANT_EMAIL);

    const svc2 = createMockAuthService();
    const tab = await svc2.signIn({
      email: TENANT_EMAIL,
      password: MOCK_PASSWORD,
      remember: false,
    });
    expect(tab.storageMode).toBe("session");
  });

  it("signs in case-insensitively", async () => {
    const svc = createMockAuthService();
    const session = await svc.signIn({
      email: TENANT_EMAIL.toUpperCase(),
      password: MOCK_PASSWORD,
      remember: true,
    });
    expect(session.user.id).toBeTruthy();
  });

  it("signUp creates a tenant profile when accountType is tenant", async () => {
    const svc = createMockAuthService();
    const result = await svc.signUp({
      email: "new.tenant@citadel.test",
      password: MOCK_PASSWORD,
      fullName: "New Tenant",
      accountType: "tenant",
    });
    expect(result.user).not.toBeNull();
    expect(result.needsConfirmation).toBe(true);

    const session = await svc.signIn({
      email: "new.tenant@citadel.test",
      password: MOCK_PASSWORD,
      remember: true,
    });
    expect(session.user.email).toBe("new.tenant@citadel.test");
  });

  it("signUp creates a landlord profile with verification_status pending", async () => {
    const svc = createMockAuthService();
    await svc.signUp({
      email: "new.landlord@citadel.test",
      password: MOCK_PASSWORD,
      fullName: "New Landlord",
      accountType: "landlord",
      phone: "+639171234567",
      businessName: "New Lodging",
    });
    const session = await svc.signIn({
      email: "new.landlord@citadel.test",
      password: MOCK_PASSWORD,
      remember: true,
    });
    const profile = await svc.getProfile(session.user.id);
    expect(profile?.account_type).toBe("landlord");
    expect(profile?.verification_status).toBe("pending");
    expect(profile?.business_name).toBe("New Lodging");
  });

  it("signUp rejects a duplicate email with user_exists", async () => {
    const svc = createMockAuthService();
    await expect(
      svc.signUp({
        email: TENANT_EMAIL,
        password: MOCK_PASSWORD,
        fullName: "Dup",
        accountType: "tenant",
      }),
    ).rejects.toMatchObject({ code: "user_exists" });
  });

  it("getSession returns null when no session is stored", async () => {
    const svc = createMockAuthService();
    expect(await svc.getSession()).toBeNull();
  });

  it("getSession restores a stored session in a fresh service instance (page reload)", async () => {
    const svc = createMockAuthService();
    await svc.signIn({
      email: TENANT_EMAIL,
      password: MOCK_PASSWORD,
      remember: true,
    });

    resetMockAuthState({ keepStorage: true });
    const reloaded = createMockAuthService();
    const session = await reloaded.getSession();
    expect(session?.user.email).toBe(TENANT_EMAIL);
    expect(session?.storageMode).toBe("local");
  });

  it("does not restore a session-only login from sessionStorage when storage was cleared", async () => {
    const svc = createMockAuthService();
    await svc.signIn({
      email: TENANT_EMAIL,
      password: MOCK_PASSWORD,
      remember: false,
    });
    // Simulate tab close: sessionStorage is gone.
    window.sessionStorage.clear();
    resetMockAuthState({ keepStorage: true });
    expect(await createMockAuthService().getSession()).toBeNull();
  });

  it("signOut clears storage and getSession returns null", async () => {
    const svc = createMockAuthService();
    await svc.signIn({
      email: TENANT_EMAIL,
      password: MOCK_PASSWORD,
      remember: true,
    });
    await svc.signOut();
    expect(await svc.getSession()).toBeNull();
    expect(window.localStorage.getItem("citadel-auth-session")).toBeNull();
  });

  it("onAuthChange fires with the session on signIn and null on signOut", async () => {
    const svc = createMockAuthService();
    const seen: (string | null)[] = [];
    const unsubscribe = svc.onAuthChange((s) =>
      seen.push(s?.user.email ?? null),
    );

    await svc.signIn({
      email: TENANT_EMAIL,
      password: MOCK_PASSWORD,
      remember: true,
    });
    await svc.signOut();
    unsubscribe();

    expect(seen).toEqual([TENANT_EMAIL, null]);
  });

  it("stops notifying after unsubscribe", async () => {
    const svc = createMockAuthService();
    const seen: (string | null)[] = [];
    const unsubscribe = svc.onAuthChange((s) =>
      seen.push(s?.user.email ?? null),
    );
    unsubscribe();
    await svc.signIn({
      email: TENANT_EMAIL,
      password: MOCK_PASSWORD,
      remember: true,
    });
    expect(seen).toHaveLength(0);
  });

  it("exchangeCodeForSession throws AuthOperationError for an unknown code", async () => {
    const svc = createMockAuthService();
    await expect(
      svc.exchangeCodeForSession("bogus-code"),
    ).rejects.toBeInstanceOf(AuthOperationError);
  });

  it("exchangeCodeForSession restores the session for a code issued by signUp", async () => {
    const svc = createMockAuthService();
    await svc.signUp({
      email: "code.user@citadel.test",
      password: MOCK_PASSWORD,
      fullName: "Code User",
      accountType: "tenant",
    });
    // Mock emits the confirmation code through the result of resendConfirmation-adjacent
    // flow; the test hook below exposes the last issued code.
    const code = svc.getLastIssuedCodeForTests();
    expect(code).toBeTruthy();
    const session = await svc.exchangeCodeForSession(code!);
    expect(session.user.email).toBe("code.user@citadel.test");
  });

  it("resetPassword and resendConfirmation resolve without throwing (mock)", async () => {
    const svc = createMockAuthService();
    await expect(svc.resetPassword(TENANT_EMAIL)).resolves.toBeUndefined();
    await expect(svc.resendConfirmation(TENANT_EMAIL)).resolves.toBeUndefined();
  });

  it("updatePassword changes the credential so the old password stops working", async () => {
    const svc = createMockAuthService();
    await svc.signIn({
      email: TENANT_EMAIL,
      password: MOCK_PASSWORD,
      remember: true,
    });
    await svc.updatePassword("NewPass123!");
    await svc.signOut();
    await expect(
      svc.signIn({
        email: TENANT_EMAIL,
        password: "NewPass123!",
        remember: true,
      }),
    ).resolves.toBeTruthy();
    await expect(
      svc.signIn({
        email: TENANT_EMAIL,
        password: MOCK_PASSWORD,
        remember: true,
      }),
    ).rejects.toBeInstanceOf(AuthOperationError);
  });

  it("updatePassword throws when no session is active", async () => {
    const svc = createMockAuthService();
    await expect(svc.updatePassword("NewPass123!")).rejects.toBeInstanceOf(
      AuthOperationError,
    );
  });

  it("updatePassword rejects passwords below the minimum length", async () => {
    const svc = createMockAuthService();
    await svc.signIn({
      email: TENANT_EMAIL,
      password: MOCK_PASSWORD,
      remember: true,
    });
    await expect(svc.updatePassword("short")).rejects.toMatchObject({
      code: "weak_password",
    });
  });

  it("getProfile returns the tenant profile for a tenant account", async () => {
    const svc = createMockAuthService();
    const session = await svc.signIn({
      email: TENANT_EMAIL,
      password: MOCK_PASSWORD,
      remember: true,
    });
    const profile = await svc.getProfile(session.user.id);
    expect(profile?.account_type).toBe("tenant");
    expect(profile?.full_name).toBeTruthy();
  });

  it("maps seeded landlord profiles to account_type landlord with verification status", async () => {
    const svc = createMockAuthService();
    const session = await svc.signIn({
      email: LANDLORD_EMAIL,
      password: MOCK_PASSWORD,
      remember: true,
    });
    const profile = await svc.getProfile(session.user.id);
    expect(profile?.account_type).toBe("landlord");
    expect(profile?.verification_status).toBe("approved");
    expect(profile?.phone).toBeTruthy();
  });
});
