// @context: Auth form controls (plan T5.1/T5.2) — PasswordField, StrengthMeter,
//           ErrorBanner, SubmitButton.
// @purpose: One shared, presentational set of field widgets so every auth form
//           (modal, login/register pages, reset password) shows the same
//           password rules, error surface, and loading affordances.
// @behavior: Pure presentational — no data fetching, no auth knowledge.
//           PasswordField forwards its ref so react-hook-form can register it.
// @invariant: StrengthMeter reads passwordRules() from the same schemas module
//           the zod resolver uses, so the hint can never drift from validation.

import {
  forwardRef,
  useId,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
} from "react";
import { Check, Eye, EyeOff, X } from "lucide-react";
import { passwordRules } from "../../lib/auth/schemas";

export interface PasswordFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type"
> {
  /** Visible label; also the input's accessible name. */
  label?: string;
}

/** Masked password input with a show/hide toggle (accessible name swaps too). */
export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  function PasswordField(
    { label = "Password", id, className, ...inputProps },
    ref,
  ) {
    const autoId = useId();
    const inputId = id ?? autoId;
    const [visible, setVisible] = useState(false);

    return (
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-neutral-700"
        >
          {label}
        </label>
        <div className="relative">
          <input
            {...inputProps}
            id={inputId}
            ref={ref}
            type={visible ? "text" : "password"}
            className={`w-full rounded-xl border border-neutral-200 bg-neutral-100 py-3 pl-4 pr-12 text-base font-medium text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#17294F] focus:border-transparent focus:bg-white transition-all ${className ?? ""}`}
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-neutral-600 focus:outline-none"
          >
            {visible ? (
              <EyeOff size={16} aria-hidden />
            ) : (
              <Eye size={16} aria-hidden />
            )}
          </button>
        </div>
      </div>
    );
  },
);

export interface StrengthMeterProps {
  /** Current password field value; rules light up as they are satisfied. */
  password: string;
}

/**
 * The three shared password rules as a list. Each item carries `data-met`
 * (true/false) plus an sr-only status prefix, so the state is available to
 * tests and screen readers without relying on colour alone.
 */
export function StrengthMeter({ password }: StrengthMeterProps) {
  const rules = passwordRules(password);

  return (
    <ul className="flex flex-col gap-1" aria-label="Password requirements">
      {rules.map((rule) => (
        <li
          key={rule.label}
          data-met={rule.met ? "true" : "false"}
          className="flex items-center gap-2 text-xs"
        >
          <span className="sr-only">
            {rule.met ? "Requirement met: " : "Requirement not met: "}
          </span>
          <span
            aria-hidden
            className={rule.met ? "text-green-600" : "text-neutral-400"}
          >
            {rule.met ? <Check size={14} /> : <X size={14} />}
          </span>
          <span className={rule.met ? "text-neutral-700" : "text-neutral-500"}>
            {rule.label}
          </span>
        </li>
      ))}
    </ul>
  );
}

export interface ErrorBannerProps {
  /** Generic, already-mapped copy — never a raw service message. */
  message?: string | null;
}

/** Renders the message as a polite live alert, or nothing at all. */
export function ErrorBanner({ message }: ErrorBannerProps) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600"
    >
      {message}
    </div>
  );
}

export interface SubmitButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Shows a spinner, sets aria-busy and forces disabled while true. */
  loading?: boolean;
}

/** Primary submit button with a deterministic loading affordance. */
export function SubmitButton({
  loading = false,
  disabled,
  children,
  className,
  ...rest
}: SubmitButtonProps) {
  return (
    <button
      type="submit"
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading}
      className={`w-full flex items-center justify-center gap-2 bg-[#2252D6] text-white py-3 rounded-xl font-bold text-sm tracking-wide hover:bg-[#1a41aa] disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm ${className ?? ""}`}
    >
      {loading && (
        <span
          data-testid="submit-spinner"
          aria-hidden
          className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
        />
      )}
      {children}
    </button>
  );
}
