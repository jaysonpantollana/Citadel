// @context: ForgotPasswordPage — requests a Supabase password-reset email
// @purpose: Linked from AuthModal's "Forgot password?" (route /auth/forgot-password,
//           landlord variant /landlord/forgot-password). Sends the reset email via
//           the same supabase.auth.resetPasswordForEmail call the auth service
//           makes, redirecting back to /auth/reset-password.
// @behavior: Validates with forgotPasswordSchema; on success shows a "check your
//           email" state instead of leaking whether the account exists.

import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { forgotPasswordSchema } from "../../lib/auth/schemas";
import { getSupabase } from "../../lib/supabaseClient";
import { reportError } from "../../lib/errorReporting";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldError(null);
    setSubmitError(null);

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? "Enter a valid email.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await getSupabase().auth.resetPasswordForEmail(
        parsed.data.email.trim(),
        {
          redirectTo: `${window.location.origin}/auth/reset-password`,
        },
      );
      if (error) throw error;
      setSent(true);
    } catch (error) {
      reportError(error, { scope: "forgot-password" });
      setSubmitError("Could not send the reset email. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-white px-4">
      <h1 className="mb-6 text-center text-xl font-bold text-[#17294F]">
        Forgot password
      </h1>
      {sent ? (
        <div className="w-full max-w-sm text-center" role="status">
          <p className="text-sm text-neutral-700">
            If an account exists for that email, a password reset link is on its
            way. Check your inbox and follow the link to choose a new password.
          </p>
          <Link
            to="/"
            className="mt-4 inline-block text-sm font-medium text-[#17294F] underline"
          >
            Back to home
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="flex w-full max-w-sm flex-col gap-3"
          noValidate
        >
          <label htmlFor="forgot-email" className="text-sm font-medium">
            Email
          </label>
          <input
            id="forgot-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="rounded border border-neutral-300 px-3 py-2 text-base"
          />
          {fieldError && (
            <p role="alert" className="text-sm text-red-600">
              {fieldError}
            </p>
          )}
          {submitError && (
            <p role="alert" className="text-sm text-red-600">
              {submitError}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="rounded bg-[#17294F] px-4 py-2 font-medium text-white disabled:opacity-60"
          >
            {submitting ? "Sending…" : "Send reset email"}
          </button>
          <Link to="/" className="text-center text-sm text-[#17294F] underline">
            Back to home
          </Link>
        </form>
      )}
    </main>
  );
}

export default ForgotPasswordPage;
