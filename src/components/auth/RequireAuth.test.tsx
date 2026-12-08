// @context: RED tests for RequireAuth (plan T4.1)
// @purpose: Pins the guard contract: loading skeleton (no redirect, no modal),
//           signed_out redirect with returnTo, tenant blocked from /landlord/*,
//           landlord read-only notice on tenant surfaces, data-auth-required.
// @behavior: Uses MemoryRouter + AuthProvider with an injectable fake service.

import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useSearchParams } from "react-router-dom";
import type { ReactNode } from "react";
import { AuthProvider } from "../../lib/auth/AuthContext";
import type { AuthService, AuthSession } from "../../lib/auth/types";
import { RequireAuth } from "./RequireAuth";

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

function makeService(
  getSession: () => Promise<AuthSession | null>,
): AuthService {
  return {
    async signUp() {
      return { user: null, needsConfirmation: true };
    },
    async signIn() {
      throw new Error("signIn not used in this test");
    },
    async signOut() {},
    async resetPassword() {},
    async resendConfirmation() {},
    async updatePassword() {},
    getSession,
    async getProfile() {
      return null;
    },
    onAuthChange() {
      return () => {};
    },
    async exchangeCodeForSession() {
      throw new Error("exchangeCodeForSession not used in this test");
    },
  };
}

function LoginPage() {
  const [params] = useSearchParams();
  return <div>login-page:{params.get("returnTo") ?? ""}</div>;
}

function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

function renderGuard(
  entry: string,
  service: AuthService,
  guard: ReactNode,
): void {
  render(
    <AuthProvider service={service}>
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route path="/auth/login" element={<LoginPage />} />
          <Route
            path="/landlord/dashboard"
            element={
              <RequireAuth role="landlord">
                <div>landlord-area</div>
              </RequireAuth>
            }
          />
          <Route path="/favorites" element={guard} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

const tenantGuard = (
  <RequireAuth role="tenant">
    <div>favorites-page</div>
  </RequireAuth>
);

describe("RequireAuth", () => {
  it("renders children when status matches required role", async () => {
    renderGuard(
      "/favorites",
      makeService(async () => sessionFor("tenant")),
      tenantGuard,
    );

    expect(await screen.findByText("favorites-page")).toBeInTheDocument();
    expect(
      document.querySelector('[data-auth-required="true"]'),
    ).not.toBeNull();
  });

  it("redirects to /auth/login?returnTo=<path> when signed_out", async () => {
    renderGuard(
      "/favorites?ref=nav",
      makeService(async () => null),
      tenantGuard,
    );

    expect(
      await screen.findByText("login-page:/favorites?ref=nav"),
    ).toBeInTheDocument();
    expect(screen.queryByText("favorites-page")).not.toBeInTheDocument();
  });

  it("redirects to /auth/login when tenant tries /landlord/*", async () => {
    renderGuard(
      "/landlord/dashboard",
      makeService(async () => sessionFor("tenant")),
      tenantGuard,
    );

    expect(await screen.findByText(/^login-page:/)).toBeInTheDocument();
    expect(screen.queryByText("landlord-area")).not.toBeInTheDocument();
  });

  it("does not redirect during loading (renders no page content, no modal)", async () => {
    const gate = deferred<AuthSession | null>();
    renderGuard(
      "/favorites",
      makeService(() => gate.promise),
      tenantGuard,
    );

    // Session still resolving: neither the protected page nor the login
    // redirect may appear, and no auth modal may flash.
    expect(screen.queryByText("favorites-page")).not.toBeInTheDocument();
    expect(screen.queryByText(/^login-page:/)).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    gate.resolve(null);
    expect(await screen.findByText(/^login-page:/)).toBeInTheDocument();
  });

  it("renders skeleton while status is loading", async () => {
    const gate = deferred<AuthSession | null>();
    renderGuard(
      "/favorites",
      makeService(() => gate.promise),
      tenantGuard,
    );

    const skeleton = screen.getByRole("status");
    expect(skeleton).toHaveAttribute("aria-label", "Checking session");
    expect(skeleton).toHaveAttribute("aria-busy", "true");

    gate.resolve(sessionFor("tenant"));
    expect(await screen.findByText("favorites-page")).toBeInTheDocument();
  });

  it('marks container with data-auth-required="true"', async () => {
    renderGuard(
      "/favorites",
      makeService(async () => sessionFor("tenant")),
      tenantGuard,
    );

    await screen.findByText("favorites-page");
    const container = document.querySelector('[data-auth-required="true"]');
    expect(container).not.toBeNull();
    expect(container).toContainElement(screen.getByText("favorites-page"));
  });

  it("renders read-only notice with switch action when landlord visits a tenant surface", async () => {
    renderGuard(
      "/favorites",
      makeService(async () => sessionFor("landlord")),
      tenantGuard,
    );

    expect(
      await screen.findByText(/signed in as a landlord/i),
    ).toBeInTheDocument();
    expect(screen.queryByText("favorites-page")).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /switch to a tenant account/i }),
    );
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /switch to a tenant account/i }),
    ).toBeInTheDocument();
  });
});
