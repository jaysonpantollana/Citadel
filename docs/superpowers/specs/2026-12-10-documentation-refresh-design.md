# Documentation Refresh — Design

Date: 2026-12-10
Status: Approved

## Intent

Bring all living project documentation up to the current status so a reader
(new contributor or returning maintainer) can trust it. The existing docs
(`README.md`, `Documentations.md`) are dated 2026-07-16 and describe an
older application (no Supabase auth layer, a `/roommate` route that no
longer exists, `src/mocks/` that no longer exists).

## Source of truth

The working tree as-is: committed HEAD `63de248` plus the 55 uncommitted
modified files. Every factual claim in the rewritten docs (routes, scripts,
env vars, dependencies, file structure, feature behavior) is verified
against the code in this tree — `src/`, `package.json`, `.env.example`,
`vite.config.ts`, `playwright.config.ts`, `supabase/`, `db/` — not against
the old docs. The dirty-tree status itself is recorded in the docs.

## Approach (chosen)

Full audit + rewrite of the living docs:

- `README.md`
- `Documentations.md`
- `docs/skeleton-system.md` (verify/refresh)
- `docs/optimize/bundle-size-report.md` (verify/refresh)
- `docs/testing/page-skeletons.tdd.md` (verify/refresh)
- `db/ERD.md`, `db/migrations/README.md` (verify against `supabase/`/`db/`)
- `AGENTS.md` — only where it makes project-specific factual claims; its
  Spartan workflow content stays.

Rejected: minimal patch (dates/badges only — leaves wrong routes/structure);
freezing `Documentations.md` as an archive (user wants all documentation
current).

## Historical docs

`docs/superpowers/specs|plans/*` stay untouched as dated history. The
living docs link to them and label them historical.

## Facts the rewrite must capture

- Supabase auth layer (`src/lib/auth/*`, `src/lib/supabaseClient.ts`,
  `src/lib/AuthContext.tsx` wraps it) and `VITE_SUPABASE_*` env vars.
- Mock-data flag (`src/lib/mockData.ts`, `MOCK_DATA_ENABLED` / `MOCK_FLAG_KEY`,
  "Mock ON · tap to off" button in `App.tsx`).
- Routes as in `src/App.tsx` — no `/roommate`; includes
  `/landlord/profile/:name`.
- `src/components/auth/*` (new auth modal family), `src/components/skeleton/*`
  (adaptive skeleton system), `src/pages/auth/LoginPage.tsx`.
- Playwright e2e scripts (`test:e2e*`) alongside Vitest.
- Bundle-size results (705,851 → 627,309 gzip bytes) and the optimizations
  behind them.
- Working-tree status: 55 modified files + untracked `tw-candidates.json`,
  `tw-tokens.json` at time of writing.

## Verification

- Grep-check that every documented route, script, env var, and file path
  exists in the working tree.
- Run `npm run typecheck`, `npm run test`, `npm run build` once; record the
  results in the docs' status section. Docs dated 2026-12-10.

## Out of scope

- No source-code changes. No commit (unless the user asks).
- The 55 modified source files and untracked `tw-*.json` files are
  documented as-is, not cleaned up.
