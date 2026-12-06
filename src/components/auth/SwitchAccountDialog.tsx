// @context: SwitchAccountDialog — cross-account switch confirmation (plan T4.6)
// @purpose: Tenant and landlord accounts are strictly separate; switching
//           must never silently sign the user out. The dialog explains both
//           sides, then on confirm: signOut() → navigate to the other login.
// @behavior: Parent controls `isOpen` — the dialog never closes itself.
//           to=landlord → /landlord/login (fresh start in the landlord area);
//           to=tenant   → /auth/login?returnTo=<current path> so a tenant
//           returning from a listing lands back where they were.

import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import ConfirmDialog from "../ConfirmDialog";
import { useAuth } from "../../lib/auth/AuthContext";
import type { AccountType } from "../../lib/auth/types";

export interface SwitchAccountDialogProps {
  isOpen: boolean;
  from: AccountType;
  to: AccountType;
  onCancel: () => void;
  /** Called after sign-out succeeds and the other login route is opened. */
  onConfirm?: () => void;
}

function loginPathFor(to: AccountType): string {
  return to === "landlord" ? "/landlord/login" : "/auth/login";
}

function titleFor(to: AccountType): string {
  return `Switch to a ${to} account?`;
}

function messageFor(from: AccountType, to: AccountType): string {
  return `You're signed in as a ${from}. ${to === "landlord" ? "Landlord" : "Tenant"} accounts are separate. Sign out to continue with a ${to} account?`;
}

export function SwitchAccountDialog({
  isOpen,
  from,
  to,
  onCancel,
  onConfirm,
}: SwitchAccountDialogProps) {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);

  const handleConfirm = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await signOut();
      const loginPath = loginPathFor(to);
      if (to === "tenant") {
        const returnTo = location.pathname + location.search;
        navigate(`${loginPath}?returnTo=${encodeURIComponent(returnTo)}`, {
          replace: true,
        });
      } else {
        navigate(loginPath, { replace: true });
      }
      onConfirm?.();
    } catch {
      // signOut failure is already recorded in context.error by the provider;
      // stay on the dialog so the user can retry or cancel.
    } finally {
      setBusy(false);
    }
  };

  return (
    <ConfirmDialog
      isOpen={isOpen}
      onClose={onCancel}
      onConfirm={() => void handleConfirm()}
      title={titleFor(to)}
      message={messageFor(from, to)}
      confirmLabel="Sign out"
      danger
    />
  );
}

export default SwitchAccountDialog;
