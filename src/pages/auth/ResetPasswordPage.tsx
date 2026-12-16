// @context: ResetPasswordPage — lands the Supabase reset-email link
//          (/auth/reset-password). The Supabase client is created with
//          detectSessionInUrl, so the recovery session (hash tokens or PKCE
//          ?code=) is established by supabase-js before this page checks it.
// @purpose: Lets the user set a new password via auth.updateUser, validated
//           with resetPasswordSchema. Without a recovery session the link is
//           expired/invalid and the user is sent back to the forgot form.

import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { resetPasswordSchema } from "../../lib/auth/schemas";
import { getSupabase } from "../../lib/supabaseClient";
import { reportError } from "../../lib/errorReporting";

type Phase = "checking" | "no-session" | "ready" | "done";

export function ResetPasswordPage() {
  const [phase, setPhase] = useState<Phase>("checking");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<"password" | "confirmPassword", string>>
  >({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const supabase = getSupabase();

    void supabase.auth.getSession().then(({ data, error }) => {
      if (cancelled) return;
      if (error) reportError(error, { scope: "reset-password-session" });
      setPhase(data.session ? "ready" : "no-session");
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (cancelled) return;
      setPhase((current) =>
        current === "done" ? current : session ? "ready" : current,
      );
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setSubmitError(null);

    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      const errors: Partial<Record<"password" | "confirmPassword", string>> =
        {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === "password" || field === "confirmPassword") {
          errors[field] = issue.message;
        }
      }
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await getSupabase().auth.updateUser({
        password: parsed.data.password,
      });
      if (error) throw error;
      setPhase("done");
    } catch (error) {
      reportError(error, { scope: "reset-password" });
      setSubmitError("Could not update your password. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-white px-4">
      <h1 className="mb-6 text-center text-xl font-bold text-[#17294F]">
        Set a new password
      </h1>

      {phase === "checking" && (
        <p role="status" className="text-sm text-neutral-700">
          Checking your reset link…
        </p>
      )}

      {phase === "no-session" && (
        <div className="w-full max-w-sm text-center" role="status">
          <p className="text-sm text-neutral-700">
            This reset link is invalid or has expired. Request a new one to
            continue.
          </p>
          <Link
            to="/auth/forgot-password"
            className="mt-4 inline-block text-sm font-medium text-[#17294F] underline"
          >
            Request a new reset link
          </Link>
        </div>
      )}

      {phase === "done" && (
        <div className="w-full max-w-sm text-center" role="status">
          <p className="text-sm text-neutral-700">
            Your password has been updated. You are signed in with your new
            password.
          </p>
          <Link
            to="/profile"
            className="mt-4 inline-block text-sm font-medium text-[#17294F] underline"
          >
            Go to your profile
          </Link>
        </div>
      )}

      {phase === "ready" && (
        <form
          onSubmit={handleSubmit}
          className="flex w-full max-w-sm flex-col gap-3"
          noValidate
        >
          <label htmlFor="reset-password" className="text-sm font-medium">
            New password
          </label>
          <input
            id="reset-password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="rounded border border-neutral-300 px-3 py-2 text-base"
          />
          {fieldErrors.password && (
            <p role="alert" className="text-sm text-red-600">
              {fieldErrors.password}
            </p>
          )}

          <label
            htmlFor="reset-confirm-password"
            className="text-sm font-medium"
          >
            Confirm new password
          </label>
          <input
            id="reset-confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className="rounded border border-neutral-300 px-3 py-2 text-base"
          />
          {fieldErrors.confirmPassword && (
            <p role="alert" className="text-sm text-red-600">
              {fieldErrors.confirmPassword}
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
            {submitting ? "Updating…" : "Update password"}
          </button>
        </form>
      )}
    </main>
  );
}

export default ResetPasswordPage;
