import { useEffect, useRef, useState } from "react";

/** Animates unless the user prefers reduced motion (or matchMedia is unavailable). */
const shouldAnimate = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Running-number effect: eases from the current value to `target` over
 * `durationMs`. Returns `target` immediately under reduced motion.
 */
export function useCountUp(target: number, durationMs = 800): number {
  const [value, setValue] = useState(() => (shouldAnimate() ? 0 : target));
  const valueRef = useRef(value);

  useEffect(() => {
    if (!shouldAnimate() || durationMs <= 0) {
      valueRef.current = target;
      setValue(target);
      return;
    }
    if (valueRef.current === target) return;

    const from = valueRef.current;
    let raf = 0;
    let start: number | null = null;

    const step = (timestamp: number) => {
      if (start === null) start = timestamp;
      const progress = Math.min(1, (timestamp - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(from + (target - from) * eased);
      valueRef.current = next;
      setValue(next);
      if (progress < 1) {
        raf = requestAnimationFrame(step);
      } else {
        valueRef.current = target;
        setValue(target);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);

  return value;
}
