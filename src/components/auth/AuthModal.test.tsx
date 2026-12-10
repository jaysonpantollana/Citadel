// @context: RED tests for AuthModal (plan T5.3)
// @purpose: Pins the modal contract: tab default + switching, per-surface
//           register fields, remember-me passthrough, generic error mapping
//           (no email-existence leak), dialog a11y, focus trap, Esc/backdrop
//           close, and loading buttons.
// @behavior: MemoryRouter + AuthProvider with an injectable fake service.

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { AuthModal, type AuthModalProps } from "./AuthModal";
import { AuthProvider } from "../../lib/auth/AuthContext";
import { AuthOperationError } from "../../lib/auth/types";
import type { AuthService, AuthSession } from "../../lib/auth/types";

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

function renderModal(
  props: Partial<AuthModalProps> = {},
  overrides: Partial<AuthService> = {},
): { service: AuthService; onClose: ReturnType<typeof vi.fn> } {
  const service = makeService(overrides);
  const onClose = vi.fn();
  render(
    <AuthProvider service={service}>
      <MemoryRouter>
        <AuthModal isOpen onClose={onClose} {...props} />
      </MemoryRouter>
    </AuthProvider>,
  );
  return { service, onClose };
}

async function fillSignInForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Email"), "tenant@example.com");
  await user.type(screen.getByLabelText("Password"), "Password123!");
}

async function fillRegisterStep1(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Full name"), "Juan dela Cruz");
  await user.type(screen.getByLabelText("Email"), "tenant@example.com");
  await user.type(screen.getByLabelText("Password"), "Password123!");
}

describe("AuthModal", () => {
  it("renders sign_in tab by default", () => {
    renderModal();
    const signInTab = screen.getByRole("tab", { name: "Sign in" });
    expect(signInTab.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByLabelText("Email")).toBeDefined();
    expect(screen.queryByLabelText("Full name")).toBeNull();
  });

  it("switching to register shows full name field", async () => {
    const user = userEvent.setup();
    renderModal();
    await user.click(screen.getByRole("tab", { name: "Create account" }));
    expect(screen.getByLabelText("Full name")).toBeDefined();
    expect(screen.getByLabelText("Email")).toBeDefined();
  });

  it("register form for landlord shows required phone and optional business name", async () => {
    const user = userEvent.setup();
    renderModal({ account: "landlord" });
    await user.click(screen.getByRole("tab", { name: "Create account" }));
    await fillRegisterStep1(user);
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(
      (screen.getByLabelText("Phone number") as HTMLInputElement).required,
    ).toBe(true);
    const businessName = screen.getByLabelText(
      "Business name (optional)",
    ) as HTMLInputElement;
    expect(businessName.required).toBe(false);
  });

  it("register form for tenant shows optional phone", async () => {
    const user = userEvent.setup();
    renderModal();
    await user.click(screen.getByRole("tab", { name: "Create account" }));
    await fillRegisterStep1(user);
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(
      (screen.getByLabelText("Phone number") as HTMLInputElement).required,
    ).toBe(false);
  });

  it("register is phased: step 1 hides phone/business, Continue is blocked until step 1 is valid, Back preserves values", async () => {
    const user = userEvent.setup();
    renderModal({ account: "landlord" });
    await user.click(screen.getByRole("tab", { name: "Create account" }));

    expect(screen.getByText("Step 1 of 2")).toBeDefined();
    expect(screen.queryByLabelText("Phone number")).toBeNull();
    expect(screen.queryByLabelText("Business name (optional)")).toBeNull();

    // Invalid step 1: Continue stays on step 1 and surfaces field errors.
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(screen.getByText("Step 1 of 2")).toBeDefined());
    expect(screen.queryByLabelText("Phone number")).toBeNull();
    expect(screen.getByText(/Enter your full name/)).toBeDefined();

    await fillRegisterStep1(user);
    await user.click(screen.getByRole("button", { name: "Continue" }));

    await waitFor(() => expect(screen.getByText("Step 2 of 2")).toBeDefined());
    expect(screen.queryByLabelText("Full name")).toBeNull();
    expect(screen.getByLabelText("Phone number")).toBeDefined();

    await user.click(screen.getByRole("button", { name: "Back" }));
    expect((screen.getByLabelText("Full name") as HTMLInputElement).value).toBe(
      "Juan dela Cruz",
    );
    expect((screen.getByLabelText("Email") as HTMLInputElement).value).toBe(
      "tenant@example.com",
    );
  });

  it("submitting from step 2 signs up with step 1 and step 2 values", async () => {
    const user = userEvent.setup();
    const { service } = renderModal(
      { account: "landlord" },
      {
        signUp: vi
          .fn()
          .mockResolvedValue({ user: null, needsConfirmation: true }),
      },
    );
    await user.click(screen.getByRole("tab", { name: "Create account" }));
    await fillRegisterStep1(user);
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.type(screen.getByLabelText("Phone number"), "+63 912 345 6789");
    await user.type(
      screen.getByLabelText("Business name (optional)"),
      "Santos Boarding House",
    );
    await user.click(screen.getByRole("button", { name: "Create account" }));
    await waitFor(() =>
      expect(service.signUp).toHaveBeenCalledWith(
        expect.objectContaining({
          fullName: "Juan dela Cruz",
          email: "tenant@example.com",
          password: "Password123!",
          phone: "+63 912 345 6789",
          businessName: "Santos Boarding House",
        }),
      ),
    );
  });

  it("submitting valid sign-in calls useAuth().signIn with remember=true by default", async () => {
    const user = userEvent.setup();
    const { service, onClose } = renderModal(
      {},
      { signIn: vi.fn().mockResolvedValue(sessionFor("tenant")) },
    );
    await fillSignInForm(user);
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() =>
      expect(service.signIn).toHaveBeenCalledWith({
        email: "tenant@example.com",
        password: "Password123!",
        remember: true,
      }),
    );
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("unchecking remember me passes remember=false", async () => {
    const user = userEvent.setup();
    const { service } = renderModal(
      {},
      { signIn: vi.fn().mockResolvedValue(sessionFor("tenant")) },
    );
    await fillSignInForm(user);
    const remember = screen.getByRole("checkbox", {
      name: "Remember me",
    }) as HTMLInputElement;
    expect(remember.checked).toBe(true);
    await user.click(remember);
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() =>
      expect(service.signIn).toHaveBeenCalledWith({
        email: "tenant@example.com",
        password: "Password123!",
        remember: false,
      }),
    );
  });

  it("invalid credentials renders generic error, no email-existence text", async () => {
    const user = userEvent.setup();
    renderModal(
      {},
      {
        signIn: vi
          .fn()
          .mockRejectedValue(
            new AuthOperationError(
              "invalid_credentials",
              "An account with this email already exists.",
            ),
          ),
      },
    );
    await fillSignInForm(user);
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toMatch(
        /Invalid email or password/,
      ),
    );
    expect(screen.queryByText(/already exists/i)).toBeNull();
    expect(screen.queryByText(/no account/i)).toBeNull();
  });

  it('modal has role="dialog" aria-modal="true" and labelled heading', () => {
    renderModal();
    const dialog = screen.getByRole("dialog");
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    const heading = screen.getByRole("heading");
    expect(dialog.getAttribute("aria-label")).toBe(heading.textContent);
  });

  it("Escape closes the modal", async () => {
    const user = userEvent.setup();
    const { onClose } = renderModal();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
  });

  it("focus moves into the dialog on open and is trapped", async () => {
    const user = userEvent.setup();
    renderModal();
    const dialog = screen.getByRole("dialog");
    expect(dialog.contains(document.activeElement)).toBe(true);
    for (let i = 0; i < 15; i += 1) {
      await user.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
  });

  it("clicking backdrop closes", () => {
    const { onClose } = renderModal();
    fireEvent.click(screen.getByTestId("auth-backdrop"));
    expect(onClose).toHaveBeenCalled();
  });

  it("buttons show loading state while promise pending", async () => {
    const user = userEvent.setup();
    let resolveSignIn!: (session: AuthSession) => void;
    const pending = new Promise<AuthSession>((resolve) => {
      resolveSignIn = resolve;
    });
    const { onClose } = renderModal({}, { signIn: vi.fn(() => pending) });
    await fillSignInForm(user);
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() => {
      const button = screen.getByRole("button", {
        name: "Sign in",
      }) as HTMLButtonElement;
      expect(button.getAttribute("aria-busy")).toBe("true");
      expect(button.disabled).toBe(true);
    });
    resolveSignIn(sessionFor("tenant"));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("renders no social/OAuth buttons or divider", () => {
    renderModal();
    expect(screen.queryByText(/or use your credentials/i)).toBeNull();
    expect(
      screen.queryByRole("button", { name: /github|google|microsoft|slack/i }),
    ).toBeNull();
    expect(screen.queryByText(/or sign up with email/i)).toBeNull();
  });

  it("bottom prompt switches to the register tab", async () => {
    const user = userEvent.setup();
    renderModal();
    await user.click(screen.getByRole("button", { name: "Create an account" }));
    expect(screen.getByLabelText("Full name")).toBeDefined();
  });

  it("bottom prompt switches back to the sign-in tab", async () => {
    const user = userEvent.setup();
    renderModal();
    await user.click(screen.getByRole("tab", { name: "Create account" }));
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByLabelText("Email")).toBeDefined();
    expect(screen.queryByLabelText("Full name")).toBeNull();
  });

  it("hides the bottom prompt in the pending-confirmation state", async () => {
    const user = userEvent.setup();
    renderModal();
    await user.click(screen.getByRole("tab", { name: "Create account" }));
    await fillRegisterStep1(user);
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.click(screen.getByRole("button", { name: "Create account" }));
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "Check your email" }),
      ).toBeDefined(),
    );
    expect(
      screen.queryByRole("button", { name: "Create an account" }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Sign in" })).toBeNull();
  });

  it("email fields show a leading mail icon", () => {
    renderModal();
    expect(document.querySelector(".lucide-mail")).not.toBeNull();
  });

  it("register tab shows user icon on full name and arrow on submit", async () => {
    const user = userEvent.setup();
    renderModal();
    await user.click(screen.getByRole("tab", { name: "Create account" }));
    expect(document.querySelector(".lucide-user")).not.toBeNull();
    expect(document.querySelector(".lucide-mail")).not.toBeNull();
    expect(document.querySelector(".lucide-arrow-right")).not.toBeNull();
  });

  it("leading icons do not intercept clicks", async () => {
    const user = userEvent.setup();
    renderModal();
    expect(
      document
        .querySelector(".lucide-mail")
        ?.classList.contains("pointer-events-none"),
    ).toBe(true);
    await user.click(screen.getByRole("tab", { name: "Create account" }));
    expect(
      document
        .querySelector(".lucide-user")
        ?.classList.contains("pointer-events-none"),
    ).toBe(true);
    expect(
      document
        .querySelector(".lucide-mail")
        ?.classList.contains("pointer-events-none"),
    ).toBe(true);
  });

  it("inner card does not scroll (phased register fits the sign-in card)", () => {
    renderModal();
    expect(document.querySelector(".overflow-y-auto")).toBeNull();
  });

  it("register tab keeps the sign-in dialog width and left-aligns the heading", async () => {
    const user = userEvent.setup();
    renderModal();
    expect(screen.getByRole("dialog").className).toContain("max-w-sm");
    expect(screen.getByRole("heading").className).toContain("text-center");
    await user.click(screen.getByRole("tab", { name: "Create account" }));
    expect(screen.getByRole("dialog").className).toContain("max-w-sm");
    expect(screen.getByRole("dialog").className).not.toContain("max-w-md");
    expect(screen.getByRole("heading").className).toContain("text-left");
  });
});
