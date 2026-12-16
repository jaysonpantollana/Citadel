// @context: AuthModal sign-in tab (extracted from AuthModal.tsx)
// @purpose: Presentational sign-in form; all state/validation/submission
//           lives in useAuthModal. Field names, labels, autocomplete, and
//           the remember-me/forgot-password row are unchanged.

import { useId, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
import { PasswordField, StrengthMeter, SubmitButton } from "./AuthFormControls";
import { AuthField, FieldError, authFieldIconClass } from "./AuthModalFields";
import type { FieldErrors } from "./useAuthModal";

export interface SignInFormProps {
  email: string;
  password: string;
  remember: boolean;
  errors: FieldErrors;
  submitting: boolean;
  forgotPasswordPath: string;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onRememberChange: (checked: boolean) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function SignInForm({
  email,
  password,
  remember,
  errors,
  submitting,
  forgotPasswordPath,
  onEmailChange,
  onPasswordChange,
  onRememberChange,
  onSubmit,
}: SignInFormProps) {
  const emailId = useId();

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <AuthField
        id={emailId}
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        name="email"
        value={email}
        error={errors.email}
        icon={
          <Mail size={16} aria-hidden="true" className={authFieldIconClass} />
        }
        onChange={onEmailChange}
      />

      <div>
        <PasswordField
          autoComplete="current-password"
          name="password"
          value={password}
          onChange={(e) => onPasswordChange(e.target.value)}
        />
        <FieldError message={errors.password} />
        <StrengthMeter password={password} />
      </div>

      <div className="flex items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm text-neutral-600">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-neutral-300 focus:ring-[#17294F]"
            name="remember"
            checked={remember}
            onChange={(e) => onRememberChange(e.target.checked)}
          />
          Remember me
        </label>
        <Link
          to={forgotPasswordPath}
          className="text-sm font-medium text-[#17294F] hover:underline"
        >
          Forgot password?
        </Link>
      </div>

      <SubmitButton loading={submitting}>Sign in</SubmitButton>
    </form>
  );
}
