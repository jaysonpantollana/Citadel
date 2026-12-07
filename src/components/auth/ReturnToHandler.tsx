// @context: ReturnToHandler — post-auth redirect + switch-account bridge (plan T5.5)
// @purpose: Renderless app-level helper. (1) After a successful sign-in it
//           navigates once to the sanitized ?returnTo= target from the current
//           URL, so a deep link that bounced through /auth/login lands back
//           where the user was. (2) It listens for the citadel:switch-account
//           window event and opens SwitchAccountDialog, keeping the event
//           producer (any page) decoupled from the dialog wiring.
// @behavior: returnTo is parsed with URLSearchParams then sanitizeReturnTo —
//           an absent or unsafe value means "stay here", never "go anywhere".
//           A ref guard makes the redirect one-shot: later status churn
//           (profile refresh, sign-out) must not re-fire navigation.
// @invariant: only navigates while signed in ("tenant" | "landlord" status —
//           AuthStatus has no "authenticated" member), never during "loading"
//           or "signed_out".

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/auth/AuthContext";
import { sanitizeReturnTo } from "../../lib/auth/returnTo";
import type { AccountType } from "../../lib/auth/types";
import { SwitchAccountDialog } from "./SwitchAccountDialog";

/** Window event asking the app to offer switching to the other account type. */
export const SWITCH_ACCOUNT_EVENT = "citadel:switch-account";

export interface SwitchAccountDetail {
  from: AccountType;
  to: AccountType;
}

/** Extracts the sanitized redirect target from a location search string. */
function readReturnTo(search: string): string | null {
  return sanitizeReturnTo(new URLSearchParams(search).get("returnTo"));
}

export function ReturnToHandler() {
  const { status } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [switchAccount, setSwitchAccount] =
    useState<SwitchAccountDetail | null>(null);

  const returnTo = useMemo(
    () => readReturnTo(location.search),
    [location.search],
  );
  const navigatedRef = useRef(false);

  const signedIn = status === "tenant" || status === "landlord";

  useEffect(() => {
    if (!signedIn || !returnTo || navigatedRef.current) return;
    navigatedRef.current = true;
    navigate(returnTo, { replace: true });
  }, [signedIn, returnTo, navigate]);

  useEffect(() => {
    const onSwitchAccount = (event: Event) => {
      const detail = (event as CustomEvent<Partial<SwitchAccountDetail>>)
        .detail;
      if (!detail?.from || !detail.to) return;
      setSwitchAccount({ from: detail.from, to: detail.to });
    };

    window.addEventListener(SWITCH_ACCOUNT_EVENT, onSwitchAccount);
    return () =>
      window.removeEventListener(SWITCH_ACCOUNT_EVENT, onSwitchAccount);
  }, []);

  return (
    <SwitchAccountDialog
      isOpen={switchAccount !== null}
      from={switchAccount?.from ?? "tenant"}
      to={switchAccount?.to ?? "landlord"}
      onCancel={() => setSwitchAccount(null)}
    />
  );
}

export default ReturnToHandler;
