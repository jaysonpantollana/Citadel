# Source digest — bundle-size

## What is measured

- `measure_bundle.py` (immutable, in this state root) runs `npm run build` in the
  checkout root and reports gzip sizes of `dist/**/*.js`. Primary metric:
  `total_js_gzip_bytes`, minimize. A build failure scores `build_passed=0` (degenerate).
- Mode is `stable`: one build per measurement. Vite output is deterministic for a
  fixed tree; gains under 1,024 gzip bytes are noise.

## Baseline attribution (commit b123454, CP-1)

Total JS gzip 705,851 bytes; raw 2,529,840; 36 chunks; CSS 213,259 bytes (diagnostic only).
Largest chunks by gzip:

- `maptiler-*.js` — 372,702 gzip (53% of total). Manual chunk for `@maptiler/sdk`/`maplibre`
  (see `vite.config.ts` manualChunks). Lazy by route, but counted in the total.
- `vendor-*.js` — 178,395 gzip. Everything else in node_modules not split out
  (react, react-dom, react-router-dom, @supabase/supabase-js, zod,
  react-hook-form + @hookform/resolvers).
- `motion-*.js` — 41,800 gzip. Manual chunk for `motion`. Only two importers:
  `src/components/VerificationStep.tsx` and `src/components/OccupationStep.tsx`
  (6 motion elements total, incl. one AnimatePresence expand/collapse).
- `Profile-*.js` 18,717; `AuthModal-*.js` 8,517; `ListingDetail-*.js` 8,551;
  `lucide-*.js` 6,598 gzip.

## Current approach notes

- `vite.config.ts`: `manualChunks` splits maptiler/lucide/motion/vendor;
  `sourcemap: "hidden"`; chunkSizeWarningLimit 2000.
- Map code uses namespace imports in three files
  (`src/pages/Maps.tsx`, `src/components/MapTilerView.tsx`, `src/components/MapPicker.tsx`):
  `import * as maptilersdk from "@maptiler/sdk"` plus the SDK CSS.
  Symbols actually used across all three: `Map`, `Marker`, `MapStyle`, `config`.
  `Maps.tsx` also re-implements map setup that `MapTilerView.tsx` already provides.
- react-hook-form + @hookform/resolvers/zod are used by exactly one form:
  `src/components/auth/AuthModal.tsx` (incl. the phased register step gate via
  `registerForm.trigger(...)`). Other forms (e.g. CreateListingModal) use
  useState + zod `safeParse` directly.
- zod is also used in `src/lib/auth/schemas.ts`, `src/components/tenantSchemas.ts`,
  `src/components/CreateListingModal.tsx`.

## Constraints reminder

Bundle-only changes: no behavior/UI/route changes, no deleting features,
no new dependencies (removing a dependency is fine).
