# TDD Evidence — Page skeleton redesign (Home / Maps / Profile)

Source: user request "redesign the skeleton state of the home page and maps page
and profile page" + constraint "dont make the skeleton state to dark".

## User journeys

- As a visitor opening Home, I see listing rails shaped like the real carousels
  (correct item widths, arrow placeholders) instead of bare cards.
- As a visitor opening Maps, I see sidebar rows, a ghosted map pane with pins,
  and a mobile card with a peeking next card while data loads.
- As a user opening Profile, I never see fallback defaults ("Your Name", "?")
  flash — the hero card, stat cards, and property card skeletonize in place.
- In all pages, skeleton bars stay pale (light token), never dark blocks.

## Task report

| Task                                                                                                                                                                                                                                                                                                                                          | Validation command                                                                                                  | Result                                                       |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| RED: new skeleton tests written first (`pageSkeletons.test.tsx` +5 tests)                                                                                                                                                                                                                                                                     | `npx vitest run src/components/skeleton/pageSkeletons.test.tsx`                                                     | FAIL — failed to resolve `./HomeSkeleton` (compile-time RED) |
| GREEN: `HomeSkeleton`, `MapsSkeleton` (sidebar/map/mobile), `ProfileSkeleton` implemented; tokens lightened in `src/index.css` (`#e4e4e7`→`#f3f3f5` on white surface in both themes — dark-mode surface was `#1c1c1e` and read as dark blocks since real cards are `bg-white`; shimmer highlight `0.25`, region pulse softened to opacity .8) | `npx vitest run src/components/skeleton/pageSkeletons.test.tsx src/components/skeleton/SkeletonPrimitives.test.tsx` | PASS — 18/18                                                 |
| Wiring: Home renders `HomeSkeleton` while loading; Maps renders sidebar/map/mobile skeletons; Profile early-returns `ProfileSkeleton` while `loadingProfileData \|\| (isLandlord && loadingListings)`                                                                                                                                         | `npx vitest run src/components/skeleton/ src/pages/ListingDetail.test.tsx`                                          | PASS — 22/22                                                 |
| Types + lint on touched files                                                                                                                                                                                                                                                                                                                 | `npx tsc --noEmit`; `npx eslint <touched files>`                                                                    | PASS — 0 errors (18 pre-existing warnings in Profile/Maps)   |
| Production build                                                                                                                                                                                                                                                                                                                              | `npm run build`                                                                                                     | PASS — built in 26.35s                                       |

## Test specification

| #   | What is guaranteed                                                                        | Test                                                                        | Type | Result |
| --- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ---- | ------ |
| 1   | HomeSkeleton: 3 rails × 5 cards at real item widths, arrow placeholders, aria-busy region | `pageSkeletons.test.tsx:HomeSkeleton renders 3 carousel rails...`           | unit | PASS   |
| 2   | MapsSidebarSkeleton: 6 compact rows                                                       | `pageSkeletons.test.tsx:MapsSidebarSkeleton renders 6 compact listing rows` | unit | PASS   |
| 3   | MapsMapSkeleton: ≥3 ghost pins, "Loading map" status                                      | `pageSkeletons.test.tsx:MapsMapSkeleton renders ghost pins...`              | unit | PASS   |
| 4   | MapsMobileSkeleton: main card + peeking card (2 compact cards)                            | `pageSkeletons.test.tsx:MapsMobileSkeleton renders a main card...`          | unit | PASS   |
| 5   | ProfileSkeleton: avatar at real size, 2 stat cards, wide property card, aria-busy         | `pageSkeletons.test.tsx:ProfileSkeleton mirrors hero card...`               | unit | PASS   |

## Coverage / known gaps

- No coverage run (project has no coverage script/threshold wired); skeleton
  components are presentational and covered by the render tests above.
- Visual check in a real browser (darkness/pale bars at device sizes) was not
  run — token values verified in `src/index.css` (`#f3f3f5` bars on `#ffffff`
  surface in both themes, shimmer highlight `0.25`, pulse → .8) so bars
  stay subtle and cannot render as dark blocks.
- Pre-existing uncommitted changes in the worktree (Hero, StickySearchBar,
  ListingCarousel, RoommateHero, PesoText, Maps search-panel edits) were left
  untouched; Home.tsx additionally picked up Prettier formatting from the
  auto-format hook.

## Verification (2026-12-10)

Re-verified during the documentation refresh: `pageSkeletons.test.tsx` and
the skeleton components still exist, and the full suite passes
(`npm test` — 179/179 across 25 files, including the skeleton tests).
