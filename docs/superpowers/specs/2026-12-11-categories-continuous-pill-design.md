# Categories chips — continuous sliding pill effect

Date: 2026-12-11 · Small change · Approved by user in chat (install framer-motion)

## Intent

Home-page category chips (`src/components/Categories.tsx`) get the
`ContinuousTabs` effect from Watermelon UI's `watermellon-registry`
(`continuous-tabs.tsx`, recreated locally — no `./original` file exists
here): **one pill that stretches/slides continuously to the selected
chip** instead of each chip swapping its background color instantly.

Effect only, not the design: the Watermelon look (dark pill on gradient
track, rounded-full) is discarded. Citadel chip design is untouched.

## Behavior decided

- Visual design unchanged: `rounded-xl h-9 px-4 text-[13px] font-semibold`,
  unselected = white bg / black text / `shadow-md` / ring, selected text
  stays white, scroll arrows, shuffle-on-mount, click-count reordering,
  and `localStorage` tracking all behave as before.
- Selected background is now provided by a single shared pill element
  (`motion.div layoutId="category-pill"` inside the selected chip):
  - `bg-black` when ALL is selected, `bg-[#17294F]` otherwise;
  - carries the former selected shadow (`shadow-lg shadow-neutral-400/40
ring-1 ring-black/10`) so the resting look matches the old design 1:1.
- Spring copied from the original: stiffness 380, damping 30, mass 0.9.
  Label uses `layout="position"` like the original. Wrapped in
  `LayoutGroup id="categories"`.
- Pill renders above unselected chips and below the selected label
  (selected chip `relative z-10`, label `relative z-10`), so it slides
  _over_ intermediate chips instead of disappearing behind their white bg.
- ALL↔non-ALL moves crossfade the pill color (`transition-colors`).
- `prefers-reduced-motion`: `useReducedMotion()` → pill jumps instantly
  (`duration: 0`), no spring.
- Dependency: `framer-motion` installed (user choice over CSS recreation).
  Vite config already routes `motion`-containing packages to a `motion`
  chunk, so no config change needed.

## Tests (TDD, tests first)

`Categories.test.tsx` updates:

- Selected non-ALL: chip keeps white text + `aria-pressed`; the pill
  inside it has `bg-[#17294F]` + `shadow-lg`; chip itself no longer has
  `bg-[#17294F]`/`bg-white`.
- Selected ALL: pill has `bg-black`; unselected chips unchanged.
- Exactly one pill exists at any time, inside the selected chip, and it
  moves (re-renders inside the newly selected chip) on click.
