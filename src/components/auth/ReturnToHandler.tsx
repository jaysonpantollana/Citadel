// @context: ReturnToHandler — post-login redirect + switch-account bridge (plan T5.6)
// @purpose: Completes the ?returnTo= round trip once a session exists, and
//           relays the listing-page "switch account" event into the shared
//           confirmation dialog without coupling ListingDetail to auth state.
// @behavior: Navigates at most once per mount (a ref guard), only to a
//           sanitized same-origin path, and only after status resolves to a
//           signed-in account. The dialog is controlled by the event payload.
// @invariant: Never renders visibly on its own — the consumer decides placement.

import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../lib/auth/AuthContext";
import { sanitizeReturnTo } from "../../lib/auth/returnTo";
import { SwitchAccountDialog } from "./SwitchAccountDialog";
import type { AccountType } from "../../lib/auth/types";

export interface SwitchAccountEventDetail {
  from: AccountType;
  to: AccountType;
}

export function ReturnToHandler() {
  const { status } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [dialog, setDialog] = useState<SwitchAccountEventDetail | null>(null);
  const navigatedRef = useRef(false);

  const returnTo = sanitizeReturnTo(searchParams.get("returnTo"));

  useEffect(() => {
    if (navigatedRef.current) return;
    if (status !== "tenant" && status !== "landlord") return;
    if (!returnTo) return;
    navigatedRef.current = true;
    navigate(returnTo, { replace: true });
  }, [status, returnTo, navigate]);

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<SwitchAccountEventDetail>).detail;
      if (!detail) return;
      setDialog({ from: detail.from, to: detail.to });
    };
    window.addEventListener("citadel:switch-account", handler);
    return () => {
      window.removeEventListener("citadel:switch-account", handler);
    };
  }, []);

  if (!dialog) return null;

  return (
    <SwitchAccountDialog
      isOpen
      from={dialog.from}
      to={dialog.to}
      onCancel={() => setDialog(null)}
      onConfirm={() => setDialog(null)}
    />
  );
}

export default ReturnToHandler;
