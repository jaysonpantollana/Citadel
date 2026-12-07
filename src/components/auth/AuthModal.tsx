// @context: AuthModal — accessible sign-in / create-account dialog (plan T5.4)
// @purpose: The single auth surface the app opens. Sign-in and register share
//           one dialog, one focus trap, and the same generic error copy
//           (mapAuthError) so a rejection can never reveal whether an email
//           is registered (invalid_credentials is the same string for an
//           unknown email and a wrong password — types.ts invariant).
// @behavior: Tabs are local state (`mode` preselects; the user may still
//           switch). The two useForms hooks live on this component while the
//           <form> elements are keyed per tab, so field values survive a tab
//           switch but each form mounts with a clean DOM. The focus trap is
//           keyed by tab too: its first/last focusable elements are captured
//           once on mount, so it must remount when the DOM changes — the
//           selected tab is re-focused afterwards (ARIA tab pattern).
// @behavior: On success: sanitized returnTo -> navigate(replace), else close.
//           Register needing email confirmation -> /auth/check-email with
//           state.email (T6.2 CheckEmailPage contract).
// @invariant: dialog aria-label always equals the visible heading text, and
//           exactly one heading exists inside the dialog.

import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { FocusTrap } from "../ui/FocusTrap";
import { useAuth } from "../../lib/auth/AuthContext";
import { mapAuthError } from "../../lib/auth/errors";
import { sanitizeReturnTo } from "../../lib/auth/returnTo";
import {
  registerSchema,
  signInSchema,
  type RegisterFormValues,
  type SignInFormInput,
} from "../../lib/auth/schemas";
import {
  ErrorBanner,
  PasswordField,
  StrengthMeter,
  SubmitButton,
} from "./AuthFormControls";

export type AuthMode = "sign_in" | "register";

export interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Selects register rules (landlord phone required) and the account claim. */
  account?: "tenant" | "landlord";
  /** Preselects the tab; the user can still switch inside the modal. */
  mode?: AuthMode;
  /** Post-auth redirect target; sanitized before navigating. */
  returnTo?: string;
  /** Fires when the user picks the other tab (pages may sync their URL). */
  onSwitchMode?: (mode: AuthMode) => void;
}

const inputClass =
  "w-full rounded-xl border border-neutral-200 bg-neutral-100 px-4 py-3 text-base font-medium text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#17294F] focus:border-transparent focus:bg-white transition-all";

const labelClass = "text-sm font-medium text-neutral-700";
const fieldErrorClass = "text-xs font-medium text-red-600";

function tabClass(active: boolean): string {
  return `rounded-lg py-2 text-sm transition-colors ${
    active
      ? "bg-white text-[#2252D6] font-bold shadow-sm"
      : "text-neutral-500 font-medium"
  }`;
}

export function AuthModal({
  isOpen,
  onClose,
  account = "tenant",
  mode,
  returnTo,
  onSwitchMode,
}: AuthModalProps) {
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<AuthMode>(mode ?? "sign_in");
  const [formError, setFormError] = useState<string | null>(null);

  const signInForm = useForm<SignInFormInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "", remember: true },
  });
  const registerForm = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: "",
      password: "",
      fullName: "",
      accountType: account,
      phone: "",
      businessName: "",
    },
  });

  const signInTabRef = useRef<HTMLButtonElement>(null);
  const registerTabRef = useRef<HTMLButtonElement>(null);

  // Reactive password value for the strength meter — useWatch is the
  // memoizable RHF API (render-time watch() trips the React Compiler).
  const registerPassword = useWatch({
    control: registerForm.control,
    name: "password",
  });

  // Keep the preselected tab in sync when the page-level `mode` prop changes.
  useEffect(() => {
    if (mode) setTab(mode);
  }, [mode]);

  // The focus trap remounts with the tab (key below), which briefly drops
  // focus to the close button; return it to the selected tab per the ARIA
  // tab pattern. On a closed modal the refs are null, so this is a no-op.
  useEffect(() => {
    (tab === "sign_in" ? signInTabRef : registerTabRef).current?.focus();
  }, [tab]);

  const finishSuccess = () => {
    const target = returnTo ? sanitizeReturnTo(returnTo) : null;
    if (target) navigate(target, { replace: true });
    onClose();
  };

  const onSignInSubmit = signInForm.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await signIn({
        email: values.email,
        password: values.password,
        // default(true) in the schema; ?? true keeps the input type honest.
        remember: values.remember ?? true,
      });
      finishSuccess();
    } catch (error) {
      setFormError(mapAuthError(error, "sign_in"));
    }
  });

  const onRegisterSubmit = registerForm.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const result = await signUp({
        email: values.email,
        password: values.password,
        fullName: values.fullName,
        accountType: account,
        phone: values.phone?.trim() || undefined,
        businessName: values.businessName?.trim() || undefined,
      });
      if (result.needsConfirmation) {
        navigate("/auth/check-email", { state: { email: values.email } });
        onClose();
        return;
      }
      finishSuccess();
    } catch (error) {
      setFormError(mapAuthError(error, "sign_up"));
    }
  });

  const selectTab = (next: AuthMode) => {
    if (next === tab) return;
    setTab(next);
    setFormError(null);
    signInForm.clearErrors();
    registerForm.clearErrors();
    onSwitchMode?.(next);
  };

  if (!isOpen) return null;

  const isSignIn = tab === "sign_in";
  const heading = isSignIn ? "Sign in" : "Create account";
  const signInErrors = signInForm.formState.errors;
  const registerErrors = registerForm.formState.errors;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
      <div
        data-testid="auth-backdrop"
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      />
      {/* key={tab} remounts the trap so its focusable list matches the DOM. */}
      <FocusTrap
        key={tab}
        onClose={onClose}
        ariaLabel={heading}
        className="relative w-full max-w-sm bg-white rounded-3xl overflow-hidden shadow-2xl z-10"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 p-2 bg-neutral-100 rounded-full transition-colors z-20"
        >
          <X size={20} className="text-neutral-500" aria-hidden="true" />
        </button>

        <div className="p-8">
          <h2 className="text-2xl font-bold font-display text-[#17294F] mb-1 text-center">
            {heading}
          </h2>
          <p className="text-sm text-neutral-500 font-medium text-center mb-6">
            {isSignIn
              ? "Welcome back — sign in to continue."
              : "Create an account to start with Citadel."}
          </p>

          <div
            role="tablist"
            aria-label="Authentication"
            className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-neutral-100 p-1"
          >
            <button
              type="button"
              role="tab"
              id="auth-tab-sign-in"
              ref={signInTabRef}
              aria-selected={isSignIn}
              aria-controls="auth-panel"
              tabIndex={isSignIn ? 0 : -1}
              onClick={() => selectTab("sign_in")}
              className={tabClass(isSignIn)}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              id="auth-tab-register"
              ref={registerTabRef}
              aria-selected={!isSignIn}
              aria-controls="auth-panel"
              tabIndex={isSignIn ? -1 : 0}
              onClick={() => selectTab("register")}
              className={tabClass(!isSignIn)}
            >
              Create account
            </button>
          </div>

          <div
            id="auth-panel"
            role="tabpanel"
            aria-labelledby={
              isSignIn ? "auth-tab-sign-in" : "auth-tab-register"
            }
          >
            {formError !== null && (
              <div className="mb-4">
                <ErrorBanner message={formError} />
              </div>
            )}

            {isSignIn ? (
              <form
                key="sign-in"
                noValidate
                onSubmit={onSignInSubmit}
                className="flex flex-col gap-4"
              >
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="auth-sign-in-email" className={labelClass}>
                    Email
                  </label>
                  <input
                    id="auth-sign-in-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    aria-invalid={signInErrors.email ? true : undefined}
                    {...signInForm.register("email")}
                    className={inputClass}
                  />
                  {signInErrors.email && (
                    <p className={fieldErrorClass}>
                      {signInErrors.email.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <PasswordField
                    {...signInForm.register("password")}
                    id="auth-sign-in-password"
                    label="Password"
                    autoComplete="current-password"
                    placeholder="Your password"
                  />
                  {signInErrors.password && (
                    <p className={fieldErrorClass}>
                      {signInErrors.password.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between text-sm">
                  <label
                    htmlFor="auth-remember"
                    className="flex items-center gap-2 font-medium text-neutral-600"
                  >
                    <input
                      id="auth-remember"
                      type="checkbox"
                      {...signInForm.register("remember")}
                      className="h-4 w-4 rounded border-neutral-300 accent-[#2252D6]"
                    />
                    Remember me
                  </label>
                  <Link
                    to="/auth/forgot-password"
                    className="font-bold text-[#2252D6]"
                  >
                    Forgot password?
                  </Link>
                </div>

                <SubmitButton loading={signInForm.formState.isSubmitting}>
                  Sign in
                </SubmitButton>
              </form>
            ) : (
              <form
                key="register"
                noValidate
                onSubmit={onRegisterSubmit}
                className="flex flex-col gap-4"
              >
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="auth-register-full-name"
                    className={labelClass}
                  >
                    Full name
                  </label>
                  <input
                    id="auth-register-full-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Juan Dela Cruz"
                    aria-invalid={registerErrors.fullName ? true : undefined}
                    {...registerForm.register("fullName")}
                    className={inputClass}
                  />
                  {registerErrors.fullName && (
                    <p className={fieldErrorClass}>
                      {registerErrors.fullName.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="auth-register-email" className={labelClass}>
                    Email
                  </label>
                  <input
                    id="auth-register-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    aria-invalid={registerErrors.email ? true : undefined}
                    {...registerForm.register("email")}
                    className={inputClass}
                  />
                  {registerErrors.email && (
                    <p className={fieldErrorClass}>
                      {registerErrors.email.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="auth-register-phone" className={labelClass}>
                    Phone number
                  </label>
                  <input
                    id="auth-register-phone"
                    type="tel"
                    autoComplete="tel"
                    required={account === "landlord"}
                    placeholder="0917 123 4567"
                    aria-invalid={registerErrors.phone ? true : undefined}
                    {...registerForm.register("phone")}
                    className={inputClass}
                  />
                  {registerErrors.phone && (
                    <p className={fieldErrorClass}>
                      {registerErrors.phone.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="auth-register-business"
                    className={labelClass}
                  >
                    Business name (optional)
                  </label>
                  <input
                    id="auth-register-business"
                    type="text"
                    autoComplete="organization"
                    placeholder="ABC Rentals"
                    {...registerForm.register("businessName")}
                    className={inputClass}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <PasswordField
                    {...registerForm.register("password")}
                    id="auth-register-password"
                    label="Password"
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                  />
                  <StrengthMeter password={registerPassword ?? ""} />
                  {registerErrors.password && (
                    <p className={fieldErrorClass}>
                      {registerErrors.password.message}
                    </p>
                  )}
                </div>

                <SubmitButton loading={registerForm.formState.isSubmitting}>
                  Create account
                </SubmitButton>
              </form>
            )}
          </div>
        </div>
      </FocusTrap>
    </div>
  );
}

export default AuthModal;
