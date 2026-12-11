// @context: RequireAuth — route guard (plan T4.2)
// @purpose: Keeps protected surfaces unreachable while signed out and keeps
//           tenant/landlord areas strictly separate, without ever flashing a
//           modal or redirecting during session restore.
// @behavior: loading -> skeleton (aria-busy, no redirect, no modal);
//           signed_out -> /auth/login?returnTo=<current path>;
//           tenant at a landlord route -> /auth/login (tenants can't enter);
//           landlord at a tenant route -> read-only notice with a switch
//           action (never a silent sign-out).

import { useState, type ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../lib/auth/AuthContext";
import { SwitchAccountDialog } from "./SwitchAccountDialog";

export interface RequireAuthProps {
  /** When set, only this account type may see the children. */
  role?: "tenant" | "landlord";
  children?: ReactNode;
}

function loginRedirect(returnTo: string): ReactNode {
  return (
    <Navigate
      to={`/auth/login?returnTo=${encodeURIComponent(returnTo)}`}
      replace
    />
  );
}

function Skeleton() {
  return (
    <div
      data-auth-required="true"
      aria-busy="true"
      role="status"
      aria-label="Checking session"
      className="w-full animate-pulse space-y-4"
    >
      <div className="h-8 w-1/3 rounded-xl bg-neutral-200" />
      <div className="h-40 w-full rounded-3xl bg-neutral-200" />
      <div className="h-4 w-2/3 rounded-lg bg-neutral-200" />
    </div>
  );
}

function ReadOnlyNotice({ onSwitch }: { onSwitch: () => void }) {
  return (
    <div
      data-auth-required="true"
      className="flex flex-col items-start gap-4 rounded-3xl bg-neutral-100 p-6 md:p-8"
    >
      <div>
        <h2 className="text-lg md:text-xl font-bold text-neutral-900">
          You&apos;re signed in as a landlord
        </h2>
        <p className="mt-1 text-sm md:text-base text-neutral-500">
          This area is for tenant accounts. Landlord accounts are separate —
          sign out and continue with a tenant account to use it.
        </p>
      </div>
      <button
        type="button"
        onClick={onSwitch}
        className="rounded-xl bg-[#17294F] hover:bg-[#1e3466] px-5 py-3 text-sm md:text-base font-bold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17294F]"
      >
        Switch to a tenant account
      </button>
    </div>
  );
}

export function RequireAuth({ role, children }: RequireAuthProps) {
  const { status } = useAuth();
  const location = useLocation();
  const [switchOpen, setSwitchOpen] = useState(false);
  const returnTo = location.pathname + location.search;

  // Session restore in progress: show a skeleton, never redirect and never
  // open a modal (design §5.2 — no flash during the loading window).
  if (status === "loading") {
    return <Skeleton />;
  }

  if (status === "signed_out") {
    return loginRedirect(returnTo);
  }

  // Tenants cannot enter landlord areas.
  if (role === "landlord" && status === "tenant") {
    return loginRedirect(returnTo);
  }

  // Landlord session on a tenant surface: read-only notice + explicit switch.
  if (role === "tenant" && status === "landlord") {
    return (
      <>
        <ReadOnlyNotice onSwitch={() => setSwitchOpen(true)} />
        <SwitchAccountDialog
          isOpen={switchOpen}
          from="landlord"
          to="tenant"
          onCancel={() => setSwitchOpen(false)}
          onConfirm={() => setSwitchOpen(false)}
        />
      </>
    );
  }

  return <div data-auth-required="true">{children ?? <Outlet />}</div>;
}

export default RequireAuth;
