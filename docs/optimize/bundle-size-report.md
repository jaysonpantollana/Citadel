# Bundle-size optimization report

Run: `bundle-size` (ce-optimize, quick first run: serial, max 4 iterations, 1 h active)
Branch: `optimize/bundle-size` · Base: `b123454` · Final: `26a4214` (plus this report)
Ledger: `.context/compound-engineering/ce-optimize/bundle-size/experiment-log.yaml`

## Overall result

| Required objective             | Baseline (b123454) | Final (26a4214) | Change               |
| ------------------------------ | ------------------ | --------------- | -------------------- |
| total_js_gzip_bytes (minimize) | 705,851            | 627,309         | **-78,542 (-11.1%)** |

Confirmation pairing (wrap-up, clean worktrees, stable protocol, 1 sample per side):
baseline revision re-measured at 705,851 and final tree at 627,309 — both identical
to their original measurements. No target was declared, so `target_reached` does not apply.
No holdout was configured; for a deterministic build-size metric the selection sample
is the full build output, so there is no held-out set to fit. No per-case results.

Stopping reason: max_iterations reached (4 experiments run).

## Opportunity -> result (standalone measurements vs each experiment's base)

| Exp                                     | Forecast                                     | Measured                                                    | Outcome                |
| --------------------------------------- | -------------------------------------------- | ----------------------------------------------------------- | ---------------------- |
| 1 motion -> CSS                         | -35,000..-41,800 gzip bytes                  | -41,894 (705,851 -> 663,957 on b123454 base)                | kept                   |
| 2 named @maptiler/sdk imports           | unknown (cheapest resolve: experiment build) | -24,549 (665,605 -> 641,056)                                | kept                   |
| 3 remove react-hook-form from AuthModal | ~10,000-25,000 gzip bytes                    | -13,747 (641,056 -> 627,309)                                | kept                   |
| 4 Maps dedup via MapTilerView           | -1,000..-4,000 gzip bytes                    | +54 (627,309 -> 627,363), inside 1,024-byte noise threshold | inconclusive, reverted |

Integrated contributions are not summed from the rows above; the overall gain is the
original-to-final confirmation pairing. Note a user commit (`8acc845`, mock-data support)
landed on the optimization branch mid-run after the CP-1 baseline; tick references were
re-measured on integrated trees so every comparison stayed paired.
Correctness checks: build gate on every measurement; worker typechecks; exp-3 ran the
auth suite (111 tests pass). Attribution came from dist chunk/sourcemap analysis at CP-1.

Evidence quality / limits:

- Bound on every keep: `decide.mjs` absolute noise_threshold = 1,024 gzip bytes, 1 sample
  per side (stable mode; vite output for a fixed tree is deterministic, confirmed by the
  wrap-up re-measurement reproducing both snapshots byte-for-byte).
- Measurement hazard found and fixed in-run: experiment worktrees without `.env` files
  inline `VITE_SUPABASE_URL=undefined`, letting Rollup dead-code-eliminate
  `@supabase/supabase-js` and fabricate ~60 KB of phantom gain (exp-1 first sample,
  discarded and re-measured). All kept results were measured with `.env` present
  (verified via dist content checks).
- CSS bytes are a diagnostic only (not the primary metric): 213,259 -> 213,918 (+659,
  from exp-1 animation CSS). No behavior changes were intended; exp-3's one disclosed
  nuance is `accountType` reading the live prop instead of mount-time defaults.

## Verification (2026-12-10)

Re-checked during the documentation refresh: the "Remaining opportunity" above
still holds — `motion`, `react-hook-form`, and `@hookform/resolvers` are still
listed in `package.json` and still unimported in `src/`. `npm run build`
passes on the current tree (the 55 previously uncommitted files are now
committed at HEAD `8cdead1`); the maptiler chunk remains the largest item.
Figures above are the run's historical measurements, not re-measured.

## Remaining opportunity

- maptiler chunk is still the largest item: 1,305,678 raw bytes. Under this run's
  metric (total dist JS) only shrinking/replacing the SDK itself helps; lazy-loading
  already keeps it off the initial route. A future run could target initial-load bytes
  instead of total bytes.
- `package.json` still lists now-unused `motion`, `react-hook-form`, and
  `@hookform/resolvers` (outside this run's mutable scope). Removing them does not
  change bundle bytes (no imports remain) but trims install size.
- Exp-4's MapTilerView multi-marker refactor was bundle-neutral; it remains available
  as a maintainability change outside a size metric.

## Run accounting

- Experiments: 3 kept, 1 inconclusive (reverted), 0 degenerate, 0 deferred, 0 errors.
- Duration: Phase 3 started 2026-12-10T12:16Z; ~40 active minutes estimated across
  4 ticks (worker waits excluded). Caps: 4 iterations / 1 h active / 2 h wall — stop
  was max_iterations.
- Cost: no judge in this run; model spend was uncapped within iteration/hour limits
  (host-reported usage not itemized; treat whole-run cost as an unmeasured estimate).
