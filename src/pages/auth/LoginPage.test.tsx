// @context: RED tests for LoginPage (plan T6.1)
// @purpose: Pins the login page wrapper contract: the shared AuthModal is
//           preloaded open on the sign_in tab, the ?returnTo= query string is
//           forwarded to it (proven end-to-end by a successful sign-in
//           navigating there), and a listing bounce is explained with the
//           "Sign in to view this listing" copy.
// @behavior: MemoryRouter + AuthProvider with an injectable fake service;
//            a LocationProbe exposes the current path so redirect behavior
//            is observable without mounting the full route table.

import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { AuthProvider } from "../../lib/auth/AuthContext";
import type { AuthService, AuthSession } from "../../lib/auth/types";
import { LoginPage } from "./LoginPage";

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

function renderPage(entry: string, overrides: Partial<AuthService> = {}) {
  const service = makeService(overrides);
  render(
    <AuthProvider service={service}>
      <MemoryRouter initialEntries={[entry]}>
        <LocationProbe />
        <LoginPage />
      </MemoryRouter>
    </AuthProvider>,
  );
  return { service };
}

async function fillSignInForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Email"), "tenant@example.com");
  await user.type(screen.getByLabelText("Password"), "Password123!");
}

describe("LoginPage", () => {
  it("renders AuthModal preloaded with sign_in mode", () => {
    renderPage("/auth/login");
    expect(screen.getByRole("heading", { name: "Welcome back" })).toBeDefined();
    const signInTab = screen.getByRole("tab", { name: "Sign in" });
    expect(signInTab.getAttribute("aria-selected")).toBe("true");
  });

  it("passes returnTo from query string to AuthModal", async () => {
    const user = userEvent.setup();
    renderPage("/auth/login?returnTo=%2Flisting%2F42", {
      signIn: vi.fn().mockResolvedValue(sessionFor("tenant")),
    });
    expect(screen.getByTestId("location").textContent).toBe(
      "/auth/login?returnTo=%2Flisting%2F42",
    );
    await fillSignInForm(user);
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() =>
      expect(screen.getByTestId("location").textContent).toBe("/listing/42"),
    );
  });

  it('renders "Sign in to view this listing" copy when returnTo points at a listing', () => {
    renderPage("/auth/login?returnTo=%2Flisting%2F42");
    expect(
      screen.getByRole("heading", { name: "Sign in to view this listing" }),
    ).toBeDefined();
  });

  it("omits the listing copy when returnTo points elsewhere", () => {
    renderPage("/auth/login?returnTo=%2Ffavorites");
    expect(
      screen.queryByRole("heading", { name: "Sign in to view this listing" }),
    ).toBeNull();
    expect(screen.getByRole("heading", { name: "Welcome back" })).toBeDefined();
  });
});
