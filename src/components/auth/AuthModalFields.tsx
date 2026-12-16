// @context: Shared labelled fields for AuthModal's sign-in/register forms
// @purpose: One implementation of the label + icon input + inline field
//           error pattern previously repeated per-field in AuthModal.tsx.
// @behavior: With an `icon`, the input gets left padding and the icon is a
//           pointer-events-none sibling (so it never intercepts clicks);
//           without one, the input renders bare as before. Errors render
//           only when present, preserving the original DOM for clean fields.

import type { InputHTMLAttributes, ReactNode } from "react";

export const fieldClass =
  "w-full px-4 py-3 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#17294F] focus:border-transparent transition-all bg-neutral-100 focus:bg-white text-base font-medium";

export const labelClass = "block text-sm font-medium text-neutral-700 mb-1";

export const fieldErrorClass = "block text-xs text-red-600 mt-1";

export interface FieldErrorProps {
  message?: string;
}

export function FieldError({ message }: FieldErrorProps) {
  if (!message) return null;
  return <span className={fieldErrorClass}>{message}</span>;
}

export interface AuthFieldProps {
  id: string;
  label: string;
  /** Leading icon node (already sized/classed by the caller); omit for bare inputs. */
  icon?: ReactNode;
  type?: InputHTMLAttributes<HTMLInputElement>["type"];
  autoComplete?: string;
  placeholder?: string;
  name: string;
  value: string;
  required?: boolean;
  autoFocus?: boolean;
  error?: string;
  onChange: (value: string) => void;
}

export function AuthField({
  id,
  label,
  icon,
  type = "text",
  autoComplete,
  placeholder,
  name,
  value,
  required = false,
  autoFocus = false,
  error,
  onChange,
}: AuthFieldProps) {
  const input = (
    <input
      id={id}
      type={type}
      autoComplete={autoComplete}
      placeholder={placeholder}
      required={required}
      autoFocus={autoFocus}
      className={icon ? `${fieldClass} pl-10` : fieldClass}
      name={name}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {icon ? (
        <div className="relative">
          {icon}
          {input}
        </div>
      ) : (
        input
      )}
      <FieldError message={error} />
    </div>
  );
}

export const authFieldIconClass =
  "absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none";
