# Documentation Refresh Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rewrite all living project documentation so every claim matches the working tree as-is (HEAD `63de248` + 55 uncommitted files), dated 2026-12-10.

**Architecture:** One fact-base pass over the code first (routes, scripts, env vars, deps, structure, auth/mock/skeleton systems), then rewrite each doc from that verified fact base, then verify docs against the tree (grep existence checks + typecheck/test/build runs recorded in the docs).

**Tech Stack:** Markdown; verified against React 19 / TypeScript 5.8 / Vite 6.2 / Tailwind 4.1 / Supabase / MapTiler / Vitest / Playwright codebase.

**Spec:** `docs/superpowers/specs/2026-12-10-documentation-refresh-design.md`

## Global Constraints

- Source of truth is the working tree as-is, including its 55 uncommitted modified files and untracked `tw-candidates.json` / `tw-tokens.json`; the dirty-tree status is itself documented.
- No source-code changes. No commit unless the user asks after review.
- Historical docs `docs/superpowers/specs|plans/*` (except this refresh's own spec/plan) stay untouched; living docs link to them labeled historical.
- `AGENTS.md`: only project-specific factual claims change; Spartan workflow content stays.
- Every documented route, script, env var, and file path must exist in the working tree (grep-verified in Task 7).

## Review Focus

- A documented route that does not exist in `src/App.tsx` (e.g. the old `/roommate`) — reader follows a dead link.
- Env vars documented that the code never reads, or code-read vars undocumented (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_MAPTILER_API_KEY`) — setup fails.
- Feature described as working that is mock-only or unwired (mock-data flag, Supabase auth fallback) — reader trusts a fake flow.
- Dep/version claims that drift from `package.json` (e.g. `motion`, `react-hook-form` still installed despite bundle-size removals) — wrong install/migration guidance.
- Counts (pages, components, hooks, tests) that no longer match the tree — structure section becomes fiction again.

---

### Task 1: Fact base

**Files:**

- Read: `src/App.tsx`, `package.json`, `.env.example`, `vite.config.ts`, `playwright.config.ts`, `tsconfig.json`, `src/lib/**`, `src/pages/**`, `src/components/**`, `supabase/**`, `db/**`, `Documentations.md` (remaining sections), all of `docs/**`, `db/**/*.md`
- Produce: in-session fact list (no file output)

- [ ] **Step 1: Inventory routes, scripts, env vars, deps** from `src/App.tsx`, `package.json`, `.env.example`, `vite.config.ts`, `playwright.config.ts`. Expected: exhaustive list incl. `/landlord/profile/:name`, no `/roommate`, e2e scripts.
- [ ] **Step 2: Inventory structure** — pages, components (incl. `auth/`, `skeleton/`, `profile/`, `ui/`, `errors/`), hooks, lib (incl. `auth/*`, `api/*`, `mockData.ts`, `supabaseClient.ts`), tests (Vitest + Playwright locations).
- [ ] **Step 3: Characterize auth + data flow** — `src/lib/AuthContext.tsx` → `src/lib/auth/*` → Supabase; `MOCK_DATA_ENABLED` fallback in `src/lib/mockData.ts` and `src/lib/api/*`; `src/types/db.ts` vs `src/types.ts`.
- [ ] **Step 4: Run baseline checks** — `npm run typecheck`, `npm run test`, `npm run build`; record pass/fail + test count for Task 7. (Docs-only task: failures are documented, not fixed.)

### Task 2: Rewrite `README.md`

**Files:**

- Modify: `README.md`

- [ ] Replace feature list, quick start (all three env vars), routes table (from `src/App.tsx`), scripts table (incl. e2e), tech stack (from `package.json`), and project structure (from Task 1 inventory) with verified facts; date 2026-12-10; link `Documentations.md` and historical specs.

### Task 3: Rewrite `Documentations.md`

**Files:**

- Modify: `Documentations.md`

- [ ] Rewrite every section from the Task 1 fact base: overview, stack, architecture/ADRs, structure, routing, pages, components, hooks, contexts, API layer, mock data, types, styling, animation (CSS-based per bundle-size work; `motion` still a dependency — state precisely), maps, state, testing (Vitest + Playwright), config, env vars, build/scripts, known issues (incl. dirty tree), guidelines, troubleshooting. Version/date updated; historical specs/plans linked as history.

### Task 4: Verify/refresh `docs/` living docs

**Files:**

- Modify if stale: `docs/skeleton-system.md`, `docs/optimize/bundle-size-report.md`, `docs/testing/page-skeletons.tdd.md`

- [ ] Check each claim against `src/components/skeleton/*`, the bundle-size report's numbers/commits, and the TDD evidence report against current test files; fix stale claims, add 2026-12-10 verification note where unchanged-and-still-true.

### Task 5: Verify/refresh `db/` docs

**Files:**

- Modify if stale: `db/ERD.md`, `db/migrations/README.md`

- [ ] Check ERD/migration docs against `supabase/` and `db/migrations/*` and `src/types/db.ts`; fix drift; note which schema parts the app actually uses vs. planned.

### Task 6: `AGENTS.md` factual claims

**Files:**

- Modify if stale: `AGENTS.md`

- [ ] Scan for project-specific factual claims (stack, structure, commands); correct any that contradict Task 1 facts. Leave Spartan/workflow content untouched.

### Task 7: Verification pass

**Files:**

- Modify: status sections of `README.md` / `Documentations.md` with results

- [ ] Grep-check every documented route, script, env var, and file path exists in the working tree.
- [ ] Re-run `npm run typecheck`, `npm run test`, `npm run build`; record results + date in docs.
- [ ] `git diff --stat` review: only documentation files changed; no source files touched.
