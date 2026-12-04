import { describe, it, expect } from "vitest";
import {
  signInSchema,
  registerSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  passwordRules,
} from "./schemas";

describe("signInSchema", () => {
  it("rejects a password shorter than 8 characters", () => {
    const result = signInSchema.safeParse({
      email: "a@b.com",
      password: "short",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid email", () => {
    const result = signInSchema.safeParse({
      email: "not-an-email",
      password: "Password123",
    });
    expect(result.success).toBe(false);
  });

  it("accepts valid credentials", () => {
    const result = signInSchema.safeParse({
      email: "tenant@citadel.test",
      password: "Password123",
    });
    expect(result.success).toBe(true);
  });

  it("coerces remember to a boolean defaulting to true", () => {
    const parsed = signInSchema.parse({
      email: "a@b.com",
      password: "Password123",
    });
    expect(parsed.remember).toBe(true);
  });
});

describe("registerSchema", () => {
  const base = { email: "new@citadel.test", password: "Password123" };

  it("requires fullName for tenant registration", () => {
    const result = registerSchema.safeParse({
      ...base,
      fullName: "",
      accountType: "tenant",
    });
    expect(result.success).toBe(false);
  });

  it("requires fullName for landlord registration", () => {
    const result = registerSchema.safeParse({
      ...base,
      fullName: "",
      accountType: "landlord",
    });
    expect(result.success).toBe(false);
  });

  it("requires phone for landlord registration", () => {
    const result = registerSchema.safeParse({
      ...base,
      fullName: "Maria Cruz",
      accountType: "landlord",
    });
    expect(result.success).toBe(false);
  });

  it("allows missing phone for tenant registration", () => {
    const result = registerSchema.safeParse({
      ...base,
      fullName: "Juan Dela Cruz",
      accountType: "tenant",
    });
    expect(result.success).toBe(true);
  });

  it("accepts a valid landlord registration with phone and business name", () => {
    const result = registerSchema.safeParse({
      ...base,
      fullName: "Maria Cruz",
      accountType: "landlord",
      phone: "+639171234567",
      businessName: "Cruz Lodging",
    });
    expect(result.success).toBe(true);
  });

  it("rejects an unknown account type", () => {
    const result = registerSchema.safeParse({
      ...base,
      fullName: "X",
      accountType: "admin",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a password without both a letter and a number", () => {
    const result = registerSchema.safeParse({
      ...base,
      password: "alllettersonly",
      fullName: "X",
      accountType: "tenant",
    });
    expect(result.success).toBe(false);
  });
});

describe("forgotPasswordSchema", () => {
  it("rejects an invalid email", () => {
    expect(forgotPasswordSchema.safeParse({ email: "nope" }).success).toBe(
      false,
    );
  });

  it("accepts a valid email", () => {
    expect(forgotPasswordSchema.safeParse({ email: "a@b.com" }).success).toBe(
      true,
    );
  });
});

describe("resetPasswordSchema", () => {
  it("rejects mismatched confirmation", () => {
    const result = resetPasswordSchema.safeParse({
      password: "Password123",
      confirmPassword: "Password456",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a weak new password", () => {
    const result = resetPasswordSchema.safeParse({
      password: "short",
      confirmPassword: "short",
    });
    expect(result.success).toBe(false);
  });

  it("accepts matching strong passwords", () => {
    const result = resetPasswordSchema.safeParse({
      password: "Password123",
      confirmPassword: "Password123",
    });
    expect(result.success).toBe(true);
  });
});

describe("passwordRules", () => {
  it("returns three rules with met flags", () => {
    const rules = passwordRules("Password123");
    expect(rules).toHaveLength(3);
    expect(
      rules.every(
        (r) => typeof r.label === "string" && typeof r.met === "boolean",
      ),
    ).toBe(true);
  });

  it("marks all rules met for a strong password", () => {
    expect(passwordRules("Password123").every((r) => r.met)).toBe(true);
  });

  it("marks rules unmet for a weak password", () => {
    expect(passwordRules("abc").some((r) => !r.met)).toBe(true);
  });
});
