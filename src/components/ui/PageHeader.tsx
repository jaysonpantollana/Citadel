// @context: Shared sticky page header — back button + title + optional right slot
// @purpose: One header rhythm for every top-level page (Category, ListingDetail
//   desktop, ToRate, Terms, Privacy, landlord pages). Previously each page
//   hand-rolled its own bar (white vs white/80 blur, neutral-100 vs gray-100
//   borders, different heights/padding), which is the inconsistency users feel
//   when moving between screens. Canonical bar mirrors the Home/Maps sticky
//   bars: translucent `apple-glass`, hairline `border-black/8`, 64px row,
//   `max-w-7xl` container with px-4 → sm:px-6 → lg:px-8.
// @behavior: `title` (string or node) renders in the shared h1 style; children
//   render after the title (right slot, usually `ml-auto`). Pass className to
//   opt out of stickiness (landlord pages live in a fixed-height flex column).
// @dependencies: BackButton, cn utility

import type { ReactNode } from "react";
import BackButton from "./BackButton";
import { cn } from "../../lib/utils";

interface PageHeaderProps {
  title?: ReactNode;
  /** Back destination. Defaults to history back. */
  onBack?: () => void;
  backLabel?: string;
  backAriaLabel?: string;
  className?: string;
  children?: ReactNode;
}

export default function PageHeader({
  title,
  onBack,
  backLabel,
  backAriaLabel,
  className,
  children,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-40 apple-glass border-b border-black/8",
        className,
      )}
    >
      <div className="mx-auto flex min-h-16 w-full max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <BackButton
          onClick={onBack}
          label={backLabel}
          ariaLabel={backAriaLabel}
        />
        {title != null && (
          <h1 className="font-display text-xl leading-tight font-bold tracking-[-0.02em] text-label truncate min-w-0 md:text-2xl">
            {title}
          </h1>
        )}
        {children}
      </div>
    </header>
  );
}
