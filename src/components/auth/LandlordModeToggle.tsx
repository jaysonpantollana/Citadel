// @context: LandlordModeToggle — Profile "Landlord Mode" switch, gated on a landlord session
// @purpose: Landlord-ness comes only from profiles.role, resolved by
//           AuthProvider into status === "landlord". Turning the switch on
//           for anyone else first routes them through a sign-out (tenants)
//           or the landlord registration popup (signed out); form input and
//           popup close can never set isLandlord.
// @behavior: gate owns which surface is open ("switch" confirm dialog or
//           landlord AuthModal register popup, no returnTo so the user
//           stays on Profile). awaitingLandlord survives popup close and
//           flips the switch on only when a landlord session later resolves.
// @invariant: Requires AuthProvider (src/lib/auth/AuthContext) and
//             LandlordProvider ancestors; no props.

import { useEffect, useState } from "react";
import { Building, Check } from "lucide-react";
import { useAuth } from "../../lib/auth/AuthContext";
import { useLandlord } from "../../lib/LandlordContext";
import { AuthModal } from "./AuthModal";
import ConfirmDialog from "../ConfirmDialog";

type Gate = "none" | "switch" | "auth";

export function LandlordModeToggle() {
  const { status, signOut } = useAuth();
  const { isLandlord, setIsLandlord } = useLandlord();
  const [gate, setGate] = useState<Gate>("none");
  const [awaitingLandlord, setAwaitingLandlord] = useState(false);

  // The landlord session may resolve after the popup already closed (signUp
  // applies no session itself; status flips via onAuthChange), so this
  // watches status + awaitingLandlord only — never the modal being open.
  useEffect(() => {
    if (status === "landlord") {
      // A landlord account lands in landlord mode directly (persisting
      // across reloads via the resolved role), not only after flipping
      // the switch during this visit.
      setIsLandlord(true);
      if (awaitingLandlord) {
        setAwaitingLandlord(false);
        setGate("none");
      }
    }
  }, [status, awaitingLandlord, setIsLandlord]);

  const handleToggle = () => {
    if (isLandlord) {
      setIsLandlord(false);
      setAwaitingLandlord(false);
    } else if (status === "landlord") {
      setIsLandlord(true);
    } else if (status === "tenant") {
      setGate("switch");
    } else if (status === "loading") {
      return;
    } else {
      setAwaitingLandlord(true);
      setGate("auth");
    }
  };

  const handleSwitchConfirm = async () => {
    try {
      await signOut();
    } catch {
      return; // stay on the dialog if sign-out fails
    }
    setAwaitingLandlord(true);
    setGate("auth");
  };

  return (
    <>
      <button
        type="button"
        role="switch"
        aria-checked={isLandlord}
        aria-label="Landlord Mode"
        className="flex items-center justify-between w-full group cursor-pointer"
        onClick={handleToggle}
      >
        <div className="flex items-center gap-5">
          <div
            className={`transition-colors duration-200 ${isLandlord ? "text-[#17294F]" : "text-neutral-800 group-hover:text-[#17294F]"}`}
          >
            <Building className="w-6 h-6 stroke-[1.8]" />
          </div>
          <span
            className={`text-lg font-medium transition-colors duration-200 ${isLandlord ? "text-neutral-950" : "text-neutral-800 group-hover:text-neutral-950"}`}
          >
            Landlord Mode
          </span>
        </div>
        <div
          className={`relative w-12 h-6 rounded-full transition-colors duration-300 ${isLandlord ? "bg-[#17294F]" : "bg-neutral-300"}`}
        >
          <div className="absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow-sm flex items-center justify-center">
            {isLandlord && (
              <Check className="w-3 h-3 text-[#17294F]" strokeWidth={3} />
            )}
          </div>
        </div>
      </button>

      <AuthModal
        isOpen={gate === "auth"}
        mode="register"
        account="landlord"
        onClose={() => setGate("none")}
      />

      <ConfirmDialog
        isOpen={gate === "switch"}
        onClose={() => setGate("none")}
        onConfirm={handleSwitchConfirm}
        title="Switch to a landlord account?"
        message="Tenant and landlord accounts are separate. Sign out and create a landlord account using a different email to enable Landlord Mode."
        confirmLabel="Sign out"
        danger
      />
    </>
  );
}
