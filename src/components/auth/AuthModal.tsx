// @context: AuthModal — the shared sign-in / registration dialog (plan T5.3)
// @purpose: One accessible surface serves every auth entry point (listing
//           click, header, landlord routes), differing only by `account` and
//           by the `returnTo` the caller wants restored afterwards.
// @behavior: Shell only — tab chrome, pending-confirmation panel, backdrop,
//           focus trap, and portal. Form state/validation/submission lives
//           in useAuthModal; the fields live in SignInForm/RegisterForm.
// @invariant: The account type comes from the `account` prop — it is never a
//             user-editable field, so a client cannot self-declare as landlord.

import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { FocusTrap } from "../ui/FocusTrap";
import { ErrorBanner } from "./AuthFormControls";
import { RegisterForm } from "./RegisterForm";
import { SignInForm } from "./SignInForm";
import {
  useAuthModal,
  type AuthModalProps,
  type AuthTab,
} from "./useAuthModal";

export type { AuthAccount, AuthModalProps, AuthTab } from "./useAuthModal";

function tabClass(active: boolean): string {
  return `flex-1 rounded-lg py-2 text-sm font-bold transition-colors ${
    active
      ? "bg-white text-[#17294F] shadow-sm"
      : "text-neutral-500 hover:text-neutral-700"
  }`;
}

export function AuthModal({ isOpen, ...options }: AuthModalProps) {
  const {
    tab,
    formError,
    submitting,
    pendingConfirmation,
    registerStep,
    signInEmail,
    signInPassword,
    signInRemember,
    signInErrors,
    setSignInRemember,
    registerFullName,
    registerEmail,
    registerPassword,
    registerPhone,
    registerBusinessName,
    registerErrors,
    setSignInField,
    setRegisterField,
    handleClose,
    handleSwitchMode,
    handleSignIn,
    handleRegister,
    advanceRegisterStep,
    goBackToRegisterStep1,
    clearPendingConfirmation,
    heading,
    subtitle,
    forgotPasswordPath,
  } = useAuthModal(options);

  if (!isOpen) return null;

  const handleTab = (next: AuthTab) => handleSwitchMode(next);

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
                onClick={clearPendingConfirmation}
                className="text-sm font-bold text-[#17294F] hover:underline"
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
                  onClick={() => handleTab("sign_in")}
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
                  onClick={() => handleTab("register")}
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
                {tab === "sign_in" ? (
                  <SignInForm
                    email={signInEmail}
                    password={signInPassword}
                    remember={signInRemember}
                    errors={signInErrors}
                    submitting={submitting}
                    forgotPasswordPath={forgotPasswordPath}
                    onEmailChange={(value) => setSignInField("email", value)}
                    onPasswordChange={(value) =>
                      setSignInField("password", value)
                    }
                    onRememberChange={setSignInRemember}
                    onSubmit={handleSignIn}
                  />
                ) : (
                  <RegisterForm
                    account={options.account ?? "tenant"}
                    step={registerStep}
                    fullName={registerFullName}
                    email={registerEmail}
                    password={registerPassword}
                    phone={registerPhone}
                    businessName={registerBusinessName}
                    errors={registerErrors}
                    submitting={submitting}
                    onFieldChange={setRegisterField}
                    onAdvance={advanceRegisterStep}
                    onBack={goBackToRegisterStep1}
                    onSubmit={handleRegister}
                  />
                )}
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
                  onClick={() => handleTab("register")}
                  className="font-semibold text-[#17294F] hover:underline underline-offset-4"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?
                <button
                  type="button"
                  onClick={() => handleTab("sign_in")}
                  className="font-semibold text-[#17294F] hover:underline underline-offset-4"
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
