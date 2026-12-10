# Home Apple Retouch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Apple-polish Home in place, Citadel theme intact.
**Architecture:** ClassName-only edits in Hero, Categories, ListingCarousel, ListingCard (full variant), Home; add grouped/label tokens to index.css. No logic changes except removing `hideHeader` on Home carousels.
**Tech Stack:** React 19, Tailwind v4, Vitest.
**Spec:** docs/superpowers/specs/2026-12-11-home-apple-retouch-design.md

## Global Constraints

- Keep `#17294F` primary, `#0071E3` accent, serif welcome headline.
- Text ≥11px, targets ≥44px, focus-visible ring always visible.
- Run: `npm run typecheck`, `npm test`, `npm run build`.

## Review Focus

- Hero dropdowns still open over sticky bar (z-index untouched).
- Carousel titles visible but prev/next still work (existing tests).
- Empty slice still renders nothing.

### Task 1: Tokens + Hero/Categories/Carousel/Card/Home polish

**Files:** Modify `src/index.css`, `src/components/Hero.tsx`, `src/components/Categories.tsx`, `src/components/ListingCarousel.tsx`, `src/components/ListingCard.tsx`, `src/pages/Home.tsx`

- [ ] Add failing/updated assertion: carousel header title renders by default (already covered) — run `npm test -- src/components/ListingCarousel.test.tsx` (RED not applicable: visual-only, existing tests are regression guard).
- [ ] Apply className edits per spec.
- [ ] Run typecheck + tests + build.
