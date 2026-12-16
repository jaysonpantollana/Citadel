// @context: AuthModal state/logic (extracted from AuthModal.tsx, plan T5.3)
// @purpose: Owns tab/step/form state, zod validation, and sign-in/sign-up
//           submission so AuthModal.tsx stays a thin shell and the forms are
//           presentational. Behavior is unchanged from the pre-split modal.
// @behavior: Every rejection is funnelled through mapAuthError so no service
//           message can reveal whether an email exists. On success the hook
//           navigates to the sanitized returnTo with replace:true and closes.

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/auth/AuthContext";
import { mapAuthError } from "../../lib/auth/errors";
import { sanitizeReturnTo } from "../../lib/auth/returnTo";
import { registerSchema, signInSchema } from "../../lib/auth/schemas";
import type { ZodIssue } from "zod";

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

export type FieldErrors = Record<string, string | undefined>;
export type SignInField = "email" | "password";
export type RegisterField =
  "fullName" | "email" | "password" | "phone" | "businessName";

/** First zod message per field path, as a render-friendly error map. */
function firstFieldErrors(issues: ReadonlyArray<ZodIssue>): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of issues) {
    const field = issue.path[0];
    if (typeof field === "string" && errors[field] === undefined) {
      errors[field] = issue.message;
    }
  }
  return errors;
}

export function useAuthModal({
  mode = "sign_in",
  account = "tenant",
  returnTo,
  onClose,
  onSwitchMode,
}: Omit<AuthModalProps, "isOpen">) {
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

  const setSignInField = useCallback((field: SignInField, value: string) => {
    if (field === "email") setSignInEmail(value);
    else setSignInPassword(value);
    setSignInErrors((prev) =>
      prev[field] ? { ...prev, [field]: undefined } : prev,
    );
  }, []);

  const setRegisterField = useCallback(
    (field: RegisterField, value: string) => {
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

  const handleSignIn = async (event: FormEvent<HTMLFormElement>) => {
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

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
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
    const step1Fields: RegisterField[] = ["fullName", "email", "password"];
    const step1Errors: FieldErrors = result.success
      ? {}
      : Object.fromEntries(
          Object.entries(firstFieldErrors(result.error.issues)).filter(
            ([field]) => step1Fields.includes(field as RegisterField),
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

  const goBackToRegisterStep1 = useCallback(() => {
    setRegisterStep(1);
  }, []);

  const clearPendingConfirmation = useCallback(() => {
    setPendingConfirmation(null);
    setFormError(null);
  }, []);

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

  return {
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
  };
}
