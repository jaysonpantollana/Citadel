// @context: RED tests for ReturnToHandler (plan T5.5)
// @purpose: Pins post-auth routing: sanitized returnTo navigation after a
//           successful sign-in, the citadel:switch-account event opening the
//           switch dialog, and no navigation when returnTo is absent.
// @behavior: MemoryRouter + AuthProvider with an injectable fake service.

import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "../../lib/auth/AuthContext";
import type { AuthService, AuthSession } from "../../lib/auth/types";
import { ReturnToHandler } from "./ReturnToHandler";

function sessionFor(accountType: "tenant" | "landlord"): AuthSession {
  return {
    user: {
      id: `user-${accountType}`,
      email: `${accountType}@citadel.test`,
      emailConfirmed: true,
      createdAt: "2026-12-06T00:00:00.000Z",
      app_metadata: { account_type: accountType },
    },
    storageMode: "local",
  };
}

function makeService(overrides: Partial<AuthService> = {}): AuthService {
  return {
    async signUp() {
      return { user: null, needsConfirmation: true };
    },
    async signIn() {
      throw new Error("signIn not stubbed in this test");
    },
    async signOut() {},
    async resetPassword() {},
    async resendConfirmation() {},
    async updatePassword() {},
    async getSession() {
      return null;
    },
    async getProfile() {
      return null;
    },
    onAuthChange() {
      return () => {};
    },
    async exchangeCodeForSession() {
      throw new Error("exchangeCodeForSession not used in this test");
    },
    ...overrides,
  };
}

function LocationProbe() {
  const location = useLocation();
  return (
    <div data-testid="location">{location.pathname + location.search}</div>
  );
}

function SignInButton() {
  const { signIn } = useAuth();
  return (
    <button
      type="button"
      onClick={() =>
        void signIn({
          email: "tenant@example.com",
          password: "Password123!",
          remember: true,
        })
      }
    >
      do-sign-in
    </button>
  );
}

function renderHandler(
  initialEntry: string,
  overrides: Partial<AuthService> = {},
): { service: AuthService } {
  const service = makeService(overrides);
  render(
    <AuthProvider service={service}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <ReturnToHandler />
        <SignInButton />
        <LocationProbe />
      </MemoryRouter>
    </AuthProvider>,
  );
  return { service };
}

describe("ReturnToHandler", () => {
  it("navigates to returnTo after successful sign-in", async () => {
    const user = userEvent.setup();
    renderHandler("/auth/login?returnTo=%2Flisting%2F123", {
      signIn: vi.fn().mockResolvedValue(sessionFor("tenant")),
    });
    await user.click(screen.getByRole("button", { name: "do-sign-in" }));
    await waitFor(() =>
      expect(screen.getByTestId("location").textContent).toBe("/listing/123"),
    );
  });

  it("listens for citadel:switch-account and opens SwitchAccountDialog", async () => {
    renderHandler("/auth/login");
    act(() => {
      window.dispatchEvent(
        new CustomEvent("citadel:switch-account", {
          detail: { from: "tenant", to: "landlord" },
        }),
      );
    });
    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toMatch(/Switch to a landlord account\?/);
  });

  it("does not navigate when no returnTo", async () => {
    const user = userEvent.setup();
    const { service } = renderHandler("/auth/login", {
      signIn: vi.fn().mockResolvedValue(sessionFor("tenant")),
    });
    await user.click(screen.getByRole("button", { name: "do-sign-in" }));
    await waitFor(() => expect(service.signIn).toHaveBeenCalled());
    // Give any (incorrect) navigation effect a chance to run before asserting.
    await waitFor(() =>
      expect(screen.getByTestId("location").textContent).toBe("/auth/login"),
    );
  });
});
