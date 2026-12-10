// @context: Adaptive skeleton system — DOM-introspection/overlay mode
// @purpose: Renders the REAL component tree (with mock/empty data supplied by the
//   caller) invisibly via `visibility: hidden`, measures every leaf element and
//   loose text node, and overlays a shimmer block at each one's exact position,
//   size, and effective border-radius. Geometry is derived from the live DOM,
//   so there is no hand-maintained skeleton markup to drift from the real UI.
// @behavior: Layout is retained while hidden (visibility, not display:none), so
//   CLS = 0 by construction. Re-measures on resize (ResizeObserver), window
//   resize, and font load. Overlay layer is aria-hidden + pointer-events-none;
//   the wrapper carries role="status" + aria-busy while active.
// @dependencies: none (plain React + DOM APIs; no animation deps — CSS shimmer)

import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "../../lib/utils";

interface OverlayRect {
  left: number;
  top: number;
  width: number;
  height: number;
  borderRadius: string;
}

const MEDIA_TAGS = new Set([
  "IMG",
  "VIDEO",
  "CANVAS",
  "SVG",
  "INPUT",
  "TEXTAREA",
  "IFRAME",
]);

const MIN_SIZE_PX = 4;

function effectiveBorderRadius(el: Element, root: Element): string {
  let own: string;
  try {
    own = window.getComputedStyle(el).borderRadius;
  } catch {
    return "0px";
  }
  if (own && own !== "0px") return own;
  // Rounded clipping ancestor (e.g. overflow-hidden avatar wrapper) wins
  // over a square-clipped leaf inside it.
  let parent = el.parentElement;
  while (parent && parent !== root) {
    const style = window.getComputedStyle(parent);
    if (
      ["hidden", "clip", "scroll", "auto"].includes(style.overflow) &&
      style.borderRadius &&
      style.borderRadius !== "0px"
    ) {
      return style.borderRadius;
    }
    parent = parent.parentElement;
  }
  return own || "0px";
}

export function AutoSkeleton({
  active,
  label = "content",
  className,
  contentClassName,
  maxOverlays = 240,
  children,
}: {
  active: boolean;
  /** Announced as `Loading ${label}` while active. */
  label?: string;
  className?: string;
  contentClassName?: string;
  /** Hard cap so huge trees (long lists) stay cheap; see docs/skeleton-system.md. */
  maxOverlays?: number;
  children: ReactNode;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [overlays, setOverlays] = useState<OverlayRect[]>([]);
  const lastMeasureRef = useRef<string>("");

  const measure = useCallback(() => {
    const wrapper = wrapperRef.current;
    const content = contentRef.current;
    if (!wrapper || !content) return;

    const origin = wrapper.getBoundingClientRect();
    const rects: OverlayRect[] = [];
    const push = (r: DOMRect, radius: string) => {
      if (rects.length >= maxOverlays) return;
      rects.push({
        left: r.left - origin.left,
        top: r.top - origin.top,
        width: r.width,
        height: r.height,
        borderRadius: radius,
      });
    };
    const visible = (el: Element) => {
      // NOTE: computed `visibility` inherits from the hidden content root we
      // set while active, so only the element's OWN inline visibility counts.
      if (window.getComputedStyle(el).display === "none") return false;
      return (el as HTMLElement).style?.visibility !== "hidden";
    };

    // Leaf elements (+ media/SVG roots, whose children are not separate boxes)
    content.querySelectorAll("*").forEach((el) => {
      if (rects.length >= maxOverlays) return;
      if (el.closest("[data-skeleton-skip]")) return;
      const isSvgPart =
        el.namespaceURI?.includes("svg") && el.tagName !== "SVG";
      if (isSvgPart) return;
      const isLeaf = MEDIA_TAGS.has(el.tagName) || el.children.length === 0;
      if (!isLeaf || !visible(el)) return;
      const rect = el.getBoundingClientRect();
      if (rect.width < MIN_SIZE_PX || rect.height < MIN_SIZE_PX) return;
      push(rect, effectiveBorderRadius(el, content));
    });

    // Loose text nodes in mixed-content parents (leaves already cover
    // text-only elements, so those are skipped to avoid double overlays).
    if (document.createTreeWalker) {
      const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT, {
        acceptNode: (node) => {
          if (!node.textContent?.trim()) return NodeFilter.FILTER_REJECT;
          const parent = node.parentElement;
          if (!parent || parent.closest("[data-skeleton-skip]")) {
            return NodeFilter.FILTER_REJECT;
          }
          if (parent.children.length === 0) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        },
      });
      let node: Node | null;
      while ((node = walker.nextNode()) && rects.length < maxOverlays) {
        const range = document.createRange();
        range.selectNodeContents(node);
        Array.from(range.getClientRects()).forEach((rect) => {
          if (rect.width >= MIN_SIZE_PX && rect.height >= MIN_SIZE_PX) {
            push(rect, "4px");
          }
        });
        range.detach();
      }
    }

    const signature = JSON.stringify(rects);
    if (signature !== lastMeasureRef.current) {
      lastMeasureRef.current = signature;
      setOverlays(rects);
    }
  }, [maxOverlays]);

  useLayoutEffect(() => {
    if (!active) {
      lastMeasureRef.current = "";
      setOverlays([]);
      return;
    }
    measure();

    const onResize = () => measure();
    window.addEventListener("resize", onResize);
    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined" && contentRef.current) {
      observer = new ResizeObserver(onResize);
      observer.observe(contentRef.current);
    }
    // Late-arriving fonts change text metrics — re-measure once they settle.
    document.fonts?.ready.then(onResize).catch(() => undefined);

    return () => {
      window.removeEventListener("resize", onResize);
      observer?.disconnect();
    };
  }, [active, children, measure]);

  return (
    <div
      ref={wrapperRef}
      role={active ? "status" : undefined}
      aria-busy={active || undefined}
      aria-label={active ? `Loading ${label}` : undefined}
      className={cn("relative", className)}
    >
      <div
        ref={contentRef}
        aria-hidden={active || undefined}
        style={active ? { visibility: "hidden" } : undefined}
        className={contentClassName}
      >
        {children}
      </div>

      {active && (
        <div
          data-auto-skeleton-layer=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        >
          {overlays.map((o, i) => (
            <span
              key={i}
              data-auto-skeleton-overlay=""
              data-testid="auto-skeleton-overlay"
              className="skeleton-shimmer bg-[var(--skeleton-bg)]"
              style={{
                position: "absolute",
                left: o.left,
                top: o.top,
                width: o.width,
                height: o.height,
                borderRadius: o.borderRadius,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
