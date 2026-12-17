# CITADEL

**Accommodation & Roommate Finder Platform — Iligan City, Philippines**

Citadel helps people in Iligan City find long-term rentals (boarding
houses, apartments, bed spaces, dormitories, studios) and connect with
landlords and potential roommates. Tenants browse and map listings,
contact landlords, and rate stays; landlords publish listings and manage
tenants and reviews.

Full technical reference: [`Documentations.md`](Documentations.md).

## Features

**For renters**

- Browse and search listings (home carousels, category pages, text
  search) and open a listing detail page with photo gallery, host card,
  landlord contact, inline/full-screen map, and reviews.
- Split-panel map view (`/maps`) with listing markers, popups, and
  fly-to animation.
- Rate a stay (`/to-rate`); dark/light mode; toasts and announcements.

**For landlords**

- Create/edit listings with a MapTiler location picker, custom
  categories, and image uploads to Supabase Storage
  (`property-images` bucket).
- Manage properties, tenants, and reviews; public landlord profile page.

**For everyone**

- Supabase email auth with tenant/landlord modes and a 5-step onboarding
  wizard (identity → occupation → ID/document verification → review →
  done).
- Adaptive skeleton loading, error boundaries, responsive layout with
  mobile bottom navigation.
- Dev-only mock mode: append `?mock=1` in development to preview
  listings without a configured backend (never enabled in production).

Known limitations (see `Documentations.md` §22): there is no `/roommate`
finder route yet — roommate cards/modals and the roommates API exist but
are not wired to a routed page; two auth implementations coexist (legacy
root provider and the newer `src/lib/auth/*` service layer); Playwright
e2e is configured but has no spec files yet.

## Tech stack

| Area             | Technology                                                                                          |
| ---------------- | --------------------------------------------------------------------------------------------------- |
| UI               | React 19, React Router 7 (BrowserRouter, lazy-loaded pages)                                            |
| Language / build | TypeScript 5.8, Vite 6.2                                                                            |
| Styling          | Tailwind CSS 4 (CSS-first config in `src/index.css`), lucide-react icons, `clsx` + `tailwind-merge` |
| Backend services | Supabase (Auth, Postgres, Storage) via `@supabase/supabase-js`                                      |
| Maps             | MapTiler SDK (`@maptiler/sdk`)                                                                      |
| Validation       | Zod                                                                                                 |
| Tests            | Vitest + Testing Library (jsdom); Playwright (tests/e2e)                             |
| Tooling          | ESLint 9, Prettier                                                                                  |

## Prerequisites

- [Node.js](https://nodejs.org/) 22 (LTS), and npm
- A [Supabase](https://supabase.com/) project (project URL + anon key)
- A [MapTiler](https://www.maptiler.com/) API key (for maps)

## Environment setup

Copy the example file and fill in your values:

```bash
cp .env.example .env.local
```

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_MAPTILER_API_KEY=your-maptiler-key
VITE_SENTRY_DSN=
PENSYVE_API_KEY=
```

| Variable                 | Required                | Notes                                                                                                                                                                                              |
| ------------------------ | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_SUPABASE_URL`      | Yes, for real data/auth | Without it the app shows as signed out and listing queries error (dev `?mock=1` still works).                                                                                                      |
| `VITE_SUPABASE_ANON_KEY` | Yes, for real data/auth | Anon (public) key — protected by Row Level Security.                                                                                                                                               |
| `VITE_MAPTILER_API_KEY`  | Yes, for maps           | **User action:** restrict the key by domain in the MapTiler dashboard (only your deployed/dev domains) — `VITE_*` keys are shipped to the browser, so an unrestricted key can be abused by anyone. |
| `PENSYVE_API_KEY`        | Server-only             | Backend/edge-function secret only. **Never** prefix it with `VITE_` — Vite would inline it into the client bundle. Keep it out of the Git repository (`.env.local` only, server environment).      |

All `VITE_*` variables are exposed to the browser — never put secrets in
them. Database schema: apply the migrations in `supabase/migrations/`
with the Supabase CLI (history in `db/migrations/README.md`).

## Quick start

```bash
npm install
cp .env.example .env.local   # then edit .env.local
npm run dev                  # http://localhost:3002
```

## Scripts

| Command               | Description                                                           |
| --------------------- | --------------------------------------------------------------------- |
| `npm run dev`         | Dev server on port 3002 (strict port)                                 |
| `npm run dev:detached` | Dev server detached via supervisor (cross-platform `scripts/dev.mjs`) |
| `npm run dev:stop`     | Stop the detached dev server                                           |
| `npm run dev:status`   | Show supervisor/vite/http status                                       |
| `npm run build`       | Production build to `dist/`                                           |
| `npm run preview`     | Preview the production build                                          |
| `npm test`            | Vitest suite                                                          |
| `npm run test:watch`  | Vitest in watch mode                                                  |
| `npm run test:e2e`    | Playwright e2e (tests/e2e/consistency.spec.ts)                     |
| `npm run test:e2e:headed` | Playwright e2e in headed browser                                  |
| `npm run test:e2e:debug`  | Playwright e2e in debug mode                                        |
| `npm run typecheck`   | TypeScript check (`tsc --noEmit`)                                     |
| `npm run lint`        | ESLint + typecheck                                                    |
| `npm run lint:eslint` | ESLint only                                                           |
| `npm run format`      | Prettier on `src/`                                                    |
| `npm run clean`       | Remove `dist/` (cross-platform Node `rmSync`) |

Before submitting changes, run `npm run typecheck`, `npm test`, and
`npm run build`.

## Deploy

Citadel deploys as a static Vite SPA on Vercel. [`vercel.json`](vercel.json)
already provides the SPA rewrite (`/(.*)` → `/index.html`) that
BrowserRouter deep links such as `/listing/:id` depend on, sets security
headers (CSP, `X-Content-Type-Options`, `X-Frame-Options`,
`Referrer-Policy`, `Permissions-Policy`, HSTS) on all routes, and applies
long-lived immutable caching to hashed `/assets/` files.

1. Import the repository in Vercel (Vite defaults: build `npm run build`,
   output `dist/` — matching the `build`/`preview` scripts in
   `package.json`).
2. Set the environment variables in the Vercel dashboard:
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and
   `VITE_MAPTILER_API_KEY` are required; `VITE_SENTRY_DSN` is optional
   (leave it unset/empty to disable Sentry). `VITE_*` values are inlined
   at build time, so redeploy after changing them. Never add
   `PENSYVE_API_KEY` to the frontend environment, and never prefix it
   with `VITE_` — it is a server-only secret (see Environment setup).
3. Restrict the MapTiler key by domain in the MapTiler dashboard to your
   deployed origin (and `localhost` for development) — the key ships to
   the browser.
4. In the Supabase Auth URL configuration, allowlist
   `<your-origin>/auth/reset-password` (production origin, plus
   `http://localhost:3002/auth/reset-password` for local development) so
   password-reset emails return to the reset page.

## Routes

Routes are defined in `src/App.tsx` (BrowserRouter, lazy-loaded pages):
`/` home, `/listing/:id`, `/category/:categoryId`, `/maps`, `/profile`,
`/manage-listings`, `/landlord/properties`, `/landlord/tenants`,
`/landlord/reviews`, `/landlord/profile/:name`, `/to-rate`, `/terms`,
`/privacy`, `/auth/forgot-password`, `/landlord/forgot-password`,
`/auth/reset-password`. Unknown paths redirect to `/`. There is no
`/roommate` route (see limitations above).

## Project structure

```text
src/
├── components/   # UI components (auth/, skeleton/, ui/, errors/, profile/)
├── pages/        # Route pages (+ pages/auth/, pages/profile/, pages/listing-detail/, pages/maps/)
├── hooks/        # Data-fetching and UI hooks
├── lib/
│   ├── api/      # Supabase-backed APIs (listings, roommates)
│   ├── auth/     # Auth service layer (service, schemas, storage, errors)
│   ├── AuthContext.tsx        # Legacy root auth provider used by App.tsx
│   ├── errorReporting.ts      # reportError/reportWarning + citadel:error event
│   ├── mockData.ts            # Dev-only mock data (?mock=1)
│   └── supabaseClient.ts      # Supabase client singleton + storage helpers
├── types.ts      # UI types (Listing, Roommate, Review, …)
├── types/db.ts   # Database row types mirroring the SQL schema
├── App.tsx       # Providers + routes
├── main.tsx
└── index.css     # Tailwind CSS v4 theme + global styles
supabase/migrations/  # SQL schema, RLS/storage policies, seed
db/                   # ERD + migration history notes
docs/                 # Skeleton system, bundle report, TDD evidence, historical specs
tests/e2e/            # Playwright specs (consistency: overflow/back-button layout)
```

## Documentation

- [`Documentations.md`](Documentations.md) — comprehensive technical
  reference (architecture, data layer, known issues).
- `docs/skeleton-system.md` — adaptive skeleton architecture.
- `docs/superpowers/` — historical specs/plans (dated records, not
  maintained).

## License

MIT — see [`LICENSE`](LICENSE).
