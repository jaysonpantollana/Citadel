# CopyConfirm icon + animated price — ListingDetail landlord card

Date: 2026-12-11 · Small change · Approved by user in chat (Call keeps silent copy)

## Intent

In the listing page's landlord card (`src/pages/ListingDetail.tsx`):

1. Pressing the copy icon by the phone number plays a copy→check confirmation
   animation (the interaction from the `CopyConfirm` / "Copy With Confirmation"
   demo the user referenced — no such file exists in this repo, so the pattern
   is recreated locally, not imported from `./original`).
2. The price gets a running-number (count-up) effect.

## Behavior decided

- Only the copy icon triggers the copy→check visual effect. Previously the
  shared `copiedContact` state also flipped the icon when **Call** was pressed.
- **Call still silently copies** the number alongside the native `tel:` dialer
  (existing tested contract, `ListingDetail.test.tsx:137`) — it just no longer
  drives any visual state.
- Price animates 0 → `listing.price` (~800ms, ease-out) when the listing
  loads; jumps straight to the final value under `prefers-reduced-motion`
  or when `matchMedia` is unavailable.

## Approach

- New `src/components/CopyConfirm.tsx`: self-contained button using the
  existing `copyText` util. Copy/check icons stacked in one grid cell,
  cross-fading/sliding via `transform`/`opacity` transitions (`motion-safe:`),
  same 24px footprint. Internal `copied` state, 1.6s revert timer cleared on
  re-click/unmount, `role="status"` sr-only "Copied" announcement.
  `beforeCopy?: () => boolean` lets the parent auth-gate abort the copy.
- New `src/hooks/useCountUp.ts`: `useCountUp(target, durationMs?)` rAF hook,
  ease-out cubic, cancel-on-cleanup, restarts from current value on target change.
- `ListingDetail.tsx`: uses both, deletes `copiedContact` state.

## Tests (TDD, tests first)

- `CopyConfirm.test.tsx`: copies + morphs + reverts; `beforeCopy` false aborts;
  clipboard failure shows no confirmation.
- `useCountUp.test.ts`: reduced-motion/no-matchMedia → immediate target;
  animated values follow ease-out and land exactly on target.
- `ListingDetail.test.tsx`: Call does not show "Copied"; copy icon does;
  price assertion awaits the count-up (`findByText`).
