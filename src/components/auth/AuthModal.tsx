// @context: AuthModal — the shared sign-in / registration dialog (plan T5.3)
// @purpose: One accessible surface serves every auth entry point (listing
//           click, header, landlord routes), differing only by `account` and
//           by the `returnTo` the caller wants restored afterwards.
// @behavior: Tabs are local state seeded from `mode`; both forms are
//           controlled useState instances, only the active one renders.
//           Every rejection is funnelled through
//           mapAuthError so no service message can reveal whether an email
//           exists. On success the modal navigates to the sanitized returnTo
//           with replace:true and always closes.
// @invariant: The account type comes from the `account` prop — it is never a
//             user-editable field, so a client cannot self-declare as landlord.

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Mail, User, X } from "lucide-react";
import { FocusTrap } from "../ui/FocusTrap";
import {
  ErrorBanner,
  PasswordField,
  StrengthMeter,
  SubmitButton,
} from "./AuthFormControls";
import { useAuth } from "../../lib/auth/AuthContext";
import { mapAuthError } from "../../lib/auth/errors";
import { sanitizeReturnTo } from "../../lib/auth/returnTo";
import { registerSchema, signInSchema } from "../../lib/auth/schemas";

export type AuthTab = "sign_in" | "register";
export type AuthAccount = "tenant" | "landlord";

export interface AuthModalProps {
  isOpen: boolean;
  /** Initial tab; the modal owns tab state from then on. */
  mode?: AuthTab;
  /** Account type being registered — never a form field. */
  account?: AuthAccount;
  /** Same-origin path to restore after a successful sign-in. */
  returnTo?: string;
  onClose: () => void;
  /** Notified when the user picks the other tab (pages may sync their URL). */
  onSwitchMode?: (tab: AuthTab) => void;
}

const fieldClass =
  "w-full px-4 py-3 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#17294F] focus:border-transparent transition-all bg-neutral-100 focus:bg-white text-base font-medium";

const labelClass = "block text-sm font-medium text-neutral-700 mb-1";

const fieldErrorClass = "block text-xs text-red-600 mt-1";

function tabClass(active: boolean): string {
  return `flex-1 rounded-lg py-2 text-sm font-bold transition-colors ${
    active
      ? "bg-white text-[#17294F] shadow-sm"
      : "text-neutral-500 hover:text-neutral-700"
  }`;
}

type FieldErrors = Record<string, string | undefined>;

/** First zod message per field path, as a render-friendly error map. */
function firstFieldErrors(
  issues: ReadonlyArray<{
    path: Array<string | number | symbol>;
    message: string;
  }>,
): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of issues) {
    const field = issue.path[0];
    if (typeof field === "string" && errors[field] === undefined) {
      errors[field] = issue.message;
    }
  }
  return errors;
}

export function AuthModal({
  isOpen,
  mode = "sign_in",
  account = "tenant",
  returnTo,
  onClose,
  onSwitchMode,
}: AuthModalProps) {
  const navigate = useNavigate();
  const { signIn, signUp } = useAuth();

  const [tab, setTab] = useState<AuthTab>(mode);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Set when registration succeeded but the address still needs confirming.
  const [pendingConfirmation, setPendingConfirmation] = useState<string | null>(
    null,
  );
  // Register is phased (1: identity+password, 2: phone/business) so it fits
  // the sign-in card at the same size instead of scrolling.
  const [registerStep, setRegisterStep] = useState<1 | 2>(1);

  const signInEmailId = useId();
  const registerEmailId = useId();
  const registerNameId = useId();
  const registerPhoneId = useId();
  const registerBusinessId = useId();

  const [signInEmail, setSignInEmail] = useState("");
  const [signInPassword, setSignInPassword] = useState("");
  const [signInRemember, setSignInRemember] = useState(true);
  const [signInErrors, setSignInErrors] = useState<FieldErrors>({});

  const [registerFullName, setRegisterFullName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerPhone, setRegisterPhone] = useState("");
  const [registerBusinessName, setRegisterBusinessName] = useState("");
  const [registerErrors, setRegisterErrors] = useState<FieldErrors>({});

  const setSignInField = useCallback(
    (field: "email" | "password", value: string) => {
      if (field === "email") setSignInEmail(value);
      else setSignInPassword(value);
      setSignInErrors((prev) =>
        prev[field] ? { ...prev, [field]: undefined } : prev,
      );
    },
    [],
  );

  const setRegisterField = useCallback(
    (
      field: "fullName" | "email" | "password" | "phone" | "businessName",
      value: string,
    ) => {
      switch (field) {
        case "fullName":
          setRegisterFullName(value);
          break;
        case "email":
          setRegisterEmail(value);
          break;
        case "password":
          setRegisterPassword(value);
          break;
        case "phone":
          setRegisterPhone(value);
          break;
        case "businessName":
          setRegisterBusinessName(value);
          break;
      }
      setRegisterErrors((prev) =>
        prev[field] ? { ...prev, [field]: undefined } : prev,
      );
    },
    [],
  );

  // The focus trap re-arms whenever its escape handler changes identity, which
  // would steal focus on every keystroke if we handed it an inline closure.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  const handleClose = useCallback(() => {
    onCloseRef.current();
  }, []);

  const handleSwitchMode = useCallback(
    (next: AuthTab) => {
      setTab(next);
      setRegisterStep(1);
      setFormError(null);
      onSwitchMode?.(next);
    },
    [onSwitchMode],
  );

  const finish = useCallback(() => {
    const target = sanitizeReturnTo(returnTo);
    if (target) navigate(target, { replace: true });
    handleClose();
  }, [returnTo, navigate, handleClose]);

  const handleSignIn = async (event: React.FormEvent) => {
    event.preventDefault();
    const result = signInSchema.safeParse({
      email: signInEmail,
      password: signInPassword,
      remember: signInRemember,
    });
    if (!result.success) {
      setSignInErrors(firstFieldErrors(result.error.issues));
      return;
    }
    setSignInErrors({});
    setFormError(null);
    setSubmitting(true);
    try {
      await signIn({
        email: result.data.email,
        password: result.data.password,
        remember: result.data.remember,
      });
      finish();
    } catch (err) {
      setFormError(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (event: React.FormEvent) => {
    event.preventDefault();
    const result = registerSchema.safeParse({
      email: registerEmail,
      password: registerPassword,
      fullName: registerFullName,
      accountType: account,
      phone: registerPhone,
      businessName: registerBusinessName,
    });
    if (!result.success) {
      setRegisterErrors(firstFieldErrors(result.error.issues));
      return;
    }
    const values = result.data;
    setRegisterErrors({});
    setFormError(null);
    setSubmitting(true);
    try {
      const phone = values.phone?.trim();
      const businessName = values.businessName?.trim();
      const signUpResult = await signUp({
        email: values.email,
        password: values.password,
        fullName: values.fullName,
        accountType: values.accountType,
        phone: phone ? phone : undefined,
        businessName: businessName ? businessName : undefined,
      });
      if (signUpResult.needsConfirmation) {
        setPendingConfirmation(values.email);
        return;
      }
      finish();
    } catch (err) {
      setFormError(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  /** Phase 1 -> 2 gate: only advance when the step-1 fields validate. */
  const advanceRegisterStep = useCallback(() => {
    const result = registerSchema.safeParse({
      email: registerEmail,
      password: registerPassword,
      fullName: registerFullName,
      accountType: account,
      phone: registerPhone,
      businessName: registerBusinessName,
    });
    const step1Fields = ["fullName", "email", "password"];
    const step1Errors: FieldErrors = result.success
      ? {}
      : Object.fromEntries(
          Object.entries(firstFieldErrors(result.error.issues)).filter(
            ([field]) => step1Fields.includes(field),
          ),
        );
    if (Object.keys(step1Errors).length > 0) {
      setRegisterErrors((prev) => ({ ...prev, ...step1Errors }));
      return;
    }
    setRegisterErrors((prev) => ({
      ...prev,
      fullName: undefined,
      email: undefined,
      password: undefined,
    }));
    setRegisterStep(2);
  }, [
    account,
    registerEmail,
    registerPassword,
    registerFullName,
    registerPhone,
    registerBusinessName,
  ]);

  if (!isOpen) return null;

  const heading = pendingConfirmation
    ? "Check your email"
    : tab === "sign_in"
      ? "Welcome back"
      : "Create your account";

  const subtitle = pendingConfirmation
    ? null
    : tab === "sign_in"
      ? account === "landlord"
        ? "Sign in to manage your listings."
        : "Sign in to continue to Citadel."
      : account === "landlord"
        ? "Create a landlord account to list your property."
        : "Create an account to start booking.";

  const forgotPasswordPath =
    account === "landlord"
      ? "/landlord/forgot-password"
      : "/auth/forgot-password";

  const signInFormElement = (
    <form noValidate onSubmit={handleSignIn} className="flex flex-col gap-4">
      <div>
        <label htmlFor={signInEmailId} className={labelClass}>
          Email
        </label>
        <div className="relative">
          <Mail
            size={16}
            aria-hidden="true"
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none"
          />
          <input
            id={signInEmailId}
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className={`${fieldClass} pl-10`}
            name="email"
            value={signInEmail}
            onChange={(e) => setSignInField("email", e.target.value)}
          />
        </div>
        {signInErrors.email && (
          <span className={fieldErrorClass}>{signInErrors.email}</span>
        )}
      </div>

      <div>
        <PasswordField
          autoComplete="current-password"
          name="password"
          value={signInPassword}
          onChange={(e) => setSignInField("password", e.target.value)}
        />
        {signInErrors.password && (
          <span className={fieldErrorClass}>{signInErrors.password}</span>
        )}
        <StrengthMeter password={signInPassword} />
      </div>

      <div className="flex items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm text-neutral-600">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-neutral-300 focus:ring-[#17294F]"
            name="remember"
            checked={signInRemember}
            onChange={(e) => setSignInRemember(e.target.checked)}
          />
          Remember me
        </label>
        <Link
          to={forgotPasswordPath}
          className="text-sm font-medium text-[#2252D6] hover:underline"
        >
          Forgot password?
        </Link>
      </div>

      <SubmitButton loading={submitting}>Sign in</SubmitButton>
    </form>
  );

  const stepIndicator = (
    <div>
      <p className="text-xs font-medium text-neutral-500">
        Step {registerStep} of 2
      </p>
      <div className="mt-1.5 flex gap-1.5" aria-hidden="true">
        <span
          className={`h-1 flex-1 rounded-full ${
            registerStep >= 1 ? "bg-[#2252D6]" : "bg-neutral-200"
          }`}
        />
        <span
          className={`h-1 flex-1 rounded-full ${
            registerStep >= 2 ? "bg-[#2252D6]" : "bg-neutral-200"
          }`}
        />
      </div>
    </div>
  );

  const registerFormElement = (
    <form
      noValidate
      onSubmit={(event) => {
        // Enter on step 1 advances the phase instead of submitting early.
        if (registerStep === 1) {
          event.preventDefault();
          advanceRegisterStep();
        } else {
          void handleRegister(event);
        }
      }}
      className="flex min-h-96 flex-col gap-4"
    >
      {stepIndicator}

      {registerStep === 1 ? (
        <>
          <div>
            <label htmlFor={registerNameId} className={labelClass}>
              Full name
            </label>
            <div className="relative">
              <User
                size={16}
                aria-hidden="true"
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none"
              />
              <input
                id={registerNameId}
                type="text"
                autoComplete="name"
                placeholder="Juan dela Cruz"
                required
                className={`${fieldClass} pl-10`}
                name="fullName"
                value={registerFullName}
                onChange={(e) => setRegisterField("fullName", e.target.value)}
              />
            </div>
            {registerErrors.fullName && (
              <span className={fieldErrorClass}>{registerErrors.fullName}</span>
            )}
          </div>

          <div>
            <label htmlFor={registerEmailId} className={labelClass}>
              Email
            </label>
            <div className="relative">
              <Mail
                size={16}
                aria-hidden="true"
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none"
              />
              <input
                id={registerEmailId}
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                className={`${fieldClass} pl-10`}
                name="email"
                value={registerEmail}
                onChange={(e) => setRegisterField("email", e.target.value)}
              />
            </div>
            {registerErrors.email && (
              <span className={fieldErrorClass}>{registerErrors.email}</span>
            )}
          </div>

          <div>
            <PasswordField
              autoComplete="new-password"
              name="password"
              value={registerPassword}
              onChange={(e) => setRegisterField("password", e.target.value)}
            />
            {registerErrors.password && (
              <span className={fieldErrorClass}>{registerErrors.password}</span>
            )}
            <StrengthMeter password={registerPassword} />
          </div>

          <SubmitButton
            type="button"
            loading={false}
            onClick={() => advanceRegisterStep()}
          >
            Continue
            <ArrowRight size={16} aria-hidden="true" />
          </SubmitButton>
        </>
      ) : (
        <>
          <p className="rounded-xl bg-neutral-50 px-3 py-2 text-xs text-neutral-500">
            Creating account for{" "}
            <span className="font-bold text-[#17294F]">{registerFullName}</span>{" "}
            · <span className="break-all">{registerEmail}</span>
          </p>

          <div>
            <label htmlFor={registerPhoneId} className={labelClass}>
              Phone number
            </label>
            <input
              id={registerPhoneId}
              type="tel"
              autoFocus
              autoComplete="tel"
              placeholder="+63 9XX XXX XXXX"
              required={account === "landlord"}
              className={fieldClass}
              name="phone"
              value={registerPhone}
              onChange={(e) => setRegisterField("phone", e.target.value)}
            />
            {registerErrors.phone && (
              <span className={fieldErrorClass}>{registerErrors.phone}</span>
            )}
          </div>

          {account === "landlord" && (
            <div>
              <label htmlFor={registerBusinessId} className={labelClass}>
                Business name (optional)
              </label>
              <input
                id={registerBusinessId}
                type="text"
                autoComplete="organization"
                placeholder="Santos Boarding House"
                className={fieldClass}
                name="businessName"
                value={registerBusinessName}
                onChange={(e) =>
                  setRegisterField("businessName", e.target.value)
                }
              />
              {registerErrors.businessName && (
                <span className={fieldErrorClass}>
                  {registerErrors.businessName}
                </span>
              )}
            </div>
          )}

          <div className="mt-auto flex gap-3">
            <button
              type="button"
              onClick={() => setRegisterStep(1)}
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

  return createPortal(
    <div className="fixed inset-0 z-1000 z-modal-backdrop flex items-center justify-center p-4">
      <div
        data-testid="auth-backdrop"
        aria-hidden="true"
        onClick={handleClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      />
      <FocusTrap
        onClose={handleClose}
        ariaLabel={heading}
        className="relative w-full max-w-sm bg-neutral-100 rounded-4xl p-2 shadow-2xl z-10 z-modal"
      >
        {/* Same card size for sign-in and register; the phased register
            form fits without scrolling, so no overflow cap is needed. */}
        <div className="bg-white rounded-3xl px-6 py-6 shadow-[0_0_2px_rgba(0,0,0,0.12),0_0_12px_rgba(0,0,0,0.08)]">
          <h2
            className={`mb-2 ${pendingConfirmation !== null || tab === "sign_in" ? "text-center" : "text-left"} text-2xl font-bold font-display text-[#17294F]`}
          >
            {heading}
          </h2>

          {pendingConfirmation !== null ? (
            <div className="flex flex-col gap-4 text-center">
              <p className="text-sm font-medium text-neutral-500">
                We sent a confirmation link to{" "}
                <span className="font-bold text-[#17294F] break-all">
                  {pendingConfirmation}
                </span>
                . Confirm your address to finish creating your account.
              </p>
              <button
                type="button"
                onClick={() => {
                  setPendingConfirmation(null);
                  setFormError(null);
                }}
                className="text-sm font-bold text-[#2252D6] hover:underline"
              >
                Back to sign in
              </button>
            </div>
          ) : (
            <>
              <p
                className={`mb-6 ${tab === "sign_in" ? "text-center" : "text-left"} text-sm font-medium text-neutral-500`}
              >
                {subtitle}
              </p>

              <div
                role="tablist"
                aria-label="Authentication"
                className="mb-4 flex rounded-xl bg-neutral-100 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  id="auth-tab-sign-in"
                  aria-selected={tab === "sign_in"}
                  aria-controls="auth-panel"
                  onClick={() => handleSwitchMode("sign_in")}
                  className={tabClass(tab === "sign_in")}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  role="tab"
                  id="auth-tab-register"
                  aria-selected={tab === "register"}
                  aria-controls="auth-panel"
                  onClick={() => handleSwitchMode("register")}
                  className={tabClass(tab === "register")}
                >
                  Create account
                </button>
              </div>

              <ErrorBanner message={formError ?? undefined} />

              <div
                role="tabpanel"
                id="auth-panel"
                aria-labelledby={
                  tab === "sign_in" ? "auth-tab-sign-in" : "auth-tab-register"
                }
                className="mt-4"
              >
                {tab === "sign_in" ? signInFormElement : registerFormElement}
              </div>
            </>
          )}
        </div>

        {pendingConfirmation === null && (
          <div className="flex items-center justify-center gap-1.5 pt-4 pb-2 text-sm text-neutral-500">
            {tab === "sign_in" ? (
              <>
                New to Citadel?
                <button
                  type="button"
                  onClick={() => handleSwitchMode("register")}
                  className="font-semibold text-[#2252D6] hover:underline underline-offset-4"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?
                <button
                  type="button"
                  onClick={() => handleSwitchMode("sign_in")}
                  className="font-semibold text-[#2252D6] hover:underline underline-offset-4"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        )}

        <button
          type="button"
          aria-label="Close"
          onClick={handleClose}
          className="absolute right-4 top-4 z-20 rounded-full bg-neutral-100 p-2 transition-colors hover:bg-neutral-200"
        >
          <X size={20} className="text-neutral-500" aria-hidden="true" />
        </button>
      </FocusTrap>
    </div>,
    document.body,
  );
}

export default AuthModal;
