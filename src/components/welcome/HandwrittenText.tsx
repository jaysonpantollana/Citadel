// @context: Handwritten greeting renderer for the welcome splash
// @purpose: Renders text as per-character SVG <text> glyphs that stroke-draw themselves in sequence
//   (stroke-dashoffset animation per glyph, then fill fades in) — the Apple "hello" writing effect
// @behavior: Measures glyph widths with Canvas once the Caveat webfont is ready (falls back to
//   estimated widths when canvas/fonts are unavailable, e.g. jsdom), scales to fit a 920-unit
//   viewBox, and staggers each glyph's stroke by its position in the phrase
// @dependencies: index.css @keyframes handwrite-stroke / handwrite-fill, .handwrite-glyph colors

import { useEffect, useState } from "react";

const FONT_FAMILY = "'Caveat', 'Segoe Script', cursive";
const VIEW_W = 920;
const VIEW_H = 210;
const MAX_TEXT_W = 860;
const BASE_FONT_PX = 100;

interface GlyphLayout {
  ch: string;
  x: number;
}

interface Layout {
  glyphs: GlyphLayout[];
  fontSize: number;
}

/** Rough advance widths (100px Caveat) used only when real measurement is unavailable. */
function estimateWidth(ch: string): number {
  if (ch === " ") return 30;
  if ("ilj.,'".includes(ch)) return 24;
  if ("mwMW".includes(ch)) return 68;
  return ch === ch.toUpperCase() && /[A-Z]/.test(ch) ? 54 : 46;
}

function layoutText(text: string): Layout {
  const canvas =
    typeof document !== "undefined" ? document.createElement("canvas") : null;
  const ctx = canvas?.getContext("2d");
  if (ctx) ctx.font = `700 ${BASE_FONT_PX}px ${FONT_FAMILY}`;

  const widths = Array.from(text).map((ch) => {
    if (ch === " ") return estimateWidth(ch) * 0.7;
    const measured = ctx ? ctx.measureText(ch).width : 0;
    return (measured > 0 ? measured : estimateWidth(ch)) * 0.92;
  });
  const rawTotal = widths.reduce((sum, w) => sum + w, 0) || 1;
  const fontSize = Math.min(124, (MAX_TEXT_W / rawTotal) * BASE_FONT_PX);
  const scale = fontSize / BASE_FONT_PX;

  const glyphs: GlyphLayout[] = [];
  let cursor = (VIEW_W - rawTotal * scale) / 2;
  Array.from(text).forEach((ch, i) => {
    if (ch !== " ") glyphs.push({ ch, x: cursor });
    cursor += widths[i] * scale;
  });
  return { glyphs, fontSize };
}

interface HandwrittenTextProps {
  text: string;
  /** Total time to write the whole phrase, ms */
  writeMs: number;
}

export function HandwrittenText({ text, writeMs }: HandwrittenTextProps) {
  const [layout, setLayout] = useState<Layout | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const fonts = document.fonts;
        if (fonts?.load) {
          await Promise.race([
            fonts.load(`700 ${BASE_FONT_PX}px Caveat`),
            new Promise((resolve) => setTimeout(resolve, 1200)),
          ]);
        }
      } catch {
        // Fall back to estimated widths below.
      }
      if (!cancelled) setLayout(layoutText(text));
    })();
    return () => {
      cancelled = true;
    };
  }, [text]);

  const totalChars = Array.from(text).length || 1;
  const charDuration = Math.max(170, writeMs * 0.18);

  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      role="img"
      aria-label={text}
      className="w-full max-w-[860px] overflow-visible"
      style={{ fontFamily: FONT_FAMILY }}
    >
      <title>{text}</title>
      {layout?.glyphs.map((glyph, i) => {
        const delay = (i / totalChars) * writeMs * 0.82;
        return (
          <text
            key={`${glyph.ch}-${i}`}
            aria-hidden="true"
            x={glyph.x}
            y={140}
            fontSize={layout.fontSize}
            fontWeight={700}
            className="handwrite-glyph"
            style={{
              strokeDasharray: 900,
              strokeDashoffset: 900,
              fillOpacity: 0,
              animation: `handwrite-stroke ${charDuration}ms ease-out ${delay}ms forwards, handwrite-fill 220ms ease-out ${delay + charDuration * 0.32}ms forwards`,
            }}
          >
            {glyph.ch}
          </text>
        );
      })}
    </svg>
  );
}
