# Categories Continuous Pill Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the home-page category chips the ContinuousTabs sliding-pill effect while keeping the existing Citadel chip design byte-for-byte.

**Architecture:** One shared `motion.div` with `layoutId="category-pill"` rendered inside the selected chip in `src/components/Categories.tsx`, spring stiffness 380 / damping 30 / mass 0.9 (copied from Watermelon UI), inside `<LayoutGroup id="categories">`. Pill color is `bg-black` for ALL, `bg-[#17294F]` otherwise. `useReducedMotion()` swaps the spring for `duration: 0`.

**Tech Stack:** React 19, TypeScript, Tailwind v4, framer-motion (new dep), Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-11-categories-continuous-pill-design.md`

## Global Constraints

- Chip design tokens unchanged: `rounded-xl h-9 px-4 text-[13px] font-semibold`, unselected white/black/`shadow-md`, selected ALL black, selected others `#17294F`.
- No behavior change to shuffle, click-count reordering, localStorage, scroll arrows.
- Honor `prefers-reduced-motion` (instant pill, no spring).

---

### Task 1: Continuous pill in Categories

**Files:**

- Modify: `src/components/Categories.tsx:1-126`
- Test: `src/components/Categories.test.tsx`
- Modify: `package.json`, `package-lock.json` (via `npm i framer-motion`)

**Interfaces:**

- Consumes: existing `Categories({selectedCategory, onSelect})` props — unchanged.
- Produces: DOM pill element with `data-testid="category-pill"` inside the selected chip button; classes `absolute inset-0 rounded-xl bg-black|bg-[#17294F] shadow-lg shadow-neutral-400/40 ring-1 ring-black/10`.

- [ ] **Step 1: Write failing tests** — update selected-chip assertions: pill `bg-[#17294F]`/`bg-black` + `shadow-lg`, chip text white, exactly one `category-pill` testid, pill relocates on click.
- [ ] **Step 2: Run tests, verify RED** — `npm test -- Categories` fails on pill assertions.
- [ ] **Step 3: Install + implement** — `npm i framer-motion`; wrap chip row in `LayoutGroup id="categories"`; selected chip renders the `layoutId` pill + `motion.span layout="position"` label; `useReducedMotion` selects transition.
- [ ] **Step 4: Run tests, verify GREEN** — `npm test -- Categories` passes; then `npm run typecheck`, `npm test`, `npm run build`.
- [ ] **Step 5: Commit** — `feat: continuous sliding pill on category chips`.
