import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  PasswordField,
  StrengthMeter,
  ErrorBanner,
  SubmitButton,
} from "./AuthFormControls";

describe("PasswordField", () => {
  it("renders a masked password input with a show-password toggle", () => {
    render(<PasswordField />);
    const input = screen.getByLabelText("Password") as HTMLInputElement;
    expect(input.type).toBe("password");
    expect(screen.getByRole("button", { name: "Show password" })).toBeDefined();
  });

  it("renders a decorative lock icon", () => {
    const { container } = render(<PasswordField />);
    expect(container.querySelector(".lucide-lock")).not.toBeNull();
    expect(
      container
        .querySelector(".lucide-lock")
        ?.classList.contains("pointer-events-none"),
    ).toBe(true);
  });

  it("reveals the password when the toggle is pressed", async () => {
    const user = userEvent.setup();
    render(<PasswordField />);
    await user.click(screen.getByRole("button", { name: "Show password" }));
    const input = screen.getByLabelText("Password") as HTMLInputElement;
    expect(input.type).toBe("text");
    expect(screen.getByRole("button", { name: "Hide password" })).toBeDefined();
  });
});

describe("StrengthMeter", () => {
  it("shows the three shared password rules", () => {
    render(<StrengthMeter password="" />);
    expect(screen.getByText("At least 8 characters")).toBeDefined();
    expect(screen.getByText("Contains a letter")).toBeDefined();
    expect(screen.getByText("Contains a number")).toBeDefined();
  });

  it("marks rules met as the password satisfies them", () => {
    render(<StrengthMeter password="abc1" />);
    expect(
      screen.getByText("At least 8 characters").closest("li")?.dataset.met,
    ).toBe("false");
    expect(
      screen.getByText("Contains a letter").closest("li")?.dataset.met,
    ).toBe("true");
    expect(
      screen.getByText("Contains a number").closest("li")?.dataset.met,
    ).toBe("true");
  });

  it("marks all rules met for a compliant password", () => {
    render(<StrengthMeter password="Password123!" />);
    for (const rule of screen.getAllByRole("listitem")) {
      expect(rule.dataset.met).toBe("true");
    }
  });
});

describe("ErrorBanner", () => {
  it("renders the message as a live alert", () => {
    render(<ErrorBanner message="Invalid email or password" />);
    expect(screen.getByRole("alert").textContent).toContain(
      "Invalid email or password",
    );
  });

  it("renders nothing without a message", () => {
    const { container } = render(<ErrorBanner message={undefined} />);
    expect(container.querySelector('[role="alert"]')).toBeNull();
  });
});

describe("SubmitButton", () => {
  it("is disabled when the disabled prop is set", () => {
    render(<SubmitButton disabled>Sign in</SubmitButton>);
    expect((screen.getByRole("button") as HTMLButtonElement).disabled).toBe(
      true,
    );
  });

  it("shows a spinner, aria-busy and disabled state while loading", () => {
    render(<SubmitButton loading>Sign in</SubmitButton>);
    const button = screen.getByRole("button") as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(
      button.querySelector('[data-testid="submit-spinner"]'),
    ).not.toBeNull();
  });

  it("stays enabled and idle when not loading", () => {
    render(<SubmitButton>Sign in</SubmitButton>);
    const button = screen.getByRole("button") as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    expect(button.getAttribute("aria-busy")).toBe("false");
    expect(button.querySelector('[data-testid="submit-spinner"]')).toBeNull();
  });
});
