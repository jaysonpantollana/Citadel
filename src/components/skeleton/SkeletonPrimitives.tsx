// @context: Shared skeleton primitives for page-specific loading states
// @purpose: Themed placeholders (box/text/circle/region) sized by caller classes so each
//   page skeleton misses no layout: caller reuses the real page's wrapper/grid classes.
// @behavior: Colors come from --skeleton-bg/--skeleton-surface (very pale in both
//   themes — see index.css). Animation lives on SkeletonRegion (gentle
//   .skeleton-pulse, opacity → .8); the global prefers-reduced-motion rule in
//   index.css freezes it for users who opt out of motion.
// @dependencies: cn (lib/utils)

import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

const BAR = "bg-[var(--skeleton-bg)]";

/**
 * Canonical adaptive skeleton block (coupled-mode primitive).
 * Caller supplies the exact size/radius classes of the real element it stands
 * in for; `shimmer` (default) sweeps a GPU-only highlight across it.
 * Legacy page skeletons keep using SkeletonBox (shimmer off, region pulse).
 */
export function SkeletonPrimitive({
  className,
  shimmer = true,
  testId,
}: {
  className?: string;
  shimmer?: boolean;
  testId?: string;
}) {
  return (
    <div
      aria-hidden="true"
      data-skeleton-primitive=""
      data-testid={testId}
      className={cn(BAR, shimmer && "skeleton-shimmer", className)}
    />
  );
}

export function SkeletonBox({ className }: { className?: string }) {
  return <SkeletonPrimitive shimmer={false} className={className} />;
}

export function SkeletonCircle({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn(BAR, "rounded-full", className)} />
  );
}

const LINE_WIDTHS = [
  "w-full",
  "w-[92%]",
  "w-[78%]",
  "w-[64%]",
  "w-[85%]",
  "w-[55%]",
];

export function SkeletonText({
  lines = 3,
  className,
  lineClassName,
}: {
  lines?: number;
  className?: string;
  lineClassName?: string;
}) {
  return (
    <div aria-hidden="true" className={cn("flex flex-col gap-2", className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          data-skeleton-line=""
          className={cn(
            BAR,
            "h-4 rounded-md",
            LINE_WIDTHS[i % LINE_WIDTHS.length],
            lineClassName,
          )}
        />
      ))}
    </div>
  );
}

export function SkeletonRegion({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={`Loading ${label}`}
      className={cn("skeleton-pulse", className)}
    >
      {children}
    </div>
  );
}
