# Strategy digest — bundle-size

## Current best

- Commit `26a4214` on `optimize/bundle-size`: **627,309 gzip bytes**.
- Original baseline (b123454): 705,851. Net improvement so far: -78,542 bytes (-11.1%).

## Categories tried

- architecture: 3 tried, 3 kept.
  - exp-1 motion->CSS (OccupationStep/VerificationStep): -41,894 vs its base; motion chunk gone.
  - exp-2 named @maptiler/sdk imports (Maps/MapTilerView/MapPicker): -24,549 vs its base; maptiler chunk raw 1,380,173 -> 1,305,678.
  - exp-3 remove react-hook-form/@hookform/resolvers from AuthModal (useState+zod): -13,747 vs its base; 111 auth tests pass. Deps still listed in package.json (outside mutable scope) — wrap-up follow-up.

## Key learnings

- Experiment worktrees MUST receive `.env*` copies before measuring, or Vite
  dead-code-eliminates `@supabase/supabase-js` (phantom ~60 KB gain, caught in exp-1).
- Chunk attribution from dist sourcemaps ranks hypotheses well; every forecast
  range contained the measured result except exp-2 (unknown, resolved by experiment).
- Removing a sole-importer library (motion, RHF) reliably shrinks vendor/app chunks.

## Remaining opportunities

1. Drop Maps.tsx duplicate map setup, render MapTilerView (exp-4, in flight; last slot under max_iterations=4).
2. Deferred follow-ups for wrap-up: remove now-unused deps from package.json (motion, react-hook-form, @hookform/resolvers); maptiler chunk (1.3 MB raw) remains the largest target if a future run allows lazy-load-only counting or SDK replacement analysis.

## Notes

- Failure themes: none (hard metric, no judge items / per-case results).
- A user commit on the optimization branch mid-run shifted the tree after CP-1;
  best was re-measured on integrated trees before subsequent ticks.
