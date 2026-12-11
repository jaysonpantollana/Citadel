import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn, copyText } from "../lib/utils";

interface CopyConfirmProps {
  /** Text copied to the clipboard on press. */
  text: string;
  "aria-label"?: string;
  title?: string;
  /** Return false to abort (e.g. the parent opens an auth gate instead). */
  beforeCopy?: () => boolean;
  className?: string;
}

const CONFIRM_MS = 1600;

/**
 * Icon-only copy button: pressing it morphs the copy icon into a check
 * (same footprint, slide/fade), holds briefly, then reverts. Only this
 * button drives the confirmation — callers stay visually silent.
 */
export default function CopyConfirm({
  text,
  beforeCopy,
  className,
  title,
  "aria-label": ariaLabel = "Copy",
}: CopyConfirmProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleClick = async () => {
    if (beforeCopy && !beforeCopy()) return;
    if (timerRef.current) clearTimeout(timerRef.current);

    const ok = await copyText(text);
    if (!ok) return;

    setCopied(true);
    timerRef.current = setTimeout(() => setCopied(false), CONFIRM_MS);
  };

  return (
    <span className="inline-flex shrink-0">
      <button
        type="button"
        onClick={handleClick}
        aria-label={ariaLabel}
        title={title ?? ariaLabel}
        className={cn(
          // 32px visual target + pseudo expansion to a 44px hit area (HIG).
          "relative grid place-items-center w-8 h-8 rounded-full shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-[#17294F] after:absolute after:-inset-1.5 after:content-[''] transition-[background-color,color,transform] duration-100 ease-out active:scale-95",
          copied
            ? "bg-[#248a3d]/10 text-[#248a3d]"
            : "bg-grouped text-label-2 hover:text-label hover:bg-black/[0.08]",
          className,
        )}
      >
        <span
          aria-hidden="true"
          className="col-start-1 row-start-1 grid place-items-center motion-safe:transition-[transform,opacity] motion-safe:duration-200"
          style={{
            opacity: copied ? 0 : 1,
            transform: copied ? "translateY(-6px)" : "translateY(0)",
          }}
        >
          <Copy size={16} />
        </span>
        <span
          aria-hidden="true"
          className="col-start-1 row-start-1 grid place-items-center motion-safe:transition-[transform,opacity] motion-safe:duration-200"
          style={{
            opacity: copied ? 1 : 0,
            transform: copied ? "translateY(0)" : "translateY(6px)",
          }}
        >
          <Check size={16} />
        </span>
      </button>
      <span role="status" className="sr-only">
        {copied ? "Copied" : ""}
      </span>
    </span>
  );
}
