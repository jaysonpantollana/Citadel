// @context: AuthModal register tab (extracted from AuthModal.tsx)
// @purpose: Presentational, phased register form (step 1: identity+password,
//           step 2: phone/business). State/validation/submission live in
//           useAuthModal; Enter on step 1 advances instead of submitting.

import { useId, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Mail, User } from "lucide-react";
import { PasswordField, StrengthMeter, SubmitButton } from "./AuthFormControls";
import { AuthField, FieldError, authFieldIconClass } from "./AuthModalFields";
import type { AuthAccount, FieldErrors, RegisterField } from "./useAuthModal";

export interface RegisterFormProps {
  account: AuthAccount;
  step: 1 | 2;
  fullName: string;
  email: string;
  password: string;
  phone: string;
  businessName: string;
  errors: FieldErrors;
  submitting: boolean;
  onFieldChange: (field: RegisterField, value: string) => void;
  onAdvance: () => void;
  onBack: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

function StepIndicator({ step }: { step: 1 | 2 }) {
  return (
    <div>
      <p className="text-xs font-medium text-neutral-500">Step {step} of 2</p>
      <div className="mt-1.5 flex gap-1.5" aria-hidden="true">
        <span
          className={`h-1 flex-1 rounded-full ${
            step >= 1 ? "bg-[#17294F]" : "bg-neutral-200"
          }`}
        />
        <span
          className={`h-1 flex-1 rounded-full ${
            step >= 2 ? "bg-[#17294F]" : "bg-neutral-200"
          }`}
        />
      </div>
    </div>
  );
}

export function RegisterForm({
  account,
  step,
  fullName,
  email,
  password,
  phone,
  businessName,
  errors,
  submitting,
  onFieldChange,
  onAdvance,
  onBack,
  onSubmit,
}: RegisterFormProps) {
  const nameId = useId();
  const emailId = useId();
  const phoneId = useId();
  const businessId = useId();

  return (
    <form
      noValidate
      onSubmit={(event) => {
        // Enter on step 1 advances the phase instead of submitting early.
        if (step === 1) {
          event.preventDefault();
          onAdvance();
        } else {
          onSubmit(event);
        }
      }}
      className="flex min-h-96 flex-col gap-4"
    >
      <StepIndicator step={step} />

      {step === 1 ? (
        <>
          <AuthField
            id={nameId}
            label="Full name"
            type="text"
            autoComplete="name"
            placeholder="Juan dela Cruz"
            required
            name="fullName"
            value={fullName}
            error={errors.fullName}
            icon={
              <User
                size={16}
                aria-hidden="true"
                className={authFieldIconClass}
              />
            }
            onChange={(value) => onFieldChange("fullName", value)}
          />

          <AuthField
            id={emailId}
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            name="email"
            value={email}
            error={errors.email}
            icon={
              <Mail
                size={16}
                aria-hidden="true"
                className={authFieldIconClass}
              />
            }
            onChange={(value) => onFieldChange("email", value)}
          />

          <div>
            <PasswordField
              autoComplete="new-password"
              name="password"
              value={password}
              onChange={(e) => onFieldChange("password", e.target.value)}
            />
            <FieldError message={errors.password} />
            <StrengthMeter password={password} />
          </div>

          <SubmitButton
            type="button"
            loading={false}
            onClick={() => onAdvance()}
          >
            Continue
            <ArrowRight size={16} aria-hidden="true" />
          </SubmitButton>
        </>
      ) : (
        <>
          <p className="rounded-xl bg-neutral-50 px-3 py-2 text-xs text-neutral-500">
            Creating account for{" "}
            <span className="font-bold text-[#17294F]">{fullName}</span> ·{" "}
            <span className="break-all">{email}</span>
          </p>

          <AuthField
            id={phoneId}
            label="Phone number"
            type="tel"
            autoFocus
            autoComplete="tel"
            placeholder="+63 9XX XXX XXXX"
            required={account === "landlord"}
            name="phone"
            value={phone}
            error={errors.phone}
            onChange={(value) => onFieldChange("phone", value)}
          />

          {account === "landlord" && (
            <AuthField
              id={businessId}
              label="Business name (optional)"
              type="text"
              autoComplete="organization"
              placeholder="Santos Boarding House"
              name="businessName"
              value={businessName}
              error={errors.businessName}
              onChange={(value) => onFieldChange("businessName", value)}
            />
          )}

          <div className="mt-auto flex gap-3">
            <button
              type="button"
              onClick={onBack}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-neutral-100 py-3 text-sm font-bold text-neutral-600 transition-colors hover:bg-neutral-200"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Back
            </button>
            <div className="flex-1">
              <SubmitButton loading={submitting}>
                Create account
                {!submitting && <ArrowRight size={16} aria-hidden="true" />}
              </SubmitButton>
            </div>
          </div>
        </>
      )}
    </form>
  );
}
