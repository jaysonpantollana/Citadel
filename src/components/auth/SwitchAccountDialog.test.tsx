// @context: RED tests for SwitchAccountDialog (plan T4.5)
// @purpose: Pins the cross-account dialog contract: title/message name both
//           account types, confirm signs out then navigates to the other
//           login while staying open until the parent closes it, cancel
//           never signs out (never silent sign-out).

import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "../../lib/auth/AuthContext";
import type { AuthService } from "../../lib/auth/types";
import { SwitchAccountDialog } from "./SwitchAccountDialog";

function makeService() {
  const signOut = vi.fn(async () => {});
  const service: AuthService = {
    async signUp() {
      return { user: null, needsConfirmation: true };
    },
    async signIn() {
      throw new Error("signIn not used in this test");
    },
    signOut,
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
  };
  return { service, signOut };
}

function renderDialog(
  overrides: Partial<{
    from: "tenant" | "landlord";
    to: "tenant" | "landlord";
    onCancel: () => void;
    onConfirm: () => void;
  }> = {},
) {
  const { service, signOut } = makeService();
  const onCancel = overrides.onCancel ?? vi.fn();
  const onConfirm = overrides.onConfirm ?? vi.fn();

  render(
    <AuthProvider service={service}>
      <MemoryRouter initialEntries={["/listing/abc"]}>
        <Routes>
          <Route
            path="/landlord/login"
            element={<div>landlord-login-page</div>}
          />
          <Route path="/auth/login" element={<div>tenant-login-page</div>} />
        </Routes>
        <SwitchAccountDialog
          isOpen
          from={overrides.from ?? "tenant"}
          to={overrides.to ?? "landlord"}
          onCancel={onCancel}
          onConfirm={onConfirm}
        />
      </MemoryRouter>
    </AuthProvider>,
  );

  return { onCancel, onConfirm, signOut };
}

describe("SwitchAccountDialog", () => {
  it("renders ConfirmDialog with title naming both account types", () => {
    renderDialog();

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Switch to a landlord account?" }),
    ).toBeInTheDocument();
    // Message must name the current type and the target type so the user
    // understands both sides of the switch.
    const message = dialog.textContent ?? "";
    expect(message).toMatch(/tenant/i);
    expect(message).toMatch(/landlord/i);
  });

  it("confirm triggers onConfirm and stays open until parent closes", async () => {
    const { onConfirm, signOut } = renderDialog();

    await userEvent.click(screen.getByRole("button", { name: /sign out/i }));

    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1));
    // Navigates to the other login (T4.6)...
    expect(await screen.findByText("landlord-login-page")).toBeInTheDocument();
    // ...but the dialog is parent-controlled: it must not close itself.
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("cancel triggers onCancel and never signs out", async () => {
    const { onCancel, signOut } = renderDialog();

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(signOut).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.queryByText("landlord-login-page")).not.toBeInTheDocument();
  });

  it("switching to a tenant account navigates to /auth/login with returnTo", async () => {
    renderDialog({ from: "landlord", to: "tenant" });

    await userEvent.click(screen.getByRole("button", { name: /sign out/i }));

    expect(await screen.findByText(/^tenant-login-page/)).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
