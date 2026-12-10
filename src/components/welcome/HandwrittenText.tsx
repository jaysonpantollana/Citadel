// @context: Handwritten greeting renderer for the welcome splash
// @purpose: Renders the greeting as one connected cursive word (Pacifico brush script) with the
//   Apple "hello" write-on — a feathered mask edge sweeps left to right laying the solid word
//   down — filled with a rainbow gradient flowing along the phrase, pink to blue.
// @behavior: Measures the whole phrase with Canvas once the Pacifico webfont is ready (falls
//   back to an estimated width when canvas/fonts are unavailable, e.g. jsdom), scales it to
//   fit a 920-unit viewBox, and animates the mask rect width via SMIL over writeMs. Initial
//   mask width is full, so the word shows complete if SMIL is unavailable.
// @dependencies: index.css splash-* keyframes (none required here), Pacifico webfont (index.html)

import { useEffect, useState } from "react";

const FONT_FAMILY = "'Pacifico', 'Segoe Script', cursive";
const VIEW_W = 920;
const VIEW_H = 220;
const MAX_TEXT_W = 860;
const BASE_FONT_PX = 100;

interface Layout {
  fontSize: number;
  startX: number;
  textWidth: number;
}

function layoutText(text: string): Layout {
  const canvas =
    typeof document !== "undefined" ? document.createElement("canvas") : null;
  const ctx = canvas?.getContext("2d");
  if (ctx) ctx.font = `400 ${BASE_FONT_PX}px ${FONT_FAMILY}`;
  const measured = ctx ? ctx.measureText(text).width : 0;
  const rawWidth = measured > 0 ? measured : text.length * 52;
  const fontSize = Math.min(140, (MAX_TEXT_W / rawWidth) * BASE_FONT_PX);
  const textWidth = rawWidth * (fontSize / BASE_FONT_PX);
  return {
    fontSize,
    textWidth,
    startX: (VIEW_W - textWidth) / 2,
  };
}

// Rainbow flow across the phrase, left (pink) to right (blue) — Apple's hello palette
const RAINBOW_STOPS: { offset: string; color: string }[] = [
  { offset: "0%", color: "#f43f8f" },
  { offset: "16%", color: "#ff2d55" },
  { offset: "32%", color: "#ff6a00" },
  { offset: "46%", color: "#ff9500" },
  { offset: "58%", color: "#ffcc02" },
  { offset: "68%", color: "#b8e62e" },
  { offset: "79%", color: "#34c759" },
  { offset: "90%", color: "#00c7be" },
  { offset: "100%", color: "#0a84ff" },
];

interface HandwrittenTextProps {
  text: string;
  /** Total time for the write-on sweep, ms */
  writeMs: number;
}

export function HandwrittenText({ text, writeMs }: HandwrittenTextProps) {
  // Synchronous first measure when Pacifico is already loaded (greetings after the first)
  // so the write-on sweep starts with the phase instead of leaving a blank beat.
  const [layout, setLayout] = useState<Layout | null>(() => {
    try {
      return document.fonts?.check(`400 ${BASE_FONT_PX}px Pacifico`)
        ? layoutText(text)
        : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const fonts = document.fonts;
        if (fonts?.load) {
          await Promise.race([
            fonts.load(`400 ${BASE_FONT_PX}px Pacifico`),
            new Promise((resolve) => setTimeout(resolve, 1200)),
          ]);
        }
      } catch {
        // Fall back to estimated width below.
      }
      if (!cancelled) setLayout(layoutText(text));
    })();
    return () => {
      cancelled = true;
    };
  }, [text]);

  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      role="img"
      aria-label={text}
      className="w-full max-w-[860px] overflow-visible"
      style={{ fontFamily: FONT_FAMILY }}
    >
      <title>{text}</title>
      {layout && (
        <>
          <defs>
            <linearGradient
              id="splashRainbow"
              gradientUnits="userSpaceOnUse"
              x1={layout.startX}
              y1="0"
              x2={layout.startX + layout.textWidth}
              y2="0"
            >
              {RAINBOW_STOPS.map((stop) => (
                <stop
                  key={stop.offset}
                  offset={stop.offset}
                  stopColor={stop.color}
                />
              ))}
            </linearGradient>
            <filter
              id="splashRainbowShadow"
              x="-20%"
              y="-30%"
              width="140%"
              height="160%"
            >
              <feDropShadow
                dx="0"
                dy="3"
                stdDeviation="6"
                style={{ floodColor: "var(--splash-ink)", floodOpacity: 0.18 }}
              />
            </filter>
            <mask
              id="splashWriteMask"
              maskUnits="userSpaceOnUse"
              x="0"
              y="0"
              width={VIEW_W}
              height={VIEW_H}
            >
              <rect
                x={layout.startX}
                y="0"
                width={layout.textWidth}
                height={VIEW_H}
                fill="#fff"
              >
                <animate
                  attributeName="width"
                  values={`0;${layout.textWidth}`}
                  keyTimes="0;1"
                  calcMode="spline"
                  keySplines="0.42 0 0.58 1"
                  dur={`${writeMs}ms`}
                  begin="0s"
                  fill="freeze"
                />
              </rect>
            </mask>
          </defs>
          <g filter="url(#splashRainbowShadow)">
            <text
              x={layout.startX}
              y={140}
              fontSize={layout.fontSize}
              fontWeight={400}
              textLength={layout.textWidth}
              lengthAdjust="spacingAndGlyphs"
              fill="url(#splashRainbow)"
              mask="url(#splashWriteMask)"
            >
              {text}
            </text>
          </g>
        </>
      )}
    </svg>
  );
}
