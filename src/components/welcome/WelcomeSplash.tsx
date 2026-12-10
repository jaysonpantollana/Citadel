// @context: Welcome/intro splash overlay shown while the app warms up behind it
// @purpose: Apple-"hello" style intro — logo animates in, then each greeting handwrites itself in
//   (SVG stroke animation), holds, and fades into the next; fades away once the sequence finishes
//   AND the app reports ready (App preloads the Home chunk + hero image in parallel)
// @behavior: Skip button fades out immediately (even if the app is not ready yet — the branded
//   AppLoader shows underneath). prefers-reduced-motion swaps the handwriting for a simple
//   crossfade. Colors come from --splash-bg/--splash-ink (keyed off the .dark class on <html>).
// @dependencies: greetings.ts, HandwrittenText.tsx, index.css splash/handwrite keyframes

import { useEffect, useRef, useState } from "react";
import { WELCOME_GREETINGS, writeDurationMs } from "./greetings";
import { HandwrittenText } from "./HandwrittenText";
import { BubbleBackground } from "@/components/animate-ui/backgrounds/bubble";

type Phase = "logo" | "writing" | "holding" | "waiting" | "fading" | "exiting";

const LOGO_MS = 420;
const HOLD_MS = 380;
const FADE_MS = 220;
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
      style={{ background: "var(--splash-bg-grad, var(--splash-bg))" }}
    >
      <span className="sr-only">Loading…</span>

      {/* Living aurora: drifting gradient bubbles, one follows the pointer */}
      <BubbleBackground
        interactive
        className="inset-0"
        style={{ position: "absolute", background: "transparent" }}
      />

      {/* Logo mark — large, quiet; fades/scales in before the first greeting writes */}
      <div className="relative z-10 -mb-16 animate-[splash-in_0.5s_ease-out_both] md:-mb-24">
        <img
          src="/citadel Logo.png"
          alt="CITADEL Logo"
          fetchPriority="high"
          referrerPolicy="no-referrer"
          className="h-72 w-72 object-contain md:h-96 md:w-96"
        />
      </div>

      {/* Greeting — handwriting (or simple fade under reduced motion) */}
      <div className="relative z-10 mt-4 flex min-h-[150px] w-full max-w-4xl items-center justify-center md:min-h-[170px]">
        <div
          className="w-full transition-opacity duration-200"
          style={{ opacity: greetingVisible ? 1 : 0 }}
          aria-hidden={phase === "logo"}
        >
          {phase !== "logo" &&
            (reducedMotion ? (
              <p
                lang={greeting.lang}
                className="animate-[splash-in_0.4s_ease-out_both] text-center text-6xl font-normal md:text-8xl"
                style={{
                  fontFamily: "'Pacifico', 'Segoe Script', cursive",
                  backgroundImage:
                    "linear-gradient(90deg, #f43f8f 0%, #ff2d55 16%, #ff6a00 32%, #ff9500 46%, #ffcc02 58%, #b8e62e 68%, #34c759 79%, #00c7be 90%, #0a84ff 100%)",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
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

      {/* Skip — plain quiet text in the corner, no pill */}
      <button
        type="button"
        onClick={handleSkip}
        aria-label="Skip welcome intro"
        className="splash-skip absolute right-6 bottom-6 z-10 flex min-h-11 items-center px-3 text-[15px] font-medium md:right-10"
      >
        Skip
      </button>
    </div>
  );
}
