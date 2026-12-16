# Contributing

## Prerequisites

- [Node.js](https://nodejs.org/) 22 and npm

## Setup

```bash
npm ci
cp .env.example .env.local   # then fill in your own values
```

See `README.md` (Environment setup) for what each variable is for.

## Commands

| Command             | Description                                |
| ------------------- | ------------------------------------------ |
| `npm run dev`       | Dev server on port 3002 (strict port)      |
| `npm run lint`      | ESLint + TypeScript check (`tsc --noEmit`) |
| `npm run typecheck` | TypeScript check only (`tsc --noEmit`)     |
| `npm test`          | Vitest suite (run once)                    |
| `npm run build`     | Production build to `dist/`                |
| `npm run preview`   | Preview the production build               |

## Tests

Tests use Vitest + Testing Library and live next to the code they cover
as colocated `*.test.ts` / `*.test.tsx` files. While iterating, run the
targeted file instead of the whole suite:

```bash
npm test -- src/lib/auth/returnTo.test.ts
```

Run the full `npm test` before opening a PR.

## Commits

Use `<type>: <description>` with one of:

`feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`, `ci`

Example: `fix: restore listing link after sign-in bounce`

## Branches and pull requests

- Work on a short-lived branch, one change per branch.
- Before opening a PR, run `npm run lint`, `npm test`, and `npm run build`
  and make sure they pass.

## Secrets

- Never commit `.env` files (`.env.local` is gitignored). Put real values
  only in your local `.env.local` / deployment environment.
- `.env.example` must contain placeholders only — never real keys.
- All `VITE_*` variables are shipped to the browser; keep secrets out of
  them. `PENSYVE_API_KEY` is server-only and must never be `VITE_`-prefixed.
