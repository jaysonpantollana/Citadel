// @context: RED tests for ModeToggle (plan T4.3)
// @purpose: Pins the pill contract: two radio options, tenant default,
//           localStorage write under AUTH_MODE_KEY, and — critically —
//           the toggle is UI-only: it never changes auth status/permissions.

import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import type { ReactNode } from "react";
import { AuthProvider, useAuth } from "../../lib/auth/AuthContext";
import type { AuthService, AuthSession } from "../../lib/auth/types";
import { AUTH_MODE_KEY } from "../../lib/auth/storage";
import { ModeToggle } from "./ModeToggle";

function tenantSession(): AuthSession {
  return {
    user: {
      id: "tenant-1",
      email: "juan.delacruz@citadel.test",
      emailConfirmed: true,
      createdAt: "2026-12-06T00:00:00.000Z",
      app_metadata: { account_type: "tenant" },
    },
    storageMode: "local",
  };
}

function makeService(session: AuthSession | null): AuthService {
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
    async getSession() {
      return session;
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
  };
}

function StatusProbe() {
  const { status } = useAuth();
  return <div data-testid="auth-status">{status}</div>;
}

function renderToggle(service?: AuthService): void {
  const wrapper = (children: ReactNode) =>
    service ? (
      <AuthProvider service={service}>{children}</AuthProvider>
    ) : (
      <>{children}</>
    );
  render(wrapper(<ModeToggle />));
}

describe("ModeToggle", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders Tenant and Landlord options", () => {
    renderToggle();

    expect(screen.getByRole("radiogroup")).toHaveAttribute(
      "aria-label",
      "Account mode",
    );
    expect(screen.getByRole("radio", { name: "Tenant" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Landlord" })).toBeInTheDocument();
  });

  it("defaults to tenant when no stored mode", () => {
    renderToggle();

    expect(screen.getByRole("radio", { name: "Tenant" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByRole("radio", { name: "Landlord" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
    expect(localStorage.getItem(AUTH_MODE_KEY)).toBeNull();
  });

  it("clicking Landlord writes citadel-mode=landlord to localStorage", () => {
    renderToggle();

    fireEvent.click(screen.getByRole("radio", { name: "Landlord" }));

    expect(localStorage.getItem(AUTH_MODE_KEY)).toBe("landlord");
    expect(screen.getByRole("radio", { name: "Landlord" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByRole("radio", { name: "Tenant" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });

  it("does not change auth status or permissions (status stays tenant after toggle)", async () => {
    render(
      <AuthProvider service={makeService(tenantSession())}>
        <ModeToggle />
        <StatusProbe />
      </AuthProvider>,
    );

    expect(await screen.findByTestId("auth-status")).toHaveTextContent(
      "tenant",
    );

    fireEvent.click(screen.getByRole("radio", { name: "Landlord" }));

    // UI-only preference: the session and its permissions are untouched.
    expect(screen.getByTestId("auth-status")).toHaveTextContent("tenant");
    expect(localStorage.getItem(AUTH_MODE_KEY)).toBe("landlord");
  });
});
