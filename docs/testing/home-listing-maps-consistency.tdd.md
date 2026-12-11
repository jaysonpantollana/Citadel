# TDD evidence — Home / Listing / Maps consistency pass (2026-12-11)

Source plan / user request: unify common components (listing card, back button,
headers, search pills, empty states) across Home, listing pages, and Maps;
Citadel theme; Apple-design principles; fully responsive. User said "don't
stop until it's working" → treated as opt-out of brainstorming approval pause.
Plan file: `docs/superpowers/plans/2026-12-11-home-listing-maps-consistency.md`.

## User journeys → guarantees

| #   | Guarantee                                                                                                                                                                                     | Test                                                                    | Result |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------ |
| 1   | Every page's back control is the same canonical component (pill in headers, 44px glass circle floating) with 44px target, Citadel focus ring, press feedback                                  | `src/components/ui/BackButton.test.tsx` (6 tests)                       | PASS   |
| 2   | Every top-level page uses the same sticky glass header (64px row, max-w-7xl rhythm, hairline border)                                                                                          | `src/components/ui/PageHeader.test.tsx` (4 tests)                       | PASS   |
| 3   | ListingCard full (Home/Category) and compact (Maps) share price format, rating chip, availability badge (same corner), accessible name; broken photos show a fallback instead of an empty box | `src/components/ListingCard.test.tsx` (8 tests, 4 pre-existing + 4 new) | PASS   |
| 4   | Compact skeleton reserves the same badge position as the compact card                                                                                                                         | `ListingCard.test.tsx` + `pageSkeletons.test.tsx`                       | PASS   |
| 5   | No horizontal overflow and back button visible/unoccluded/≥44px at 320/390/768/1440 on Home, Category, Maps, ListingDetail                                                                    | `tests/e2e/consistency.spec.ts` (13 Playwright tests)                   | PASS   |

## RED → GREEN

- RED: `npm test -- BackButton PageHeader ListingCard` → 6 failures (missing
  components, badge bottom-left vs top-right, no image fallback, no skeleton
  badge) — all for intended reasons.
- GREEN: same command → 32/32 (incl. pageSkeletons).
- Full suite: `npm test` → 223/223 on clean runs. Intermittent load flakes in
  untouched `AuthModal`/`LandlordModeToggle` tests appeared in some parallel
  full runs (different tests each time, 0 failures in targeted runs: 30/30).
- `npm run typecheck` clean; `npm run build` succeeds; `npm run lint` 0 errors
  (60 pre-existing warnings).

## Browser evidence (Playwright, production preview build)

32 page×viewport audits (320×568 → 1920×1080): zero horizontal page overflow;
back pills 81×44, floating backs 44×44 everywhere. Visual QA found and fixed:
Maps mobile back occluded by sticky header (moved below it, hit-test verified),
ListingDetail photo counter overlapping Save pill. Screenshots reviewed at
390/768/1440 for Home, Category, Maps, Detail.

## Known gaps (pre-existing, out of scope)

- Hero logo asset renders small (transparent-padding PNG), unchanged by this pass.
- Mock listings have broken/empty gallery images (fallback now renders cleanly).
- ESLint warnings remain pre-existing (no-explicit-any etc.).
