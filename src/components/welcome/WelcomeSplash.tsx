// @context: Welcome/intro splash overlay shown while the app warms up behind it
// @purpose: Apple-"hello" style intro — logo animates in, then each greeting handwrites itself in
//   (SVG stroke animation), holds, and fades into the next; fades away once the sequence finishes
//   AND the app reports ready (App preloads the Home chunk + hero image in parallel)
// @behavior: Skip button fades out immediately (even if the app is not ready yet — the branded
//   AppLoader shows underneath). prefers-reduced-motion swaps the handwriting for a simple
//   crossfade. Colors come from --splash-bg/--splash-ink (keyed off the .dark class on <html>).
// @dependencies: greetings.ts, HandwrittenText.tsx, index.css splash/handwrite keyframes

import { useEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { WELCOME_GREETINGS, writeDurationMs } from "./greetings";
import { HandwrittenText } from "./HandwrittenText";

type Phase = "logo" | "writing" | "holding" | "waiting" | "fading" | "exiting";

const LOGO_MS = 420;
const HOLD_MS = 380;
const FADE_MS = 340;
const EXIT_MS = 520;
const REDUCED_SHOW_MS = 1150;

interface WelcomeSplashProps {
  /** True once the app bundle/data warm-up finished in the background */
  ready: boolean;
  /** Called when the exit fade completes; parent unmounts the splash */
  onDone: () => void;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false)
  );
}

export function WelcomeSplash({ ready, onDone }: WelcomeSplashProps) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("logo");
  const [reducedMotion] = useState(prefersReducedMotion);
  const readyRef = useRef(ready);
  const skippedRef = useRef(false);

  useEffect(() => {
    readyRef.current = ready;
  }, [ready]);

  const greeting = WELCOME_GREETINGS[index];
  const isLast = index === WELCOME_GREETINGS.length - 1;
  const writeMs = reducedMotion
    ? REDUCED_SHOW_MS
    : writeDurationMs(greeting.text);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    switch (phase) {
      case "logo":
        timer = setTimeout(
          () => setPhase("writing"),
          reducedMotion ? 200 : LOGO_MS,
        );
        break;
      case "writing":
        timer = setTimeout(() => setPhase("holding"), writeMs);
        break;
      case "holding":
        timer = setTimeout(
          () => {
            if (isLast && !readyRef.current && !skippedRef.current) {
              setPhase("waiting");
            } else {
              setPhase("fading");
            }
          },
          reducedMotion ? 0 : HOLD_MS,
        );
        break;
      case "waiting":
        if (ready) setPhase("fading");
        break;
      case "fading":
        timer = setTimeout(
          () => {
            if (skippedRef.current || isLast) {
              setPhase("exiting");
            } else {
              setIndex((i) => i + 1);
              setPhase("writing");
            }
          },
          reducedMotion ? 250 : FADE_MS,
        );
        break;
      case "exiting":
        timer = setTimeout(onDone, EXIT_MS);
        break;
    }
    return () => clearTimeout(timer);
  }, [phase, index, ready, reducedMotion, writeMs, isLast, onDone]);

  const handleSkip = () => {
    if (phase === "exiting") return;
    skippedRef.current = true;
    setPhase("fading");
  };

  const greetingVisible =
    phase !== "logo" && phase !== "fading" && phase !== "exiting";

  return (
    <div
      role="status"
      aria-label="Loading CITADEL"
      className={`fixed inset-0 z-[200] flex flex-col items-center justify-center px-6 transition-opacity duration-500 ${
        phase === "exiting" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
      style={{ background: "var(--splash-bg)" }}
    >
      <span className="sr-only">Loading…</span>

      {/* Logo mark — fades/scales in before the first greeting writes */}
      <div className="relative grid place-items-center animate-[splash-in_0.5s_ease-out_both]">
        <span
          aria-hidden="true"
          className="absolute h-40 w-40 rounded-full bg-[#2252D6]/10 blur-2xl animate-[splash-breathe_2.2s_ease-in-out_infinite]"
        />
        <img
          src="/citadel Logo.png"
          alt="CITADEL Logo"
          fetchPriority="high"
          referrerPolicy="no-referrer"
          className="relative h-24 w-24 object-contain md:h-28 md:w-28"
        />
      </div>

      {/* Greeting — handwriting (or simple fade under reduced motion) */}
      <div className="mt-6 flex h-40 w-full max-w-3xl items-center justify-center md:h-44">
        <div
          className="w-full transition-opacity duration-300"
          style={{ opacity: greetingVisible ? 1 : 0 }}
          aria-hidden={phase === "logo"}
        >
          {phase !== "logo" &&
            (reducedMotion ? (
              <p
                lang={greeting.lang}
                className="animate-[splash-in_0.4s_ease-out_both] text-center text-5xl font-bold md:text-7xl"
                style={{
                  fontFamily: "'Caveat', 'Segoe Script', cursive",
                  color: "var(--splash-ink)",
                }}
              >
                {greeting.text}
              </p>
            ) : (
              <HandwrittenText
                key={`${greeting.lang}-${index}`}
                text={greeting.text}
                writeMs={writeMs}
              />
            ))}
        </div>
      </div>

      {/* Progress dots */}
      <div aria-hidden="true" className="mt-2 flex items-center gap-2">
        {WELCOME_GREETINGS.map((g, i) => (
          <span
            key={g.lang}
            className={`h-2 rounded-full transition-all duration-300 ${
              i === index ? "w-6" : "w-2"
            }`}
            style={{
              background:
                i === index
                  ? "var(--splash-ink)"
                  : "color-mix(in srgb, var(--splash-ink) 25%, transparent)",
            }}
          />
        ))}
      </div>

      {/* Skip */}
      <div className="absolute inset-x-0 bottom-7 flex justify-center">
        <button
          type="button"
          onClick={handleSkip}
          aria-label="Skip welcome intro"
          className="splash-skip flex min-h-11 items-center gap-1 rounded-full px-5 text-[15px] font-semibold transition-transform active:scale-95"
        >
          Skip
          <ChevronRight size={16} strokeWidth={2.4} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
