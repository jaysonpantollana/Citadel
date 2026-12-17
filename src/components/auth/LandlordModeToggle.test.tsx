// @context: Gate tests for LandlordModeToggle
// @purpose: Pins the landlord-mode gate contract: Landlord-ness comes only
//           from a resolved landlord session (profiles.role via the signup
//           trigger), never from submitting/closing the popup; tenants are
//           asked to switch accounts first; signed-out users register
//           through the landlord AuthModal and stay on Profile.
// @behavior: Fake AuthService captures the onAuthChange callback so tests can
//           emit sessions exactly as the real provider would after signUp.

import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider, useAuth } from "../../lib/auth/AuthContext";
import { LandlordProvider, useLandlord } from "../../lib/LandlordContext";
import type { AuthService, AuthSession } from "../../lib/auth/types";
import { LandlordModeToggle } from "./LandlordModeToggle";

const LANDLORD_SUBTITLE = "Create a landlord account to list your property.";

function sessionFor(accountType: "tenant" | "landlord"): AuthSession {
  return {
    user: {
      id: `${accountType}-1`,
      email: `${accountType}@citadel.test`,
      emailConfirmed: true,
      createdAt: "2026-12-06T00:00:00.000Z",
      app_metadata: { account_type: accountType },
    },
    storageMode: "local",
  };
}

interface FakeAuth {
  service: AuthService;
  signOut: ReturnType<typeof vi.fn>;
  hasListener: () => boolean;
  emit: (session: AuthSession | null) => void;
}

function makeFake(
  options: {
    initial?: AuthSession | null;
    signInSession?: AuthSession;
    needsConfirmation?: boolean;
  } = {},
): FakeAuth {
  let listener: ((session: AuthSession | null) => void) | null = null;
  const signOut = vi.fn(async () => {});
  const service: AuthService = {
    async signUp() {
      return {
        user: null,
        needsConfirmation: options.needsConfirmation ?? false,
      };
    },
    async signIn() {
      return options.signInSession ?? sessionFor("tenant");
    },
    signOut,
    async resetPassword() {},
    async resendConfirmation() {},
    async updatePassword() {},
    async getSession() {
      return options.initial ?? null;
    },
    async getProfile() {
      return null;
    },
    onAuthChange(cb) {
      listener = cb;
      return () => {
        listener = null;
      };
    },
    async exchangeCodeForSession() {
      throw new Error("exchangeCodeForSession not used in this test");
    },
  };
  return {
    service,
    signOut,
    hasListener: () => listener !== null,
    emit(session) {
      if (!listener) throw new Error("onAuthChange not subscribed yet");
      listener(session);
    },
  };
}

function LandlordProbe() {
  const { isLandlord } = useLandlord();
  return <div data-testid="landlord-on">{String(isLandlord)}</div>;
}

function StatusProbe() {
  const { status } = useAuth();
  return <div data-testid="auth-status">{status}</div>;
}

function renderToggle(fake: FakeAuth): void {
  render(
    <MemoryRouter>
      <AuthProvider service={fake.service}>
        <LandlordProvider>
          <LandlordModeToggle />
          <LandlordProbe />
          <StatusProbe />
        </LandlordProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

async function awaitStatus(expected: string): Promise<void> {
  await waitFor(() =>
    expect(screen.getByTestId("auth-status")).toHaveTextContent(expected),
  );
}

async function fillRegisterForm(
  user: ReturnType<typeof userEvent.setup>,
): Promise<void> {
  await user.type(screen.getByLabelText("Full name"), "Maria Santos");
  await user.type(screen.getByLabelText("Email"), "maria.landlord@example.com");
  await user.type(screen.getByLabelText("Password"), "Password123");
  await user.click(screen.getByRole("button", { name: "Continue" }));
  await user.type(screen.getByLabelText("Phone number"), "+63 912 345 6789");
}

async function emitWhenSubscribed(
  fake: FakeAuth,
  session: AuthSession | null,
): Promise<void> {
  await waitFor(() => expect(fake.hasListener()).toBe(true));
  fake.emit(session);
}

describe("LandlordModeToggle", () => {
  it("signed-out click opens landlord register popup; emitting a landlord session after signup turns toggle on", async () => {
    const user = userEvent.setup();
    const fake = makeFake();
    renderToggle(fake);
    await awaitStatus("signed_out");

    await user.click(screen.getByRole("switch", { name: /Landlord Mode/ }));

    expect(screen.getByText(LANDLORD_SUBTITLE)).toBeInTheDocument();
    // Phone is on register step 2; step 1 (name/email/password) comes first.
    expect(screen.queryByLabelText("Phone number")).toBeNull();

    await fillRegisterForm(user);
    expect(
      (screen.getByLabelText("Phone number") as HTMLInputElement).required,
    ).toBe(true);
    await user.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() =>
      expect(screen.queryByText(LANDLORD_SUBTITLE)).toBeNull(),
    );
    expect(screen.getByTestId("landlord-on")).not.toHaveTextContent("true");

    await emitWhenSubscribed(fake, sessionFor("landlord"));

    await waitFor(() =>
      expect(screen.getByTestId("landlord-on")).toHaveTextContent("true"),
    );
    expect(screen.queryByText(LANDLORD_SUBTITLE)).toBeNull();
  });

  it("tenant click asks to switch; confirming signs out then opens landlord popup", async () => {
    const user = userEvent.setup();
    const fake = makeFake({ initial: sessionFor("tenant") });
    renderToggle(fake);
    await awaitStatus("tenant");

    await user.click(screen.getByRole("switch", { name: /Landlord Mode/ }));

    expect(
      screen.getByText(/Switch to a landlord account/),
    ).toBeInTheDocument();
    expect(screen.getByText(/separate/i)).toBeInTheDocument();
    expect(screen.getByText(/different email/i)).toBeInTheDocument();
    expect(screen.queryByLabelText("Phone number")).toBeNull();
    expect(screen.getByTestId("landlord-on")).not.toHaveTextContent("true");

    await user.click(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() => expect(fake.signOut).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(LANDLORD_SUBTITLE)).toBeInTheDocument();
  });

  it("tenant click then cancel leaves toggle off and does not sign out", async () => {
    const user = userEvent.setup();
    const fake = makeFake({ initial: sessionFor("tenant") });
    renderToggle(fake);
    await awaitStatus("tenant");

    await user.click(screen.getByRole("switch", { name: /Landlord Mode/ }));
    expect(
      screen.getByText(/Switch to a landlord account/),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(fake.signOut).not.toHaveBeenCalled();
    expect(screen.getByTestId("landlord-on")).not.toHaveTextContent("true");
    expect(screen.queryByText(/Switch to a landlord account/)).toBeNull();
  });

  it("landlord session turns on with no popup, and off again without re-auth", async () => {
    const user = userEvent.setup();
    const fake = makeFake({ initial: sessionFor("landlord") });
    renderToggle(fake);
    await awaitStatus("landlord");

    // A resolved landlord session enables landlord mode on its own —
    // no click or popup needed (returning landlords land in mode).
    await waitFor(() =>
      expect(screen.getByTestId("landlord-on")).toHaveTextContent("true"),
    );
    expect(screen.queryByText(/Switch to a landlord account/)).toBeNull();
    expect(screen.queryByLabelText("Phone number")).toBeNull();

    await user.click(screen.getByRole("switch", { name: /Landlord Mode/ }));
    await waitFor(() =>
      expect(screen.getByTestId("landlord-on")).not.toHaveTextContent("true"),
    );

    await user.click(screen.getByRole("switch", { name: /Landlord Mode/ }));
    await waitFor(() =>
      expect(screen.getByTestId("landlord-on")).toHaveTextContent("true"),
    );
    expect(screen.queryByText(/Switch to a landlord account/)).toBeNull();
    expect(screen.queryByLabelText("Phone number")).toBeNull();
  });

  it("closing the popup without a landlord session leaves toggle off", async () => {
    const user = userEvent.setup();
    const fake = makeFake();
    renderToggle(fake);
    await awaitStatus("signed_out");

    await user.click(screen.getByRole("switch", { name: /Landlord Mode/ }));
    expect(screen.getByText(LANDLORD_SUBTITLE)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Close" }));

    await waitFor(() =>
      expect(screen.queryByText(LANDLORD_SUBTITLE)).toBeNull(),
    );
    expect(screen.getByTestId("landlord-on")).not.toHaveTextContent("true");
  });

  it("tenant credentials in the landlord popup leave toggle off", async () => {
    const user = userEvent.setup();
    const fake = makeFake({ signInSession: sessionFor("tenant") });
    renderToggle(fake);
    await awaitStatus("signed_out");

    await user.click(screen.getByRole("switch", { name: /Landlord Mode/ }));
    expect(screen.getByText(LANDLORD_SUBTITLE)).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Sign in" }));
    await user.type(screen.getByLabelText("Email"), "tenant@example.com");
    await user.type(screen.getByLabelText("Password"), "Password123");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await awaitStatus("tenant");
    await waitFor(() =>
      expect(screen.queryByText(LANDLORD_SUBTITLE)).toBeNull(),
    );
    expect(screen.getByTestId("landlord-on")).not.toHaveTextContent("true");
  });

  it("pending email confirmation leaves toggle off", async () => {
    const user = userEvent.setup();
    const fake = makeFake({ needsConfirmation: true });
    renderToggle(fake);
    await awaitStatus("signed_out");

    await user.click(screen.getByRole("switch", { name: /Landlord Mode/ }));
    expect(screen.getByText(LANDLORD_SUBTITLE)).toBeInTheDocument();

    await fillRegisterForm(user);
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByText("Check your email")).toBeInTheDocument();
    expect(screen.getByTestId("landlord-on")).not.toHaveTextContent("true");
  });
});
