<div align="center">

![CITADEL logo](<public/citadel Logo.png>)

# CITADEL

**Accommodation & Roommate Finder Platform**

A web application helping users in Iligan City, Philippines find boarding
houses, apartments, bed spaces, and other long-term rentals, and connect
with landlords and potential roommates.

Built with React 19, TypeScript 5.8, Tailwind CSS 4.1, and Vite 6.2.
Data and authentication run on Supabase; maps use the MapTiler SDK.

[![React](https://img.shields.io/badge/React-19.0-61DAFB?style=flat-square&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-6.2-646CFF?style=flat-square&logo=vite)](https://vitejs.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.1-06B6D4?style=flat-square&logo=tailwindcss)](https://tailwindcss.com)
[![Vitest](https://img.shields.io/badge/Vitest-4.1-6E9F18?style=flat-square&logo=vitest)](https://vitest.dev)
[![Zod](https://img.shields.io/badge/Zod-4.4-3E6BCE?style=flat-square&logo=zod)](https://zod.dev)

</div>

---

## Current status (2026-12-10)

This documentation was rewritten against the working tree: HEAD
`8cdead1` ("Refactor code structure…", which committed the 55 previously
uncommitted files, 282 insertions / 282 deletions) plus the doc changes
in this refresh. At review time the tree was clean apart from those docs
and one pre-existing modified test file
(`src/components/skeleton/pageSkeletons.test.tsx`); the earlier untracked
`tw-*.json` files no longer exist.

Verified on this tree:

| Check               | Result (2026-12-10)                                        |
| ------------------- | ---------------------------------------------------------- |
| `npm run typecheck` | PASS (0 errors)                                            |
| `npm test`          | PASS — 179/179 tests, 25 test files                        |
| `npm run build`     | PASS — built in ~54s                                       |
| `npm run lint`      | Not part of the verification run; run it before committing |

Recent landed work (see `git log`):

- Bundle-size optimization run: 705,851 → 627,309 gzip bytes
  (`docs/optimize/bundle-size-report.md`) — `motion` replaced with CSS
  animations in onboarding steps, named `@maptiler/sdk` imports,
  `react-hook-form` removed from the auth modal (still listed in
  `package.json`, but no longer imported).
- Phased tenant/landlord registration (`src/components/auth/*`,
  step validation) and a landlord mode toggle + registration flow.
- Adaptive skeleton system for Home, Maps, and Profile pages
  (`src/components/skeleton/*`, `docs/skeleton-system.md`).
- Dev-only mock-data mode (`?mock=1`, see below).
- Supabase-backed listings, auth, and roommate directory
  (`src/lib/api/*`, `src/lib/auth/*`, `supabase/migrations/*`).

Full technical documentation: [`Documentations.md`](Documentations.md).
Historical design specs/plans live in `docs/superpowers/specs/` and
`docs/superpowers/plans/` and are **not** kept up to date.

---

## Features

### For renters

- **Browse listings** — home-page carousels, category pages, and text
  search with category tabs (price/rating bounds exist in the filter
  hook/API but no UI currently sets them).
- **Listing detail** — photo gallery with full-screen carousel, host
  card, landlord phone/social contact, an inline map with a full-screen
  expansion, and reviews. Caveats: the API currently hardcodes
  `amenities: []` and never sets `preContractualDoc`, and the
  6-dimension `ReviewBreakdown` component exists but is not rendered —
  detail pages show whatever the API mapping provides.
- **Interactive maps** — split-panel map view (`/maps`) with listing
  markers, popups, and fly-to animation (MapTiler is lazy-loaded with
  the Maps route chunk).
- **Contact landlords** — phone and social links on the listing page
  (there is no email link; only the phone number is auth-gated, socials
  are plain links).
- **Rate stays** — `/to-rate` submits tenant reviews. The "anonymous"
  toggle only changes local display state — the insert still writes
  your `reviewer_id` and bylines resolve from your profile, so anonymity
  is not persisted or enforced today.

### For landlords

- **Listing management** — create/edit listings (`/manage-listings`,
  `/landlord/properties`) with an interactive MapTiler location picker,
  custom categories, and image uploads to Supabase Storage
  (`property-images` bucket). Note: the create form's pre-contractual
  PDF upload is currently discarded (“no DB column yet, so they are not
  persisted” — `CreateListingModal.tsx`).
- **Tenant management** — `/landlord/tenants` with room-filter chips and
  a Paid/Unpaid toggle (both currently local UI state seeded from
  bookings data, not persisted writes for the toggle).
- **Reviews** — `/landlord/reviews` across all properties.
- **Landlord profile** — public profile at `/landlord/profile/:name`
  (avatar, name, verification badge, joined date). Social links appear
  on the listing-detail host card, not on this page.
- **Landlord mode** — toggle + dedicated signup flow; landlord accounts
  carry a `verification_status` (pending/approved/rejected) in the DB.

### For everyone

- **Accounts** — Supabase email auth (sign up / sign in / sign out) with
  tenant↔landlord modes, plus a 5-step onboarding wizard (identity →
  occupation → ID verification & documents → review → done).
- **Roommate directory (unwired)** — roommate cards/modals
  (`RoommateCard`, `RoommateModal`, `RoommateHero`, `CreatePostModal`)
  and the Supabase-backed `src/lib/api/roommates.ts` exist, but the API
  has **zero callers** and no routed finder page. The one rendered
  `RoommateCard` (Profile) is fed by `savedRoommates`, initialized to
  `[]` with no setter, so that section is permanently empty today.
- **Dark/light mode**, responsive layout with mobile bottom navigation,
  toast notifications, announcements overlay, error boundaries, and the
  adaptive skeleton loading system.
- **Dev mock mode** — in development only, append `?mock=1` to fill
  empty/error listing results with built-in mock data
  (`src/lib/mockData.ts`); turn it off with `?mock=0` or the on-screen
  "Mock ON · tap to off" badge. Never enabled in production builds.

---

## Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- npm
- A [Supabase](https://supabase.com/) project (URL + anon key) — listings
  and auth read from it; without it the app presents as signed out and
  listing queries error
- A [MapTiler](https://www.maptiler.com/) API key (for maps)

### Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd CITADEL
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up environment variables**

   Create a `.env.local` file in the root directory (see `.env.example`):

   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   VITE_MAPTILER_API_KEY=your-maptiler-key
   ```

4. **Run the development server**

   ```bash
   npm run dev
   ```

5. **Open your browser**

   Navigate to `http://localhost:3002`

Optional: apply the database schema with the Supabase CLI —
migrations live in `supabase/migrations/` (`npm` scripts do not wrap
this; see `db/migrations/README.md`).

---

## Pages & Routes

Routes are defined in `src/App.tsx` (HashRouter, lazy-loaded pages):

| Route                     | Description                                                                                 |
| ------------------------- | ------------------------------------------------------------------------------------------- |
| `/`                       | Home page with search, categories, and featured listing carousels                           |
| `/listing/:id`            | Detailed view of a specific property with photo gallery, reviews, map, and landlord contact |
| `/category/:categoryId`   | Browse listings filtered by category                                                        |
| `/maps`                   | Split-panel map view with sidebar listing cards and MapTiler map                            |
| `/profile`                | User profile with stats, settings, landlord mode, and reserved/roommate sections            |
| `/manage-listings`        | Host dashboard for managing your properties                                                 |
| `/landlord/properties`    | Landlord properties table (occupancy, status)                                               |
| `/landlord/tenants`       | Landlord tenant management                                                                  |
| `/landlord/reviews`       | Landlord reviews across properties                                                          |
| `/landlord/profile/:name` | Public landlord profile page                                                                |
| `/to-rate`                | Pending reviews/ratings submission                                                          |
| `/terms`                  | Terms of Service page                                                                       |
| `/privacy`                | Privacy Policy page                                                                         |

Notes:

- There is no `/roommate` route. Roommate components and the roommates
  API exist (used from Profile), but no finder page is routed.
- `src/pages/auth/LoginPage.tsx` exists and is unit-tested but is **not
  routed** in `src/App.tsx`; sign-in currently happens through the auth
  modals.
- There is no formal route-guard system; pages check auth state
  (`useAuth`) and redirect or prompt as needed.

---

## Available Scripts

| Command                   | Description                                                                                                             |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`             | Start development server on port 3002                                                                                   |
| `npm run build`           | Build for production (`dist/`)                                                                                          |
| `npm run preview`         | Preview production build locally                                                                                        |
| `npm test`                | Run the Vitest suite (179 tests, 25 files)                                                                              |
| `npm run test:watch`      | Run Vitest in watch mode                                                                                                |
| `npm run test:e2e`        | Run Playwright e2e tests (config in `playwright.config.ts`; note: no spec files under `tests/e2e/` in the current tree) |
| `npm run test:e2e:headed` | Playwright with a headed browser                                                                                        |
| `npm run test:e2e:debug`  | Playwright debug mode                                                                                                   |
| `npm run lint`            | Run ESLint and TypeScript checks                                                                                        |
| `npm run lint:eslint`     | Run only ESLint                                                                                                         |
| `npm run typecheck`       | Run TypeScript type checking                                                                                            |
| `npm run format`          | Format code with Prettier                                                                                               |
| `npm run clean`           | Remove build artifacts                                                                                                  |

Vitest is configured in `vite.config.ts` (jsdom, `src/test/setup.ts`,
scoped to `src/**/*.{test,spec}.*`).

---

## Tech Stack

### Frontend

- **React 19** (`react`, `react-dom` ^19.0.1)
- **React Router DOM 7** (`react-router-dom` ^7.14.2) — HashRouter
- **TypeScript 5.8** (`typescript` ~5.8.2)
- **Zod 4.4** (`zod` ^4.4.3) — schema validation
- **Supabase JS** (`@supabase/supabase-js` ^2.120.0) — auth, database, storage
- **MapTiler SDK 4.0** (`@maptiler/sdk` ^4.0.1) — maps and geolocation
- **Lucide React** (`lucide-react` ^0.546.0) — icons
- **clsx + tailwind-merge** — conditional class names (`src/lib/utils.ts`)

### Styling

- **Tailwind CSS 4.1** via `@tailwindcss/vite` (CSS-first config in
  `src/index.css`)

### Build & tooling

- **Vite 6.2**, **ESLint 9**, **Prettier 3.8**

### Testing

- **Vitest 4.1** + React Testing Library 16 + jsdom 29
- **Playwright** (`@playwright/test` ^1.61.1) — configured, no specs yet

### Notable dependencies

- `motion`, `react-hook-form`, and `@hookform/resolvers` are still listed
  in `package.json` but are **no longer imported** after the bundle-size
  run (see `docs/optimize/bundle-size-report.md`). They do not affect the
  bundle; removing them is cleanup that has not happened yet.

---

## Project Structure

Counts as of 2026-12-10 (working tree):

```text
CITADEL/
├── public/                        # Static assets (bg images, logo)
├── src/
│   ├── components/                # 70 .tsx components (excl. tests)
│   │   ├── auth/                  # Auth modal family: AuthModal, AuthFormControls,
│   │   │                          #   ModeToggle, LandlordModeToggle, RequireAuth,
│   │   │                          #   ReturnToHandler, SwitchAccountDialog
│   │   ├── skeleton/              # Adaptive skeletons: AutoSkeleton, primitives,
│   │   │                          #   Home/Maps/Profile/Listing page skeletons
│   │   ├── ui/                    # Modal, FocusTrap, ErrorScreen
│   │   ├── errors/                # ErrorBoundary
│   │   ├── profile/               # EditProfileModal
│   │   └── *.tsx                  # Feature components (Navbar, Hero, ListingCard,
│   │                              #   CreateListingModal, OnboardingFlow, Toast, …)
│   ├── pages/                     # 14 .tsx pages (13 routed + auth/LoginPage, unrouted)
│   │   └── auth/                  # LoginPage (+ test)
│   ├── hooks/                     # 8 hooks (useListings, useListing, useFocusTrap, …)
│   ├── lib/
│   │   ├── api/                   # Supabase-backed API: listings.ts, roommates.ts
│   │   ├── auth/                  # Auth service layer: service, supabaseAuth,
│   │   │                          #   schemas, storage, errors, returnTo, AuthContext
│   │   ├── AuthContext.tsx        # Legacy root auth provider used by App.tsx
│   │   ├── LandlordContext.tsx    # Landlord-mode toggle state
│   │   ├── ThemeContext.tsx       # Dark/light theme
│   │   ├── mockData.ts            # Dev-only mock listings/profile/tenants
│   │   ├── supabaseClient.ts      # Supabase client singleton + storage helpers
│   │   ├── constants.ts, toastConfig.ts, utils.ts (coordsForListing lives in constants.ts)
│   ├── types.ts                   # UI types (Listing, Roommate, Review, …)
│   ├── types/db.ts                # Database row types (mirror of SQL schema)
│   ├── test/setup.ts              # Vitest setup (jest-dom matchers)
│   ├── App.tsx                    # Root component: providers + routes
│   ├── main.tsx                   # Application entry point
│   └── index.css                  # Tailwind v4 theme + global styles
├── supabase/
│   └── migrations/                # 7 SQL migrations (schema, RLS/storage, seed, …)
├── db/
│   ├── ERD.md                     # Entity-relationship diagram (mermaid)
│   └── migrations/README.md       # Migration history/notes
├── docs/
│   ├── skeleton-system.md         # Skeleton architecture & trade-offs
│   ├── optimize/                  # Bundle-size run report
│   ├── testing/                   # TDD evidence reports
│   └── superpowers/               # Historical specs & plans (dated, not maintained)
├── tests/e2e/                     # Referenced by playwright.config.ts (no specs yet)
├── index.html                     # HTML template
├── package.json                   # Dependencies and scripts
├── tsconfig.json                  # TypeScript configuration
├── vite.config.ts                 # Vite + Vitest configuration
├── eslint.config.js               # ESLint configuration
└── (no tailwind.config file — Tailwind v4 theme lives in src/index.css)
```

---

## Documentation map

| Doc                                                  | What it covers                                      | Maintained?                |
| ---------------------------------------------------- | --------------------------------------------------- | -------------------------- |
| `README.md` (this file)                              | Overview, quick start, routes, scripts, structure   | Yes — updated 2026-12-10   |
| `Documentations.md`                                  | Comprehensive technical reference                   | Yes — updated 2026-12-10   |
| `docs/skeleton-system.md`                            | Adaptive skeleton architecture                      | Yes                        |
| `docs/optimize/bundle-size-report.md`                | Bundle-size optimization run (2026-12-10)           | Run report                 |
| `docs/testing/page-skeletons.tdd.md`                 | TDD evidence for page skeletons                     | Evidence record            |
| `db/ERD.md`, `db/migrations/README.md`               | Database schema & migration history                 | Yes                        |
| `docs/superpowers/specs/`, `docs/superpowers/plans/` | Past feature designs/plans (auth, landlord mode, …) | Historical only            |
| `AGENTS.md`                                          | AI-agent workflow instructions (Spartan)            | Workflow content unchanged |

---

## Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

Follow the [Conventional Commits](https://www.conventional_commits.org/) specification for commit messages:

```text
feat:     New feature
fix:      Bug fix
docs:     Documentation changes
style:    Code style changes (formatting, etc.)
refactor: Code refactoring
test:     Adding or updating tests
chore:    Maintenance tasks
```

Before submitting, run `npm run typecheck`, `npm test`, and
`npm run build` — all three passed on the 2026-12-10 tree.

---

## License

No `LICENSE` file is present in the tree as of 2026-12-10 (the previous
README linked one that does not exist). Add one before publishing.

---

_Last Updated: December 10, 2026 (working tree at HEAD `8cdead1` — see Current status)_
