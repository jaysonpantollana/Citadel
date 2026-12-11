// @context: Canonical back button — the one back control used on every page
// @purpose: Kills the per-page variants (different padding/icon size/label/ring
//   on Category, ListingDetail, Maps, landlord pages, legal pages). Apple
//   Familiarity: things that look the same must behave the same and live in
//   the same place. Two forms only: `pill` (in a header bar: icon + label)
//   and `icon` (floating over a photo/map: 44px glass circle). Press feedback
//   fires on pointer-down (`active:scale`), focus ring is Citadel navy.
// @behavior: Defaults to history back `navigate(-1)`; pass onClick to override
//   destination (e.g. ListingDetail goes home, landlord lists go to profile).
// @dependencies: react-router-dom, lucide-react, cn utility

import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { cn } from "../../lib/utils";

interface BackButtonProps {
  /** Defaults to history back. */
  onClick?: () => void;
  variant?: "pill" | "icon";
  /** Pill label. Default "Back". */
  label?: string;
  /** Accessible name. Default "Go back" (icon) / label-derived (pill). */
  ariaLabel?: string;
  className?: string;
}

const PILL_CLASSES =
  "inline-flex min-h-11 -ml-2 items-center gap-1.5 rounded-full px-3 text-label transition-[background-color,transform] duration-150 ease-out hover:bg-black/4 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17294F] focus-visible:ring-offset-2";
const ICON_CLASSES =
  "flex h-11 w-11 items-center justify-center rounded-full apple-glass text-label shadow-card ring-1 ring-black/8 transition-[background-color,transform] duration-150 ease-out hover:bg-white/80 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17294F] focus-visible:ring-offset-2";

export default function BackButton({
  onClick,
  variant = "pill",
  label = "Back",
  ariaLabel,
  className,
}: BackButtonProps) {
  const navigate = useNavigate();
  const handleClick = onClick ?? (() => navigate(-1));

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={ariaLabel ?? "Go back"}
        className={cn(ICON_CLASSES, className)}
      >
        <ArrowLeft size={20} className="shrink-0" aria-hidden="true" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={ariaLabel ?? `Go back`}
      className={cn(PILL_CLASSES, className)}
    >
      <ArrowLeft size={20} className="shrink-0" aria-hidden="true" />
      <span className="text-[15px] leading-tight font-semibold tracking-[-0.01em]">
        {label}
      </span>
    </button>
  );
}
