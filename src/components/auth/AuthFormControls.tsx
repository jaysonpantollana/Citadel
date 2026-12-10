// @context: Shared auth form controls (plan T5.2)
// @purpose: One implementation of the password field, strength hint, error
//           banner, and submit button so every auth form looks and behaves
//           the same across modal and page surfaces.
// @behavior: PasswordField forwards refs so react-hook-form register works;
//            SubmitButton keeps its visible label while loading (a11y: the
//            accessible name never changes mid-submit) and reports aria-busy.

import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ButtonHTMLAttributes,
} from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { useState } from "react";
import { passwordRules } from "../../lib/auth/schemas";

export interface PasswordFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type"
> {
  /** Visible field label; also the accessible name of the input. */
  label?: string;
}

/**
 * Masked password input with a show/hide toggle.
 * Spreads remaining props so callers can pass `{...register("password")}`.
 */
export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  function PasswordField({ label = "Password", id, ...props }, ref) {
    const autoId = useId();
    const inputId = id ?? autoId;
    const [visible, setVisible] = useState(false);

    return (
      <div>
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-neutral-700 mb-1"
        >
          {label}
        </label>
        <div className="relative">
          <Lock
            size={16}
            aria-hidden="true"
            className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none"
          />
          <input
            {...props}
            ref={ref}
            id={inputId}
            type={visible ? "text" : "password"}
            className="w-full pl-10 pr-12 py-3 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#17294F] bg-neutral-100 focus:bg-white text-base font-medium"
          />
          <button
            type="button"
            aria-label={visible ? "Hide password" : "Show password"}
            onClick={() => setVisible((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-700"
          >
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      </div>
    );
  },
);

export interface StrengthMeterProps {
  password: string;
}

/** Live password-rule hint; each rule carries `data-met` for tests and styling. */
export function StrengthMeter({ password }: StrengthMeterProps) {
  const rules = passwordRules(password);
  return (
    <ul className="mt-2 space-y-1" data-testid="password-strength">
      {rules.map((rule) => (
        <li
          key={rule.label}
          data-met={rule.met ? "true" : "false"}
          className={`text-xs flex items-center gap-1.5 ${
            rule.met ? "text-emerald-600" : "text-neutral-400"
          }`}
        >
          <span aria-hidden="true">{rule.met ? "✓" : "·"}</span>
          {rule.label}
        </li>
      ))}
    </ul>
  );
}

export interface ErrorBannerProps {
  message?: string;
}

/** Single `role="alert"` surface for auth errors — no field errors use roles. */
export function ErrorBanner({ message }: ErrorBannerProps) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl"
    >
      {message}
    </div>
  );
}

export interface SubmitButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
}

/**
 * Submit button that keeps its visible label while loading; the spinner is an
 * aria-hidden sibling so the accessible name stays stable for screen readers.
 */
export function SubmitButton({
  loading = false,
  disabled = false,
  children,
  className = "",
  type = "submit",
  ...props
}: SubmitButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading}
      className={`w-full bg-gradient-to-b from-[#2252D6] to-[#1a41aa] text-white py-3 rounded-xl font-bold text-sm hover:brightness-110 transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${className}`}
    >
      {loading && (
        <span
          data-testid="submit-spinner"
          aria-hidden="true"
          className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
        />
      )}
      {children}
    </button>
  );
}
