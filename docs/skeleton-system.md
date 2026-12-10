# Adaptive Skeleton System — Architecture & Trade-offs

Stack: React 19 + Vite + TypeScript (strict) + Tailwind CSS v4. No animation
dependencies: the shimmer is a CSS `transform` sweep (`.skeleton-shimmer` in
`src/index.css`), frozen by the existing global `prefers-reduced-motion` rule.
Bars stay on the very pale `--skeleton-bg` token (`#f3f3f5` on white
`--skeleton-surface` in **both** themes — real cards are `bg-white` even in
dark mode, so dark-mode skeletons must not render as dark blocks) with a
faint shimmer highlight and a gentle opacity pulse (→ .8) —
placeholders stay subtle and never render as dark blocks.

Core files:

| File                                             | Role                                                                              |
| ------------------------------------------------ | --------------------------------------------------------------------------------- |
| `src/components/skeleton/AutoSkeleton.tsx`       | Pattern 2 — DOM-introspection overlay (`<AutoSkeleton active label>`)             |
| `src/components/skeleton/SkeletonPrimitives.tsx` | Pattern 1 building blocks (`SkeletonPrimitive`, `SkeletonBox/Text/Circle/Region`) |
| `src/components/UserProfileActivityCard.tsx`     | Integration example usable in both patterns                                       |

## Pattern 1 — Component-coupled mode (preferred for first-party components)

Each component accepts `isLoading` and swaps only its **leaves** to
`SkeletonPrimitive` bars carrying the exact size/radius classes of the real
element. Container/layout JSX exists once. `UserProfileActivityCard` is the
reference implementation:

```tsx
// Avatar: identical geometry in both states
{isLoading
  ? <SkeletonPrimitive className="h-16 w-16 rounded-full" />
  : <img className="h-16 w-16 rounded-full object-cover" ... />}

// Text: bar heights match the text line-height classes (leading-7 → h-7);
// multi-line copy reserves its lines via SkeletonText lines={2} + line-clamp-2
{isLoading ? <SkeletonText lines={2} lineClassName="h-5" /> : <p className="leading-6 line-clamp-2">…</p>}
```

Use when you own the component. Zero extra DOM measurement, cheapest at
runtime, and mock data is unnecessary — pass `user={null}` while loading.

## Pattern 2 — `<AutoSkeleton>` overlay mode (third-party / legacy trees)

```tsx
<AutoSkeleton active={isLoading} label="user profile">
  <UserProfileActivityCard user={USER_PROFILE_ACTIVITY_MOCK} />
</AutoSkeleton>
```

How it works:

1. The real tree renders with caller-supplied mock/empty data inside a
   `visibility: hidden` + `aria-hidden` container. `visibility` (not
   `display: none`) retains layout — **CLS = 0 by construction**.
2. `useLayoutEffect` measures every leaf element (media/SVG roots treated as
   leaves; SVG internals skipped) plus loose text nodes in mixed-content
   parents via `Range.getClientRects()` (one rect per rendered text line).
3. Each measurement becomes an absolutely-positioned shimmer `<span>` with the
   element's exact `x/y/width/height` and its **effective border-radius**
   (own computed radius, else nearest rounded `overflow` clipping ancestor —
   so a square `<img>` inside a rounded avatar wrapper still gets a circle).
4. Re-measures on `ResizeObserver`, window resize, and `document.fonts.ready`
   (late fonts change text metrics). A JSON signature guard prevents
   set-state loops; `maxOverlays` (default 240) caps work on huge trees.
5. Subtrees can opt out with `data-skeleton-skip`.

Use when the component can't take an `isLoading` prop (vendor widgets, legacy
pages), or when mock data already exists for stories/tests.

## Dynamic lists & tables

- **Lists:** render `N` copies of the _real_ row component with mock items
  through whichever pattern you're using — count is the only thing you pick
  (choose the typical above-the-fold count, e.g. 5–8). Keys must be stable
  mock ids. In Pattern 1 the row itself handles loading, so it's just
  `Array.from({length: N}).map(...)` of the same component — no skeleton
  component at all.
- **Tables:** Pattern 2 measures rendered `<td>`/cells fine, but only the
  rows actually in the DOM (virtualized tables: only visible rows — which is
  correct, since off-screen rows don't affect CLS). Prefer Pattern 1 for
  tables you own: swap cell contents to bars, keep `<tr>`/row heights fixed.
- **Variable-height content** (unknown bio length, expanding rows): reserve
  space in the _real_ component (`line-clamp-2`, `min-h-*`, fixed row heights)
  so both states share the same box. Neither pattern can invent heights the
  real UI doesn't commit to.

## Accessibility

- Wrapper: `role="status"` + `aria-busy="true"` + `aria-label="Loading …"`
  while active (announced once, politely).
- Real tree: `aria-hidden` **and** `visibility: hidden` — invisible content is
  also removed from tab order and the accessibility tree, so nothing
  focusable lurks under the shimmer.
- Overlay layer and every bar: `aria-hidden="true"`, `pointer-events-none`.
- Pattern 1: `aria-busy` on the component root; buttons/inputs are not
  rendered at all while loading (no ghost focus targets).
- Reduced motion: shimmer sweep freezes to a static pale block (global rule +
  explicit `.skeleton-shimmer::after` rule).

## CLS guarantees & pitfalls

Guaranteed by construction in Pattern 2 (real tree holds the layout) and by
shared geometry classes in Pattern 1. Watch for:

- **Images without reserved boxes** — measurement sees a 0-height `<img>`
  before load. Always give media fixed sizes/`aspect-ratio` (the real
  components here already do).
- **Web-font swap** — mitigated by the `document.fonts.ready` re-measure;
  `font-display: swap` in this app can still shift text-yourself copy, but
  overlays follow within a frame.
- **Scrollbar appearance** changing width mid-load — overlay coordinates are
  wrapper-relative and re-measured on resize, so they self-correct.
- **Animations/transforms inside the tree** (framer-motion entrances):
  measurement snapshots the current frame; entrance animations on the real
  card can make overlays trail for a frame. Prefer entrance animations only
  on the loaded swap, or skip Pattern 2 for heavily animated trees.

## Migration path for existing page skeletons

`HomeSkeleton`, `MapsSkeleton`, `ProfileSkeleton`, `ListingDetailSkeleton`,
etc. are hand-mirrored Pattern-1-style layouts built earlier. They keep
working unchanged (`SkeletonBox` retained its legacy pulse look). Migrate a
page when next touching it:

1. Own the component → add `isLoading` coupled mode (Profile page hero card
   is the natural first candidate; its property card is already a component).
2. Don't own it → wrap with `<AutoSkeleton>` + mock data, delete the
   hand-mirrored skeleton file.
3. Lists → delete the `Array.from({length: N})` skeleton rows, render `N`
   real rows in loading state instead.

## Tests

- `AutoSkeleton.test.tsx` — mocked `getBoundingClientRect`: overlay count per
  leaf, exact dimensions, pill radius inheritance, `data-skeleton-skip`,
  aria wiring, visibility-hidden retention.
- `UserProfileActivityCard.test.tsx` — loaded vs loading root/avatar geometry,
  no copy leakage while loading, AutoSkeleton wiring with mock data.
- `SkeletonPrimitives.test.tsx` — `SkeletonPrimitive` shimmer/opt-out,
  legacy primitive behavior unchanged.

## Verification (2026-12-10)

Re-verified against the working tree during the documentation refresh:
core files above still exist (`AutoSkeleton.tsx`, `SkeletonPrimitives.tsx`,
`UserProfileActivityCard.tsx`), tokens still `#f3f3f5` bars on white
surface in both themes, and the full Vitest suite passes (179/179).
One nuance: the CLS pitfalls section mentions framer-motion entrance
animations — the app no longer imports `motion` (CSS animations now);
the advice still applies to any entrance animation.
