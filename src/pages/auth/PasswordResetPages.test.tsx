// @context: Tests for ForgotPasswordPage / ResetPasswordPage — the routes
//           AuthModal's "Forgot password?" and the Supabase reset email land on.
// @purpose: Pins the reset flow contract: forgot validates + sends via
//           resetPasswordForEmail redirecting to /auth/reset-password; reset
//           requires a recovery session, validates with resetPasswordSchema,
//           and completes via auth.updateUser.

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { ForgotPasswordPage } from "./ForgotPasswordPage";
import { ResetPasswordPage } from "./ResetPasswordPage";

const mocks = vi.hoisted(() => ({
  resetPasswordForEmail: vi.fn(),
  getSession: vi.fn(),
  updateUser: vi.fn(),
  onAuthStateChange: vi.fn(),
}));

vi.mock("../../lib/supabaseClient", () => ({
  getSupabase: () => ({ auth: mocks }),
}));

vi.mock("../../lib/errorReporting", () => ({
  reportError: vi.fn(),
  reportWarning: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null });
  mocks.updateUser.mockResolvedValue({
    data: { user: { id: "u1" } },
    error: null,
  });
  mocks.onAuthStateChange.mockReturnValue({
    data: { subscription: { unsubscribe: vi.fn() } },
  });
});

describe("ForgotPasswordPage", () => {
  it("sends a reset email redirecting to /auth/reset-password", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ForgotPasswordPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText("Email"), "tenant@example.com");
    await user.click(screen.getByRole("button", { name: "Send reset email" }));

    await waitFor(() =>
      expect(mocks.resetPasswordForEmail).toHaveBeenCalledWith(
        "tenant@example.com",
        {
          redirectTo: `${window.location.origin}/auth/reset-password`,
        },
      ),
    );
    expect(
      await screen.findByText(/password reset link is on its way/i),
    ).toBeDefined();
  });

  it("shows a field error for an invalid email without sending", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ForgotPasswordPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText("Email"), "not-an-email");
    await user.click(screen.getByRole("button", { name: "Send reset email" }));

    expect(await screen.findByRole("alert")).toBeDefined();
    expect(mocks.resetPasswordForEmail).not.toHaveBeenCalled();
  });
});

describe("ResetPasswordPage", () => {
  it("updates the password for a valid recovery session", async () => {
    mocks.getSession.mockResolvedValue({
      data: { session: { user: { id: "u1" } } },
      error: null,
    });
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ResetPasswordPage />
      </MemoryRouter>,
    );

    await user.type(
      await screen.findByLabelText("New password"),
      "Password123!",
    );
    await user.type(
      screen.getByLabelText("Confirm new password"),
      "Password123!",
    );
    await user.click(screen.getByRole("button", { name: "Update password" }));

    await waitFor(() =>
      expect(mocks.updateUser).toHaveBeenCalledWith({
        password: "Password123!",
      }),
    );
    expect(await screen.findByText(/password has been updated/i)).toBeDefined();
  });

  it("shows mismatched-password error from the schema", async () => {
    mocks.getSession.mockResolvedValue({
      data: { session: { user: { id: "u1" } } },
      error: null,
    });
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ResetPasswordPage />
      </MemoryRouter>,
    );

    await user.type(
      await screen.findByLabelText("New password"),
      "Password123!",
    );
    await user.type(
      screen.getByLabelText("Confirm new password"),
      "Different123!",
    );
    await user.click(screen.getByRole("button", { name: "Update password" }));

    expect(await screen.findByText("Passwords do not match")).toBeDefined();
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });

  it("reports an invalid link when there is no recovery session", async () => {
    mocks.getSession.mockResolvedValue({
      data: { session: null },
      error: null,
    });
    render(
      <MemoryRouter>
        <ResetPasswordPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText(/invalid or has expired/i)).toBeDefined();
    expect(
      screen.getByRole("link", { name: "Request a new reset link" }),
    ).toBeDefined();
  });
});
