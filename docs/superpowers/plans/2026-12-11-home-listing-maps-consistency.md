# Home / Listing / Maps consistency + responsive audit

Date: 2026-12-11. Scope requested by user: unify common components across Home (`/`),
listing pages (`/category/:id`, `/listing/:id`), Maps (`/maps`) — esp. listing card
and back button — Apple-design principles, Citadel theme (`#17294F`), fully responsive
(mobile/tablet/desktop, nothing cut off), tested until working. User said "don't stop
until it's working" → treated as opt-out of brainstorming approval pause; design call
stated in chat, proceeding through normal TDD workflow.

## Audit checklist (evidence-based, verify each in code + browser)

- [ ] ListingCard: one component, both variants share price/rating/badge/amenities/type scale (partly done in uncommitted work — verify + complete)
- [ ] Back button: ONE shared `BackButton` used everywhere (Home has none; Category, ListingDetail x2, Maps x2, Terms, Privacy, ToRate, ErrorScreen, ManageListings, landlord pages…)
- [ ] Page headers: shared sticky glass header (bg, border, padding, height) — Category uses white/neutral-100, ListingDetail white/80 vs Maps apple-glass black/8
- [ ] Search bar: Hero vs StickySearchBar vs Maps header — same field heights, labels, dropdowns, clear button 44px
- [ ] Chips/category pills, carousel arrows, empty states, primary/secondary buttons, skeleton cards
- [ ] Popup card on map vs ListingCard details
- [ ] Responsive: no horizontal overflow / cut-off at 320/360/375/390/768/1024/1280/1440/1920, portrait+landscape tablet, BottomNav overlap (pb), safe-area, touch targets ≥44px, inputs ≥16px (iOS zoom)
- [ ] Citadel theme tokens only (#17294F primary, label/label-2/grouped), no stray neutral/gray/amber palette drift in scope
- [ ] Apple: press feedback on pointer-down (`active:scale`), interruptible/reversible motion, reduced-motion, translucent chrome no stacked glass, wayfinding (back always available)

## TDD

Failing tests first for: BackButton (variants, aria, 44px, onBack), ListingCard consistency (extend existing test), header unification if extracted. Then implement, run `npm run typecheck`, `npm test`, `npm run build`, browser QA at multiple viewports.
