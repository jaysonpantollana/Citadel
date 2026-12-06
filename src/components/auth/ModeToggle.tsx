// @context: ModeToggle — Tenant | Landlord pill (plan T4.4)
// @purpose: Lets the user pick which login/register surface to show. This is
//           a UI preference ONLY: the selected mode is written to localStorage
//           (AUTH_MODE_KEY) and never influences auth status, session, or
//           permissions — those come from the session resolved by AuthProvider.
// @behavior: Two buttons in a radiogroup; active pill uses the design's
//           button blue (#2252D6); defaults to tenant when nothing stored.

import { useState } from "react";
import { AUTH_MODE_KEY } from "../../lib/auth/storage";

type Mode = "tenant" | "landlord";

function readStoredMode(): Mode {
  try {
    return localStorage.getItem(AUTH_MODE_KEY) === "landlord"
      ? "landlord"
      : "tenant";
  } catch {
    // Storage unavailable (private mode, blocked cookies): fall back to tenant.
    return "tenant";
  }
}

function writeStoredMode(mode: Mode): void {
  try {
    localStorage.setItem(AUTH_MODE_KEY, mode);
  } catch {
    // UI-only preference — failing to persist must never break the toggle.
  }
}

const MODES: readonly Mode[] = ["tenant", "landlord"];

const LABELS: Record<Mode, string> = {
  tenant: "Tenant",
  landlord: "Landlord",
};

export function ModeToggle() {
  const [mode, setMode] = useState<Mode>(readStoredMode);

  const select = (next: Mode) => {
    setMode(next);
    writeStoredMode(next);
  };

  return (
    <div
      role="radiogroup"
      aria-label="Account mode"
      className="flex items-center rounded-full bg-neutral-100 p-1 gap-1"
    >
      {MODES.map((m) => {
        const active = mode === m;
        return (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => select(m)}
            className={`px-4 py-1.5 rounded-full text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2252D6] ${
              active
                ? "bg-[#2252D6] text-white"
                : "text-neutral-500 hover:text-neutral-800"
            }`}
          >
            {LABELS[m]}
          </button>
        );
      })}
    </div>
  );
}

export default ModeToggle;
