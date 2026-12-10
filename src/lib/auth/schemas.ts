// @context: Authentication validation schemas — shared zod contracts for every auth form
// @purpose: One place defines password rules, phone requirements per account type, and
//           the shapes used by AuthModal, LoginPage, RegisterPage, Forgot/Reset pages.
// @behavior: registerSchema is discriminated on accountType — landlord requires phone,
//           tenant treats phone as optional. Passwords require 8+ chars with a letter
//           and a number. Nothing here reveals whether an email exists.
// @dependencies: zod v4 (project standard), consumed via zodResolver from @hookform/resolvers/zod

import { z } from "zod";

/** Minimum length shared by every password field (sign-in, register, reset). */
export const MIN_PASSWORD_LENGTH = 8;

const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required")
  .email("Enter a valid email address");

const passwordSchema = z
  .string()
  .min(
    MIN_PASSWORD_LENGTH,
    `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
  )
  .regex(/[A-Za-z]/, "Password must contain a letter")
  .regex(/[0-9]/, "Password must contain a number");

/** Phone: E.164-ish or local PH format — permissive but not free text. */
const phoneSchema = z
  .string()
  .trim()
  .min(7, "Enter a valid phone number")
  .max(20, "Enter a valid phone number")
  .regex(/^\+?[0-9\s-]+$/, "Enter a valid phone number");

export const signInSchema = z.object({
  email: emailSchema,
  // Same rule as registration: the DB is fresh, so every account was created
  // with an 8+ char password and a shorter one is simply invalid input.
  password: passwordSchema,
  // Product default is "remember me" checked.
  remember: z.boolean().default(true),
});
export type SignInFormValues = z.infer<typeof signInSchema>;
/**
 * Input side of the schema — what react-hook-form holds before resolution.
 * Differs from SignInFormValues only in `remember` (default makes it optional
 * on input, required on output); forms should use this type so zodResolver's
 * input/output generics line up without a cast.
 */
export type SignInFormInput = z.input<typeof signInSchema>;

export const registerSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    fullName: z.string().trim().min(2, "Enter your full name").max(120),
    accountType: z.enum(["tenant", "landlord"]),
    phone: z.string().optional(),
    businessName: z.string().optional(),
  })
  .superRefine((values, ctx) => {
    // Phone is required for landlords (contactable host), optional for tenants.
    if (values.accountType === "landlord") {
      const parsed = phoneSchema.safeParse(values.phone ?? "");
      if (!parsed.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["phone"],
          message: "A phone number is required for landlord accounts",
        });
      }
    } else if (values.phone !== undefined && values.phone.trim() !== "") {
      const parsed = phoneSchema.safeParse(values.phone);
      if (!parsed.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["phone"],
          message: "Enter a valid phone number",
        });
      }
    }
  });
export type RegisterFormValues = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .superRefine((values, ctx) => {
    if (values.password !== values.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["confirmPassword"],
        message: "Passwords do not match",
      });
    }
  });
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export interface PasswordRule {
  label: string;
  met: boolean;
}

/**
 * Strength rules for the live hint under password fields.
 * Pure so the meter and the schema cannot drift apart in what they enforce.
 *
 * @param password - Current field value (may be empty).
 * @returns Three rules with their met state.
 */
export function passwordRules(password: string): PasswordRule[] {
  return [
    {
      label: `At least ${MIN_PASSWORD_LENGTH} characters`,
      met: password.length >= MIN_PASSWORD_LENGTH,
    },
    { label: "Contains a letter", met: /[A-Za-z]/.test(password) },
    { label: "Contains a number", met: /[0-9]/.test(password) },
  ];
}
