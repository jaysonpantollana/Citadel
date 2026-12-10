# CITADEL — Comprehensive Project Documentation

**Accommodation & Roommate Finder Platform for Iligan City, Philippines**

> Last Updated: 2026-12-10
> Status: rewritten against the working tree at HEAD `8cdead1`
> (“Refactor code structure…”, which committed the 55 previously
> uncommitted files, 282+/282−). Verified 2026-12-10: `npm run
typecheck` PASS, `npm test` PASS (179/179, 25 files),
> `npm run build` PASS. Tree clean apart from this doc refresh and one
> pre-existing modified test file.
> package.json version: `0.0.0` (no release versioning in use)

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [Architecture](#3-architecture)
4. [Project Structure](#4-project-structure)
5. [Routing](#5-routing)
6. [Pages](#6-pages)
7. [Components](#7-components)
8. [Custom Hooks](#8-custom-hooks)
9. [Context Providers & Auth](#9-context-providers--auth)
10. [API & Data Layer](#10-api--data-layer)
11. [Mock Data (dev only)](#11-mock-data-dev-only)
12. [TypeScript Types](#12-typescript-types)
13. [Styling & Design System](#13-styling--design-system)
14. [Animation](#14-animation)
15. [Map Integration](#15-map-integration)
16. [State Management](#16-state-management)
17. [Database](#17-database)
18. [Testing](#18-testing)
19. [Configuration Files](#19-configuration-files)
20. [Environment Variables](#20-environment-variables)
21. [Build & Scripts](#21-build--scripts)
22. [Known Issues & Technical Debt](#22-known-issues--technical-debt)
23. [Development Guidelines](#23-development-guidelines)
24. [Troubleshooting](#24-troubleshooting)

---

## 1. Project Overview

**CITADEL** helps users in Iligan City, Philippines find long-term rentals
(boarding houses, apartments, bed spaces, dormitories, studios) and
connect with landlords and potential roommates.

Roles:

- **Tenants/renters** — browse/filter listings, view details and maps,
  contact landlords, rate stays, manage a profile.
- **Landlords/hosts** — publish and manage listings, manage tenants and
  reviews, maintain a public landlord profile. Landlord accounts carry a
  DB-side `verification_status` (`pending` / `approved` / `rejected`) —
  recorded and typed, but **not enforced by any consumer today** (§22).
- **Admins** exist in the DB schema (`user_role` / `account_type`) but
  have no dedicated UI surface in the current app.

### Key features (as built today)

- Supabase-backed listings (`property_cards` view → `Listing` shape),
  auth, roommate directory (`public_profiles`, role = tenant), and image
  storage (`property-images` bucket).
- 13 routed pages (see §5–6). There is **no `/roommate` page**; roommate
  cards/modals and the roommates API exist and are used from Profile.
- 5-step onboarding wizard (identity → occupation → ID/document
  verification → review → finish).
- Phased tenant/landlord registration with a mode toggle in the auth
  modal family (`src/components/auth/*`).
- Adaptive skeleton loading (`src/components/skeleton/*`) — see
  `docs/skeleton-system.md`.
- Dark/light mode, toasts, announcements overlay, error boundaries,
  landlord dashboard (properties/tenants/reviews), public landlord
  profiles. Roommate UI components and the roommates API exist but are
  **unwired** — zero API callers, no routed page (§22).
- Dev-only mock mode (`?mock=1`) that fills empty/error listing results
  with built-in mock data; never active in production builds (§11).

### Data strategy

Supabase-first, with a dev-only mock fallback for listings:

- `src/lib/api/listings.ts` reads Supabase (`property_cards`); no local
  seed data fallback. If Supabase is unconfigured/unreachable, queries
  error and pages show error/empty states — **unless** mock mode is on.
- `src/hooks/useListings.ts` substitutes mock listings when
  `MOCK_DATA_ENABLED` and the result is empty or errored.
- Auth: two coexisting implementations (§9) — a legacy root provider
  (`src/lib/AuthContext.tsx`, used by `App.tsx`) and a newer service
  layer (`src/lib/auth/*`) used by the `components/auth/*` family and
  wrapped locally in `Profile.tsx`. Migration between them is in
  progress; treat the duplication as known debt (§22).

---

## 2. Tech Stack

Versions are the ranges in `package.json` (2026-12-10).

### Core

| Technology       | Version | Purpose                               |
| ---------------- | ------- | ------------------------------------- |
| React            | ^19.0.1 | UI framework                          |
| React DOM        | ^19.0.1 | DOM renderer                          |
| React Router DOM | ^7.14.2 | HashRouter routing                    |
| TypeScript       | ~5.8.2  | Static typing                         |
| Vite             | ^6.2.3  | Build tool / dev server / Vitest host |

### Data & services

| Technology            | Version  | Purpose                 |
| --------------------- | -------- | ----------------------- |
| @supabase/supabase-js | ^2.120.0 | Auth, Postgres, Storage |
| @maptiler/sdk         | ^4.0.1   | Interactive maps        |

### UI & validation

| Technology     | Version                               | Purpose                                  |
| -------------- | ------------------------------------- | ---------------------------------------- |
| Tailwind CSS   | ^4.1.14 (`@tailwindcss/vite` ^4.1.14) | Utility-first styling (CSS-first config) |
| lucide-react   | ^0.546.0                              | Icons                                    |
| clsx           | ^2.1.1                                | Conditional classes                      |
| tailwind-merge | ^3.5.0                                | Tailwind class merging (`cn`)            |
| zod            | ^4.4.3                                | Schemas (auth, tenant/listings)          |

### Tooling & tests

| Technology                  | Version | Purpose                                |
| --------------------------- | ------- | -------------------------------------- |
| Vitest                      | ^4.1.9  | Unit/component tests (jsdom)           |
| @testing-library/react      | ^16.3.2 | Component testing                      |
| @testing-library/jest-dom   | ^6.9.1  | DOM matchers                           |
| @testing-library/user-event | ^14.6.1 | Interaction simulation                 |
| jsdom                       | ^29.1.1 | Test DOM                               |
| @playwright/test            | ^1.61.1 | E2E (configured; no specs in tree yet) |
| ESLint                      | ^9.39.4 | Linting                                |
| Prettier                    | ^3.8.3  | Formatting                             |

### Dependencies still listed but no longer imported

After the 2026-12-10 bundle-size run (`docs/optimize/bundle-size-report.md`:
705,851 → 627,309 gzip bytes):

- `motion` (^12.23.24) — replaced by CSS animations in the onboarding
  steps that used it; no imports remain (the Vite `motion` chunk rule is
  now inert). Still in `package.json`.
- `react-hook-form` (^7.92.0) and `@hookform/resolvers` (^7.0.10) —
  removed from `AuthModal` (now `useState` + Zod); still in `package.json`.
- `recharts` is **not** a dependency anymore (older docs claimed it was;
  do not re-add based on them).

Removing these three from `package.json` is pending cleanup; it does not
change bundle size since nothing imports them.

---

## 3. Architecture

```
┌──────────────────────────────────────────────┐
│ Presentation  Pages, components, modals      │
├──────────────────────────────────────────────┤
│ Context       Theme · Auth (×2) · Landlord · │
│               Toast                          │
├──────────────────────────────────────────────┤
│ Hooks         Data fetching, filters, focus  │
├──────────────────────────────────────────────┤
│ Service       lib/api (Supabase) · lib/auth  │
├──────────────────────────────────────────────┤
│ Data          Supabase (Postgres/Storage/    │
│               Auth) · dev mock fallback      │
└──────────────────────────────────────────────┘
```

### Architectural Decision Records (as recorded in code)

| ADR     | Decision                      | Notes                                                                                                                                      |
| ------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| ADR-001 | HashRouter over BrowserRouter | Static hosting without URL rewriting                                                                                                       |
| ADR-002 | formerly "mock-first"         | **Superseded**: Supabase-backed now; mocks are dev-only (§11)                                                                              |
| ADR-003 | Context API over Redux        | Global concerns only: theme, auth, landlord, toast                                                                                         |
| ADR-005 | Vite `@` alias                | `vite.config.ts` maps `@` → `src/` (header comments in older files say "project root" — stale comments); `tsconfig` maps `@/*` → `./src/*` |

(There is no ADR-004 in the tree.)

### Data flow (verified)

- **Listing search**: `Home` → `useListings({search, category})` →
  `getListings()` → Supabase `property_cards` → `cardToListing()` mapping
  → `Listing[]`. In dev mock mode, empty/error results swap in
  `filterMockListings()`.
- **Auth (root)**: `AuthModal` (`src/components/AuthModal.tsx`) →
  `useAuth()` from `src/lib/AuthContext.tsx` → Supabase
  `signInWithPassword` / `signUp` / `signOut`.
- **Auth (service family)**: `src/components/auth/*` +
  `src/pages/auth/LoginPage.tsx` → `useAuth()` from
  `src/lib/auth/AuthContext.tsx` → `createAuthService()` →
  `src/lib/auth/supabaseAuth.ts`.
- **Roommates**: `getRoommates()` → Supabase `public_profiles`
  (`role = tenant`) — **with zero callers in `src/` today** (dead code).
  Schema-absent fields are not faked with real data, but are also not
  simply empty: `age: 0`, `gender: "Other"`, and the caller's
  `university` param is echoed onto every row.
- **Booking/contact**: UI actions end in toasts or `notifications`
  inserts (`createRoommateRequest`); there is no payment/booking backend
  flow in the app today.
- **Maps**: `Maps.tsx` imports `{ Map, Marker, Popup, MapStyle, config }`
  from `@maptiler/sdk` directly and builds its map inline — it does
  **not** use the `MapTilerView` component (only a stale header comment
  mentions it). `MapTilerView` is used by `ListingDetail` instead.
  Markers come from `coordsForListing` (`src/lib/constants.ts`, with an
  Iligan-area fallback). There is no map preloader singleton in the
  current tree (older docs described one).

### Provider hierarchy (`src/App.tsx`)

```tsx
<ThemeProvider>
  <AuthProvider>
    {" "}
    {/* src/lib/AuthContext.tsx (legacy root) */}
    <LandlordProvider>
      <ToastProvider>
        <HashRouter>
          <ErrorBoundary fallback={<PageError />}>
            <Suspense fallback={null}>
              <Routes>…</Routes>
            </Suspense>
          </ErrorBoundary>
        </HashRouter>
      </ToastProvider>
    </LandlordProvider>
  </AuthProvider>
</ThemeProvider>
```

`Profile.tsx` additionally wraps part of its tree in the newer
`src/lib/auth/AuthContext.tsx` provider (`LandlordAuthProvider`).

---

## 4. Project Structure

Counts verified 2026-12-10: 14 page `.tsx` (13 routed + unrouted
`LoginPage`), 70 component `.tsx` excluding tests, 8 hooks, 25 test
files (179 tests).

```text
CITADEL/
├── public/                          # Static assets (bg_*.png/webp, logo only — no screenshot asset; index.html's /homepage-screenshot.webp reference does not resolve)
├── src/
│   ├── components/                  # 47 root-level .tsx + tenantSchemas.ts
│   │   ├── auth/                    # AuthModal, AuthFormControls, ModeToggle,
│   │   │                            #   LandlordModeToggle, RequireAuth,
│   │   │                            #   ReturnToHandler, SwitchAccountDialog
│   │   ├── skeleton/                # AutoSkeleton, SkeletonPrimitives,
│   │   │                            #   Home/Maps/Profile/+page skeletons
│   │   ├── ui/                      # Modal, FocusTrap, ErrorScreen
│   │   ├── errors/                  # ErrorBoundary
│   │   ├── profile/                 # EditProfileModal
│   │   └── *.tsx                    # Navbar, Hero, ListingCard, MapTilerView,
│   │                                #   CreateListingModal, OnboardingFlow,
│   │                                #   RoommateCard, Toast(Provider), …
│   ├── pages/                       # Home, ListingDetail, CategoryListings,
│   │                                #   Maps, Profile, ManageListings,
│   │                                #   LandlordProperties/Tenants/Reviews/Profile,
│   │                                #   ToRate, TermsOfService, PrivacyPolicy
│   │   └── auth/                    # LoginPage (unrouted, tested)
│   ├── hooks/                       # useListings, useListing, useListingsFilter,
│   │                                #   useSearchHistory, useMediaQuery,
│   │                                #   useFocusTrap, useIsAnyModalOpen, useClickOutside
│   ├── lib/
│   │   ├── api/                     # listings.ts, roommates.ts (Supabase-backed)
│   │   ├── auth/                    # AuthContext, service, supabaseAuth, schemas,
│   │   │                            #   storage, errors, returnTo, types
│   │   ├── AuthContext.tsx          # Legacy root auth provider (App.tsx)
│   │   ├── supabaseClient.ts        # Client singleton; storageUrl/uploadPropertyImage
│   │   ├── mockData.ts              # Dev-only mocks (?mock=1)
│   │   ├── LandlordContext.tsx, ThemeContext.tsx
│   │   ├── constants.ts, toastConfig.ts, utils.ts (cn)
│   ├── types.ts                     # UI types
│   ├── types/db.ts                  # DB row types (mirror of SQL schema)
│   ├── test/setup.ts                # jest-dom matchers
│   ├── App.tsx                      # Providers + routes + mock badge
│   ├── main.tsx                     # Entry point
│   └── index.css                    # Tailwind v4 @theme + globals + skeleton tokens
├── supabase/
│   ├── config.jsonc
│   └── migrations/                  # 7 migrations (see §17)
├── db/
│   ├── ERD.md                       # Mermaid ERD
│   └── migrations/README.md         # Migration notes/history
├── docs/
│   ├── skeleton-system.md
│   ├── optimize/bundle-size-report.md
│   ├── testing/page-skeletons.tdd.md
│   └── superpowers/                 # Historical specs/plans (incl. this refresh)
├── index.html, vite.config.ts, tsconfig.json, eslint.config.js, package.json
└── playwright.config.ts             # testDir ./tests/e2e (no specs in tree yet)
```

Removed since the July docs (do not document as current): `src/mocks/`,
`RoommateFinder.tsx` page, `CameraOverlay`, `UploadModal`, `Filters`,
`DateScrollPicker`, `PropertiesModal`, `TenantsModal`,
`RoommatesPopup`/`ListingsPopup`, `RoommatePreferences`,
`RoommateSearchDropdown`, `AnalyticsModal`, `StatCardModal`,
`LandlordSignupModal`, `LogoutModal`, `recharts`, the `motion` chunk
strategy (its manual-chunk rule still exists in `vite.config.ts` but is
inert), `tailwind.config.ts` (theme is CSS-first now).

---

## 5. Routing

HashRouter (`src/App.tsx`), all pages lazy-loaded via `React.lazy()`.

| Route                     | Component            | Description                                 |
| ------------------------- | -------------------- | ------------------------------------------- |
| `/`                       | `Home`               | Search, categories, listing carousels       |
| `/listing/:id`            | `ListingDetail`      | Gallery, reviews, map, landlord contact     |
| `/category/:categoryId`   | `CategoryListings`   | Listings filtered by category               |
| `/maps`                   | `Maps`               | Split-panel map + sidebar listing cards     |
| `/profile`                | `Profile`            | Account dashboard (tenant + landlord modes) |
| `/manage-listings`        | `ManageListings`     | Landlord listing dashboard                  |
| `/landlord/properties`    | `LandlordProperties` | Property statistics/occupancy table         |
| `/landlord/tenants`       | `LandlordTenants`    | Tenant management                           |
| `/landlord/reviews`       | `LandlordReviews`    | Review management                           |
| `/landlord/profile/:name` | `LandlordProfile`    | Public landlord profile                     |
| `/to-rate`                | `ToRate`             | Tenant rating submission                    |
| `/terms`                  | `TermsOfService`     | Static legal page                           |
| `/privacy`                | `PrivacyPolicy`      | Static legal page                           |

Route protection: no global guard. Components check `useAuth()` state;
`RequireAuth` (`src/components/auth/RequireAuth.tsx`) exists for the auth
service family but is not wired as a router-level guard in `App.tsx`.
`LoginPage` (`src/pages/auth/LoginPage.tsx`) is not routed.

---

## 6. Pages

Brief, verified summaries (line counts in older docs are stale; check the
files directly).

- **Home** — hero search, category tabs, three listing carousels,
  sticky search bar, search history (localStorage). Renders
  `HomeSkeleton` while loading.
- **ListingDetail** — photo gallery + `PhotoCarouselOverlay`, reviews
  and `HostProfile`, inline/full-screen map (via `MapTilerView`),
  booking/contact sidebar (desktop) and mobile action bar. Landlord
  contact: the phone link is auth-gated (opens auth modal / hidden for
  signed-out users; covered by `ListingDetail.test.tsx`), social icons
  are plain ungated links, and there is **no email link** (`HostInfo`
  has no email field). Caveats from the live API mapping
  (`src/lib/api/listings.ts`): `amenities` is hardcoded `[]`,
  `preContractualDoc` is never set, and the 6-dimension
  `ReviewBreakdown` component has **zero importers** — it is not
  rendered anywhere.
- **CategoryListings** — grid filtered by `categoryId`
  (`recommended` / `top-listing` / `near-msu-iit` special cases, else
  exact category match), skeleton cards while loading.
- **Maps** — collapsible sidebar + inline MapTiler map built directly
  from `@maptiler/sdk` imports in the page (not via `MapTilerView`, and
  no preload takeover in the current tree); marker popups + fly-to;
  mobile bottom card rail. Skeleton sidebar/map states while loading.
- **Profile** — tenant/landlord dual-mode dashboard: stats, saved/
  reservation sections, properties, settings, landlord-mode toggle,
  edit-profile modal, logout. Its roommate section renders
  `RoommateCard`s from `savedRoommates`, initialized to `[]` with no
  setter — permanently empty today. Wraps the auth-service provider for
  landlord flows. Early-returns `ProfileSkeleton` while loading.
- **ManageListings** — landlord property cards with edit/manage actions;
  auth-gated by redirect. Skeleton state while loading.
- **LandlordProperties / LandlordTenants / LandlordReviews** — tables
  and review lists for landlords (see `README.md` feature list).
- **LandlordProfile** — public profile by `:name` (avatar, name,
  verified badge, joined date) with its own skeleton
  (`LandlordProfileSkeleton`). It selects only
  `id, full_name, avatar_url, is_verified, created_at` — **no social
  links are rendered on this page** (socials appear only on the
  ListingDetail host card).
- **ToRate** — rating submission with star input, comment, toast
  feedback; `ToRateSkeleton` while loading. The real-name/anonymous
  toggle only flips local display state: the insert writes `reviewer_id`
  - ratings + comment with no anonymity field (no `is_anonymous` column
    exists), and bylines resolve from the reviewer's profile — so
    “anonymous” reviews are submitted under the user's real identity.
    Privacy caveat: do not promise anonymity until this is wired.
- **TermsOfService / PrivacyPolicy** — static legal pages.

---

## 7. Components

Grouped by directory (names verified against the tree; 70 `.tsx` files
excluding tests).

### `src/components/auth/` — auth modal family (newer auth stack)

`AuthModal` (phased registration with step validation), `AuthFormControls`,
`ModeToggle`, `LandlordModeToggle`, `RequireAuth`, `ReturnToHandler`,
`SwitchAccountDialog`. Consumes `src/lib/auth/AuthContext`.

### `src/components/skeleton/` — adaptive skeletons

`AutoSkeleton` (DOM-introspection overlay), `SkeletonPrimitives`
(primitive bars/text/circles/regions), and page skeletons:
`HomeSkeleton`, `MapsSkeleton`, `ProfileSkeleton`,
`ProfilePropertyCardSkeleton`, `ManageListingsSkeleton`,
`LandlordProfileSkeleton`, `LandlordReviewsSkeleton`, `ToRateSkeleton`,
`TableSkeleton`. See `docs/skeleton-system.md`; TDD evidence in
`docs/testing/page-skeletons.tdd.md`.

### Root `src/components/`

Layout/nav: `Navbar`, `BottomNav`, `Footer`, `Hero`, `ScrollToTop`,
`StickySearchBar`, `SearchDropdown`, `SearchHistory`, `Categories`,
`ThemeToggle`.

Listings: `ListingCard`, `ListingCardSkeleton`, `ListingCarousel`,
`ListingDetailModal`, `ListingDetailSkeleton`, `ListingModal`,
`PhotoCarouselOverlay`, `MapTilerView`, `MapPicker`, `PesoText`
(peso-formatted prices).

Landlord hosts: `CreateListingModal`, `EditListingModal`,
`LandlordListingsModal`, `HostProfile`, `InquiriesModal`,
`AddTenantModal`, `EditTenantModal`, `TenantProfileModal`,
`UserProfileActivityCard`.

Roommates (unwired): `RoommateCard`, `RoommateCardSkeleton`,
`RoommateHero`, `RoommateModal`, `CreatePostModal` — `RoommateHero`/
`CreatePostModal`/`RoommateModal` have no importers; the single rendered
`RoommateCard` (Profile) is fed by an always-empty `savedRoommates`
state. No routed finder page (§22).

Onboarding: `OnboardingFlow`, `OnboardingModal`, `OccupationStep`,
`VerificationStep`, `ReviewProfile`.

Reviews/misc: `ReviewBreakdown`, `ReviewProfile`,
`AnnouncementsOverlay`, `NotificationDialog`, `ConfirmDialog`,
`ItemsPopup`, `AuthModal` (legacy root modal, used by `Navbar` and
`ListingDetail`).
Feedback: `Toast`, `ToastProvider`.
Schemas: `tenantSchemas.ts` (Zod schemas; also exports the
`isSafeSocialUrl` helper consumed by the API layer).

### Other directories

- `ui/`: `Modal`, `FocusTrap`, `ErrorScreen`
- `errors/`: `ErrorBoundary`
- `profile/`: `EditProfileModal`

---

## 8. Custom Hooks

| Hook                   | File                             | Purpose                                                                         |
| ---------------------- | -------------------------------- | ------------------------------------------------------------------------------- |
| `useListings(params?)` | `src/hooks/useListings.ts`       | Fetch listings (category/search/price); dev mock substitution on empty/error    |
| `useListing(id)`       | `src/hooks/useListing.ts`        | Single listing fetch                                                            |
| `useListingsFilter`    | `src/hooks/useListingsFilter.ts` | Client filter/sort pipeline (category → price → rating → search → sort); tested |
| `useSearchHistory`     | `src/hooks/useSearchHistory.ts`  | Recent searches (max 5), localStorage                                           |
| `useMediaQuery`        | `src/hooks/useMediaQuery.ts`     | Media-query match state                                                         |
| `useFocusTrap`         | `src/hooks/useFocusTrap.ts`      | Focus confinement for modals                                                    |
| `useIsAnyModalOpen`    | `src/hooks/useIsAnyModalOpen.ts` | MutationObserver modal detection                                                |
| `useClickOutside`      | `src/hooks/useClickOutside.ts`   | Click-outside handling                                                          |

---

## 9. Context Providers & Auth

### Provider tree (root, `src/App.tsx`)

`ThemeProvider` → legacy `AuthProvider` (`src/lib/AuthContext.tsx`) →
`LandlordProvider` → `ToastProvider` → Router.

### Theme (`src/lib/ThemeContext.tsx`)

Light/dark toggle; toggles `dark` class on `<html>`; persists to
localStorage (`citadel-theme`); defaults to system preference.

### Landlord (`src/lib/LandlordContext.tsx`)

Boolean landlord-mode state (`isLandlord`, `setIsLandlord`), in-memory.

### Toast (`src/components/ToastProvider.tsx`, config in `src/lib/toastConfig.ts`)

Exposes **only** `showToast(message, type?)`, `notifications`,
`clearNotifications()`, and `openNotifications()` (there is no
`addToast` API). `showToast` appends to both the transient toast list
(3s auto-dismiss) and the persistent notification history (shown via
`NotificationDialog`); severities success/error/info/warning; portal to
document body.

### Auth — legacy root (`src/lib/AuthContext.tsx`)

Used by `App.tsx`. Supabase-backed (the old mock auto-sign-in demo user
is gone):

- `signIn(email, password)` → `signInWithPassword`
- `signUp(email, password, fullName?, role?)` → `signUp` with
  `data: { role, full_name }`; returns `{ needsConfirmation }`
- `signOut()`, `user`, `session`, `isLoading`; subscribes to
  `onAuthStateChange`; if Supabase is unconfigured/unreachable, presents
  as signed out.

### Auth — service layer (`src/lib/auth/*`)

Newer provider-agnostic stack used by `components/auth/*`, `LoginPage`,
and wrapped in `Profile.tsx`:

- `types.ts` — `AuthService`, `AuthUser` (incl. `app_metadata.account_type`),
  `AuthSession`, `AuthProfile` (`verification_status` is mapped as
  pending/approved/rejected and intended to gate landlord publishing,
  but **no consumer checks it today** — listing creation checks only
  signed-in state and `LandlordModeToggle` gates on session status),
  `AuthErrorCode` (non-enumerating codes).
- `service.ts` — `createAuthService()` factory.
- `supabaseAuth.ts` — Supabase implementation.
- `AuthContext.tsx` — provider/hooks over the service (injectable in tests).
- `schemas.ts` — Zod form schemas; `storage.ts` — remember-me
  local/session persistence; `errors.ts` — error → UI copy mapping;
  `returnTo.ts` — post-login return-path handling.
- All covered by unit tests (`src/lib/auth/*.test.*`).

⚠️ Two auth contexts coexist (root legacy + service layer). New auth UI
should use the service layer; consolidating the root provider onto it is
pending debt (§22).

---

## 10. API & Data Layer

`src/lib/supabaseClient.ts` exports a lazy singleton `getSupabase()`
that **throws** a clear error when `VITE_SUPABASE_URL` /
`VITE_SUPABASE_ANON_KEY` are unset (callers surface this instead of
silently faking data). Auth is configured with `persistSession`,
`autoRefreshToken`, `detectSessionInUrl`. Also exports
`storageUrl(path)` (public URL for `property-images` paths) and
`uploadPropertyImage(file, userId)`.

### `src/lib/api/listings.ts`

- `getListings(params?)` — Supabase `property_cards`, mapped by
  `cardToListing()` (property-type label mapping, `rating_avg`,
  `available_room_count` → date string, storage cover URL). No local
  fallback data.
- `getListing(id)`, `createListing`, `updateListing`, `deleteListing` —
  Supabase-backed CRUD (see file for exact shapes).
- Helpers: `toStoragePath`, `galleryStoragePaths` (ordered, deduped
  storage paths), social-URL sanitization via `isSafeSocialUrl`.

### `src/lib/api/roommates.ts`

- `getRoommates(params?)` — `public_profiles` where `role = tenant`
  (limit 100, optional name `ilike`). Schema-absent fields are
  placeholdered, not real: `age: 0`, `gender: "Other"`, and the
  caller's `university` param echoed onto every row. **Zero callers
  in `src/` today** — unwired (§22).
- `getRoommate(id)` — single profile by id.
- `createRoommateRequest(roommateId, message)` — requires a signed-in
  user; inserts a `notifications` row.

Errors are returned as `{ data, error }` (never thrown to components),
except the unconfigured-Supabase throw from `getSupabase()`, which each
API function catches.

Coordinates: `coordsForListing()` in `src/lib/constants.ts` (tested in
`src/lib/coordsForListing.test.ts`) derives listing coordinates for map
markers, with an Iligan-area fallback when a listing has no lat/lng.

---

## 11. Mock Data (dev only)

`src/lib/mockData.ts` — **not** the old `src/mocks/` seed system.

- Enabled only in dev (`import.meta.env.DEV`) via `?mock=1` (search or
  hash), persisted in localStorage (`citadel_mock_data`); `?mock=0` /
  `off` / `false` disables. `resolveMockFlag(search, hash, stored)` is
  the pure, unit-tested resolver.
- `App.tsx` renders a fixed "Mock ON · tap to off" badge while active
  (clears the flag + reloads).
- Content: `MOCK_PROFILE`, `MOCK_LISTINGS` (3 listings via a factory),
  `MOCK_TENANTS` (5), `MOCK_SAVED_LANDLORDS`, and
  `filterMockListings({category, search})`.
- Consumption: `useListings` substitutes mocks when the API result is
  empty/errored and mock mode is on. Production builds never enable it.

---

## 12. TypeScript Types

- `src/types.ts` — UI shapes: `Listing` (incl. `lat/lng`, `host`,
  `tenants`, `preContractualDoc`, `reviewCount`, `isActive`), `Review`,
  `HostInfo`, `TenantInfo` (`status`, `paymentStatus`), `Roommate`,
  `FilterState`, `Category`.
- `src/types/db.ts` — DB row types mirroring the SQL schema 1:1
  (snake_case columns; Postgres enums `UserRole`, `PropertyType`,
  `GenderPolicy`, `PropertyStatus`, `RoomType`, …). Single source of
  truth shared with the Supabase client and `db/ERD.md`.
- `src/lib/auth/types.ts` — auth contracts (§9).
- `src/components/tenantSchemas.ts` — Zod schemas for tenant/listing forms.

`tsconfig.json`: ES2022 target, strict mode, `@/*` → `./src/*`.

---

## 13. Styling & Design System

Tailwind CSS v4, CSS-first configuration (`@tailwindcss/vite` plugin;
theme tokens and utilities in `src/index.css`). There is no
`tailwind.config.ts` in the current tree (older docs are wrong about
this). Dark-mode caveat: `ThemeContext` toggles the `dark` class on
`<html>`, which currently drives only the skeleton tokens (`.dark`
rules in `index.css`); there is **no `@custom-variant`** mapping
Tailwind's `dark:` variant to that class, so `dark:` utilities follow
the OS media query, not the toggle. Wire `@custom-variant dark
(&:where(.dark, .dark *));` if toggle-driven `dark:` is wanted.

- Brand tokens (`src/index.css`): `--color-primary: #17294f`,
  `--color-accent: #0071e3` (the `#2252D6` seen in components is a
  hardcoded arbitrary value, not the token); light/dark surface and
  text tokens are the remaining CSS variables in the same file.
- Fonts: Roboto (sans) + Noto Serif (serif accents) via Google Fonts.
- Skeleton tokens: pale bars (`--skeleton-bg` `#f3f3f5` on white
  `--skeleton-surface` in **both** themes — see
  `docs/skeleton-system.md` for why dark blocks break) with CSS
  `transform` shimmer; frozen under `prefers-reduced-motion`.
- `cn()` helper (`src/lib/utils.ts`) = `twMerge(clsx(...))`.
- Z-index/shadow scales are Tailwind theme tokens in `index.css`; check
  the file rather than older docs for exact values.

---

## 14. Animation

- Onboarding steps migrated from the `motion` library to CSS animations
  in the bundle-size run (exp-1, −41,894 gzip bytes). `motion` remains
  in `package.json` but is not imported; the Vite manual-chunk rule for
  it is inert.
- Modal/toast motion is CSS-driven today; if you touch `ui/Modal.tsx`
  or `Toast.tsx`, verify current implementation in the files — older
  docs describing Framer Motion variants (`src/lib/animations.ts`,
  `AnimatePresence` exits) no longer match the tree.
- Global `prefers-reduced-motion` handling exists in `index.css`.

---

## 15. Map Integration

- MapTiler SDK 4 (`@maptiler/sdk`), named imports (bundle-size exp-2).
  Manual chunk `maptiler` remains the largest chunk (~1.31 MB raw /
  ~352 KB gzip in the 2026-12-10 build) and is lazy-loaded with the Maps
  route.
- API key: `VITE_MAPTILER_API_KEY`. Without valid config the map areas
  degrade to unavailable states.
- There is **no map preloader** in the current tree: no
  `src/lib/mapPreloader.ts`, no `initMapPreload`/`takeMap` usage
  anywhere in `src/` (older docs described a Home-page preload
  singleton — that code no longer exists). `Maps.tsx` builds its map
  inline from `@maptiler/sdk` (`Map`, `Marker`, `Popup`, `MapStyle`,
  `config`) — it does not render `MapTilerView` (exp-4's MapTilerView
  dedup was reverted as bundle-neutral; see
  `docs/optimize/bundle-size-report.md`). `MapTilerView` is used by
  `ListingDetail` (lazy-loaded) for its inline/full-screen maps.
- `MapTilerView` (markers, popups, fly-to) and `MapPicker` (location
  selection for listing create/edit).

---

## 16. State Management

| Store                       | State                           | Persistence                            |
| --------------------------- | ------------------------------- | -------------------------------------- |
| `ThemeContext`              | `light`/`dark`                  | localStorage `citadel-theme`           |
| Legacy `AuthContext` (root) | user/session/isLoading          | Supabase session (persisted by client) |
| `lib/auth/AuthContext`      | AuthUser/AuthSession/AuthStatus | `storage.ts` mode (local vs session)   |
| `LandlordContext`           | `isLandlord`                    | in-memory                              |
| `ToastProvider`             | toast list                      | in-memory                              |

Known localStorage keys: `citadel-theme`, `home_search_history` (max 5),
`citadel_mock_data` (mock flag), plus profile display-name/tag keys used
by `Profile.tsx` and anonymous-rating identity in `ToRate.tsx` (check
those files for exact keys before relying on them). Most other state is
component-local `useState`/`useMemo`; filtering has a dedicated tested
pipeline (`useListingsFilter`).

---

## 17. Database

Supabase (Postgres + Auth + Storage). Schema of record:
`supabase/migrations/` (7 files) + `src/types/db.ts`; `db/ERD.md` is the
Mermaid ERD (verify against migrations — it predates the latest ones).

| Migration                                             | Contents                                                                                                                                                                      |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `20261204134928_init.sql`                             | Core schema (profiles, properties, rooms, bookings, payments, reviews, conversations/messages, notifications, reports, verification documents, amenities, …) + enums + search |
| `20261204134937_rls_storage.sql`                      | Row-level security + storage policies                                                                                                                                         |
| `20261204135438_seed.sql`                             | Seed data                                                                                                                                                                     |
| `20261210075133_landlord_signup_profile_fields.sql`   | Landlord signup/profile fields                                                                                                                                                |
| `20261210170000_landlord_profile_social_links.sql`    | Landlord social links                                                                                                                                                         |
| `20261210180000_property_images_user_folder.sql`      | `property-images` write policy for the owner's `<user_id>/` folder                                                                                                            |
| `20261210190000_public_profiles_landlord_contact.sql` | Public profiles view incl. landlord contact                                                                                                                                   |

Notes (`db/migrations/README.md` has the full history): early three were
applied to the live project on 2026-12-04 via Supabase MCP; filenames
follow the CLI `<timestamp>_name.sql` convention so `supabase db push`
sees them as applied. Storage bucket: `property-images`.

What the app actually uses today: `property_cards` (listings);
`properties`, `rooms`, `property_images`, `reviews` (listing
create/read paths in `src/lib/api/listings.ts`); `bookings` (landlord
tenants, ToRate), `profiles` (ToRate reviewer resolution), `favorites`
(Profile), `viewing_requests` (InquiriesModal), `notifications`
(roommate requests — currently unreachable, see §22), `public_profiles`
(roommates API — no callers, landlord contact), plus Auth and
`property-images` storage. Only `payments`, `conversations`, and
`messages` have no wired queries in `src/` today.

---

## 18. Testing

- **Vitest 4.1** (config in `vite.config.ts`): globals, jsdom,
  `src/test/setup.ts` (jest-dom matchers), includes only
  `src/**/*.{test,spec}.?(c|m)[jt]s?(x)` — scoped so nested projects
  (`codex-orchestrator/`, `.opencode/plugins/*`) don't leak in.
- **Current suite (2026-12-10): 25 test files, 179 tests, all passing.**
  Coverage centers on: auth service layer (`src/lib/auth/*.test.*`,
  `src/components/auth/*.test.tsx`), skeletons
  (`src/components/skeleton/*.test.tsx`), listings API + filter hook,
  `mockData` flag resolution, `coordsForListing`, `utils`,
  `ListingDetail` page tests (there is no `Home` page test),
  `ListingCarousel`,
  `UserProfileActivityCard`. No coverage script/threshold is wired.
- **Playwright**: `playwright.config.ts` targets `./tests/e2e`
  (chromium, baseURL `http://localhost:3002`, webServer `npm run dev`),
  and `npm run test:e2e*` scripts exist — but **no e2e spec files are in
  the tree** as of 2026-12-10. Running them today finds no tests.
- TDD evidence records live in `docs/testing/` (e.g.
  `page-skeletons.tdd.md`).

Run: `npm test` · `npm run test:watch` · `npm run typecheck` ·
`npm run lint`.

---

## 19. Configuration Files

- **`package.json`** — scripts (§21); deps in §2. `lint` = ESLint +
  `tsc --noEmit`. `clean` uses `rm -rf dist` (POSIX shell semantics).
- **`vite.config.ts`** — React + Tailwind plugins; Vitest config (§18);
  `@` → `src/`; manual chunks (`maptiler`, `lucide`, `motion` [inert],
  `vendor`); `chunkSizeWarningLimit: 2000`; sourcemap `hidden`; dev
  server port 3002, `strictPort`, HMR off when `DISABLE_HMR=true`.
- **`tsconfig.json`** — ES2022, strict, `@/*` → `./src/*`, `react-jsx`.
- **`eslint.config.js`** — ESLint 9 flat config.
- **`playwright.config.ts`** — §18.
- **`vercel.json`** — deployment config present in tree root.
- **`.env.example`** — the three `VITE_*` vars (§20).

---

## 20. Environment Variables

| Variable                 | Required                 | Purpose                      |
| ------------------------ | ------------------------ | ---------------------------- |
| `VITE_SUPABASE_URL`      | Yes (for real data/auth) | Supabase project URL         |
| `VITE_SUPABASE_ANON_KEY` | Yes (for real data/auth) | Supabase anon key            |
| `VITE_MAPTILER_API_KEY`  | Yes (for maps)           | MapTiler key                 |
| `DISABLE_HMR`            | No                       | `true` disables Vite HMR     |
| `BASE_URL`               | No (tests)               | Playwright base URL override |

All `VITE_*` vars are exposed to the client — never put secrets in them.
Without Supabase vars, `getSupabase()` throws (caught by API layer →
empty/error states; auth presents signed-out). Copy `.env.example` to
`.env.local` and restart the dev server after changes.

(The older `VITE_API_URL` documented previously does not exist in code.)

---

## 21. Build & Scripts

```bash
npm run dev          # Vite dev server — http://localhost:3002 (strict port)
npm run build        # Production build → dist/ (verified PASS 2026-12-10)
npm run preview      # Preview dist/ locally
npm test             # Vitest run (179 tests)
npm run test:watch   # Vitest watch
npm run test:e2e*    # Playwright (no specs in tree yet)
npm run lint         # ESLint + tsc --noEmit
npm run lint:eslint  # ESLint only
npm run typecheck    # tsc --noEmit
npm run format       # Prettier (src/)
npm run clean        # rm -rf dist
```

No CI pipeline is configured in the repo (`.github/` contains no
workflows for build/test as of this writing — check before assuming).

---

## 22. Known Issues & Technical Debt

Verified against the tree on 2026-12-10:

1. **Baseline has moved since this doc pass began** — the 55 files that
   were uncommitted at `63de248` (273+/273−) are now committed at HEAD
   `8cdead1` (282+/282−). This doc describes `8cdead1` plus the doc
   refresh itself; expect the next refactor commit to invalidate
   HEAD-specific claims. Older untracked `tw-*.json` files no longer
   exist.
2. **Dual auth implementations** — legacy `src/lib/AuthContext.tsx`
   (root) and the service layer `src/lib/auth/*` + `components/auth/*`
   (+ root `components/AuthModal.tsx` vs `components/auth/AuthModal.tsx`
   — both live, used by different surfaces). Consolidation pending.
3. **Unrouted login page** — `src/pages/auth/LoginPage.tsx` is tested but
   not routed in `App.tsx`.
4. **No roommate finder page; roommate stack unwired** — roommate
   components and API exist but `getRoommates`/`getRoommate`/
   `createRoommateRequest` have zero callers, `RoommateHero`/
   `CreatePostModal`/`RoommateModal` have no importers, and Profile's
   `savedRoommates` is `useState([])` with no setter (section
   permanently empty). Wire or delete deliberately.
5. **Unused dependencies** — `motion`, `react-hook-form`,
   `@hookform/resolvers` still in `package.json` (bundle-size report §
   "Remaining opportunity"). Removal is safe cleanup, not yet done.
6. **e2e configured but empty** — Playwright scripts + config exist;
   `tests/e2e/` has no specs.
7. **Header-comment drift** — several files carry `@context/@purpose`
   headers describing older behavior (e.g. “Vite @ alias → project root”
   in `vite.config.ts` comments while the code maps `@` → `src/`; see
   ADR-005 note in §3). Trust code over header comments.
8. **Schema ahead of UI (partially wired)** — most tables are queried
   today (§17), including bookings/favorites/viewing_requests; only
   `payments`, `conversations`, `messages` are unused. `db/ERD.md` also
   predates the newest migrations (social links, public profiles
   contact). Listing-detail richness lags the schema: `amenities`
   hardcoded `[]`, `preContractualDoc` never set (create discards the
   file), `ReviewBreakdown` unrendered, and ToRate “anonymous” mode
   unpersisted (§6). `verification_status` is recorded but gates
   nothing.
9. **`npm run clean` is POSIX-only** (`rm -rf`) — on Windows use the
   shell accordingly.
10. No lint/typecheck results are recorded here beyond the 2026-12-10
    verification run (§18, header): typecheck PASS, tests PASS, build
    PASS. `npm run lint` was not run for this doc pass.

---

## 23. Development Guidelines

1. **Verify against code, not docs.** This file included — hooks,
   components, and migrations move fast; grep/`read` the source before
   relying on any claim here.
2. **Conventions** — PascalCase components/files, camelCase hooks/utils,
   `use*` hook files, `@/` alias for `src/` imports.
3. **Lazy-load pages** (`React.lazy` in `App.tsx`); keep heavy deps
   (MapTiler) off the initial route.
4. **Data/auth** — go through `src/lib/api/*` and `getSupabase()`;
   surface its unconfigured error instead of faking data. Respect the
   dev-only mock flag; never ship mock fallbacks outside `?mock=1`.
5. **Auth UI** — use the `src/lib/auth/*` service layer for new work
   (see §9 duplication note).
6. **Styling** — Tailwind v4 utilities + `cn()`; skeletons stay pale in
   both themes (`docs/skeleton-system.md`); honor `prefers-reduced-motion`.
7. **Tests** — Vitest + Testing Library next to the code
   (`*.test.ts{x}`); run `npm test`, `npm run typecheck`, `npm run build`
   before submitting.
8. **Commits** — Conventional Commits (`feat:`, `fix:`, `docs:`, …).

---

## 24. Troubleshooting

1. **Env vars not loading** — ensure `.env.local` (or `.env`) is in the
   project root with `VITE_` prefixes; restart the dev server.
2. **Supabase not configured errors / empty listings** — set
   `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`. In dev you can preview
   listings with `?mock=1` (see §11). Auth presents as signed-out when
   Supabase is unreachable.
3. **Map not rendering** — check `VITE_MAPTILER_API_KEY`, container
   height, and console CORS/network errors.
4. **Mock badge stuck on** — click "Mock ON · tap to off" in the app, or
   open `?mock=0`; flag lives in localStorage `citadel_mock_data`.
5. **Build failures from stale output** — `npm run clean`, then
   `npm run build`. Note `clean` uses `rm -rf` (POSIX).
6. **Test failures** — `npm run typecheck` first; check
   `src/test/setup.ts`; remember Vitest is scoped to `src/**` (§18).
7. **Port 3002 in use** — dev server uses `strictPort`; free the port
   or change it in `vite.config.ts` + `playwright.config.ts` together.

---

_Historical design specs/plans referenced above live in
`docs/superpowers/specs/` and `docs/superpowers/plans/` (dated records,
not maintained). This document was regenerated 2026-12-10 from the
working tree; every route, script, env var, and path named here was
grep-verified against that tree._
