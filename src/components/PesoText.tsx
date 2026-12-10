import { Fragment } from "react";
import { PhilippinePeso } from "lucide-react";

/**
 * Renders a label like "₱1k - ₱2k" with the peso sign as the Lucide
 * PhilippinePeso icon instead of the ₱ text glyph. The underlying string
 * values (state, search queries) stay untouched.
 */
export default function PesoText({ text }: { text: string }) {
  return (
    <>
      {text.split("₱").map((part, i) => (
        <Fragment key={i}>
          {i > 0 && (
            <PhilippinePeso
              aria-hidden="true"
              strokeWidth={2.5}
              className="inline-block size-[0.95em] align-[-0.12em] text-[#1E9E4A]"
            />
          )}
          {part}
        </Fragment>
      ))}
    </>
  );
}
