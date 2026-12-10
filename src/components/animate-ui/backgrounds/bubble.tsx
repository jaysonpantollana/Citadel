// @context: Animated bubble background (adapted from animate-ui @animate-ui/backgrounds-bubble)
// @purpose: Six blurred, color-blended gradient bubbles drifting on slow loops over the splash
//   gradient; with `interactive`, a sixth bubble follows the pointer on a spring. Loops pause
//   off-screen / tab-hidden and hold a still frame under prefers-reduced-motion.
// @behavior: Colors are r,g,b strings. Default palette is Citadel blues (matches the aurora
//   splash gradient). Container background defaults to var(--splash-bg-grad) unless overridden
//   via style. Credits: GlitchWorker (original CodePen inspiration via animate-ui).
// @dependencies: motion/react

import * as React from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  type SpringOptions,
  type TargetAndTransition,
  type Transition,
} from "motion/react";

/** Local useInView — guards environments without IntersectionObserver (jsdom). */
function useInView(ref: React.RefObject<HTMLDivElement | null>): boolean {
  const [inView, setInView] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) =>
      setInView(entry.isIntersecting),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return inView;
}

function cn(...classes: (string | false | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

function useShouldReduceMotion(): boolean {
  const [reduce, setReduce] = React.useState(
    () =>
      typeof window !== "undefined" &&
      (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ??
        false),
  );
  React.useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    const onChange = () => setReduce(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduce;
}

function usePageVisible(): boolean {
  const [visible, setVisible] = React.useState(
    () => typeof document === "undefined" || !document.hidden,
  );
  React.useEffect(() => {
    const onChange = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
  return visible;
}

function loop(
  playing: boolean,
  keyframes: TargetAndTransition,
  rest: TargetAndTransition,
  transition: Transition,
) {
  return playing
    ? { initial: rest, animate: keyframes, transition }
    : { initial: rest, animate: rest, transition: { duration: 0 } };
}

const spin = (from: number) => ({ rotate: [from, from + 360] });

export type BubbleColors = {
  first: string;
  second: string;
  third: string;
  fourth: string;
  fifth: string;
  sixth: string;
};

export type BubbleBackgroundProps = React.ComponentProps<"div"> & {
  interactive?: boolean;
  transition?: SpringOptions;
  colors?: BubbleColors;
};

export function BubbleBackground({
  interactive = false,
  transition = { stiffness: 100, damping: 20 },
  colors = {
    first: "18,113,255",
    second: "0,90,230",
    third: "0,200,255",
    fourth: "0,60,180",
    fifth: "80,170,255",
    sixth: "140,200,255",
  },
  className,
  children,
  style,
  ...props
}: BubbleBackgroundProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, transition);
  const springY = useSpring(mouseY, transition);

  const inView = useInView(containerRef);
  const pageVisible = usePageVisible();
  const reduce = useShouldReduceMotion();
  const playing = inView && pageVisible && !reduce;

  const filterId = `bubble-goo-${React.useId().replace(/[^\w-]/g, "")}`;

  React.useEffect(() => {
    if (!interactive || reduce) return;
    const el = containerRef.current;
    if (!el) return;

    let frameId: number | null = null;
    const handlePointerMove = (e: PointerEvent) => {
      if (frameId != null) cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(() => {
        frameId = null;
        const rect = el.getBoundingClientRect();
        mouseX.set(e.clientX - (rect.left + rect.width / 2));
        mouseY.set(e.clientY - (rect.top + rect.height / 2));
      });
    };

    el.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => {
      el.removeEventListener("pointermove", handlePointerMove);
      if (frameId != null) cancelAnimationFrame(frameId);
    };
  }, [interactive, reduce, mouseX, mouseY]);

  const hasOwnBg = Boolean(style?.background || style?.backgroundImage);

  return (
    <div
      ref={containerRef}
      data-slot="bubble-background"
      className={cn("relative size-full overflow-hidden", className)}
      {...props}
      style={
        {
          ...(hasOwnBg
            ? {}
            : { backgroundImage: "var(--splash-bg-grad, var(--splash-bg))" }),
          "--first-color": colors.first,
          "--second-color": colors.second,
          "--third-color": colors.third,
          "--fourth-color": colors.fourth,
          "--fifth-color": colors.fifth,
          "--sixth-color": colors.sixth,
          ...style,
        } as React.CSSProperties
      }
    >
      <svg
        aria-hidden="true"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none absolute top-0 left-0 w-0 h-0"
      >
        <defs>
          <filter id={filterId}>
            <feGaussianBlur
              in="SourceGraphic"
              stdDeviation="16"
              result="blur"
            />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -8"
              result="goo"
            />
            <feBlend in="SourceGraphic" in2="goo" />
          </filter>
        </defs>
      </svg>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ filter: `url(#${filterId}) blur(40px)` }}
      >
        <motion.div
          className="absolute rounded-full size-[80%] top-[10%] left-[10%] mix-blend-hard-light bg-[radial-gradient(circle_at_center,rgba(var(--first-color),0.8)_0%,rgba(var(--first-color),0)_50%)]"
          {...loop(
            playing,
            { y: [-50, 50, -50] },
            { y: -50 },
            { duration: 30, ease: "easeInOut", repeat: Infinity },
          )}
          style={{ willChange: "transform" }}
        />

        <motion.div
          className="absolute inset-0 flex justify-center items-center origin-[calc(50%-400px)]"
          {...loop(
            playing,
            spin(0),
            { rotate: reduce ? 90 : 0 },
            {
              duration: 20,
              ease: "linear",
              repeat: Infinity,
              repeatType: "loop",
            },
          )}
          style={{ willChange: "transform" }}
        >
          <div className="rounded-full size-[80%] top-[10%] left-[10%] mix-blend-hard-light bg-[radial-gradient(circle_at_center,rgba(var(--second-color),0.8)_0%,rgba(var(--second-color),0)_50%)]" />
        </motion.div>

        <motion.div
          className="absolute inset-0 flex justify-center items-center origin-[calc(50%+400px)]"
          {...loop(
            playing,
            spin(0),
            { rotate: reduce ? 180 : 0 },
            { duration: 40, ease: "linear", repeat: Infinity },
          )}
          style={{ willChange: "transform" }}
        >
          <div className="absolute rounded-full size-[80%] bg-[radial-gradient(circle_at_center,rgba(var(--third-color),0.8)_0%,rgba(var(--third-color),0)_50%)] mix-blend-hard-light top-[calc(50%+200px)] left-[calc(50%-500px)]" />
        </motion.div>

        <motion.div
          className="absolute rounded-full size-[80%] top-[10%] left-[10%] mix-blend-hard-light bg-[radial-gradient(circle_at_center,rgba(var(--fourth-color),0.8)_0%,rgba(var(--fourth-color),0)_50%)] opacity-70"
          {...loop(
            playing,
            { x: [-50, 50, -50] },
            { x: -50 },
            { duration: 40, ease: "easeInOut", repeat: Infinity },
          )}
          style={{ willChange: "transform" }}
        />

        <motion.div
          className="absolute inset-0 flex justify-center items-center origin-[calc(50%_-_800px)_calc(50%_+_200px)]"
          {...loop(
            playing,
            spin(0),
            { rotate: reduce ? 45 : 0 },
            { duration: 20, ease: "linear", repeat: Infinity },
          )}
          style={{ willChange: "transform" }}
        >
          <div className="absolute rounded-full size-[160%] mix-blend-hard-light bg-[radial-gradient(circle_at_center,rgba(var(--fifth-color),0.8)_0%,rgba(var(--fifth-color),0)_50%)] top-[calc(50%-80%)] left-[calc(50%-80%)]" />
        </motion.div>

        {interactive && (
          <motion.div
            className="absolute rounded-full size-full mix-blend-hard-light bg-[radial-gradient(circle_at_center,rgba(var(--sixth-color),0.8)_0%,rgba(var(--sixth-color),0)_50%)] opacity-70"
            style={{
              x: springX,
              y: springY,
              willChange: "transform",
            }}
          />
        )}
      </div>

      {children}
    </div>
  );
}
