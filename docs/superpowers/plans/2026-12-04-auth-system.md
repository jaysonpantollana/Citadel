# Plan: Full Authentication System for Citadel

**Date:** 2026-12-04
**Design doc:** `docs/superpowers/specs/2026-12-04-auth-system-design.md` (approved — source of truth for all decisions; this plan implements it and does not re-litigate them)
**Branch:** `feat/auth-system` (from current HEAD; no uncommitted product code exists)

---

## §1 - What are you building?

End-to-end authentication for the Citadel Airbnb-style boarding-house rental SPA:

- Public browsing with no login; auth modal on listing click with `returnTo` restore.
- Strict tenant / landlord account separation with UI-only mode toggle.
- Full email+password flows: sign-in, register, forgot/reset password, check-email + resend, `/auth/callback` email-link landing.
- Provider-agnostic `AuthService` (`mock` | `supabase` via `VITE_USE_MOCK`), with `AuthProvider`/`useAuth()` state machine, `<RequireAuth role>`, `<AuthModal />`, `<ModeToggle />`, `<SwitchAccountDialog />`.
- New pages: `/favorites`, `/messages`, `/bookings`, plus landlord dashboard tabs.
- SQL migration `0004_split_profiles.sql` (0003 is taken by `0003_seed.sql`): split `profiles` → `tenant_profiles` / `landlord_profiles` + `admin_users`, repoint 12 FKs, signup trigger on `account_type`, SECURITY DEFINER helpers, full RLS rework, `property_cards` slimming, landlord approval functions.
- `.env.example` + Supabase dashboard settings + handoff docs + manual test checklist.

## §2 - Context

- **Existing contracts to respect** (recon'd, exact):
  - React `^19.0.1` (lock 19.2.5), react-router-dom `^7.14.2` (lock 7.18.0) (`HashRouter` — ADR-001), Tailwind 4, zod `^4.4.3`, vitest `^4.1.9` + @testing-library/react `^16.3.2`, `jsdom` env, `setupFiles: ./src/test/setup.ts`.
  - `npm run lint` = `eslint . && tsc --noEmit`; `npm test` = `vitest run`; `npm run dev` port 3002 (`package.json`). **No coverage script exists** — T12 installs `@vitest/coverage-v8` and runs `npx vitest run --coverage`.
  - `src/lib/api/listings.ts` exports plain async functions `getListings`, `getListing(id)`, `createListing`, `updateListing`, `deleteListing` (no React hooks, no Supabase client class). The hooks live separately: `src/hooks/useListings.ts` (`useListings`) and `src/hooks/useListing.ts` (`useListing(id)`). There is **no** `MockSupabaseClient` anywhere in `src/` — `useListingsFilter` is a pure array function.
  - `src/lib/AuthContext.tsx` exports `useAuth()` → `{ session, user, isLoading, signOut, signIn(email) }` — **replaced** (this file is deleted in T7.4).
  - `src/lib/LandlordContext.tsx` exports `useLandlord()` → `{ isLandlord, setIsLandlord }` — a competing, auth-independent account-type source consumed by `Profile.tsx` and `ListingDetail.tsx`; **migrated to `useAuth().accountType` and deleted** in T7.5.
  - `src/components/ui/FocusTrap.tsx` → `FocusTrap({ children, onClose, className, ariaLabel, onClick })`; used by `AuthModal`, `ConfirmDialog`.
  - `src/components/ConfirmDialog.tsx` → `{ isOpen, onClose, onConfirm, title, message }` (no `confirmLabel`/`danger` today) — **extended** with optional `confirmLabel`/`danger` in T4.6 (backwards-compatible), then reused by `SwitchAccountDialog`.
  - `src/hooks/useIsAnyModalOpen.ts` detects open dialogs via `document.querySelector('[role="dialog"]')` / `.fixed.inset-0.z-50` / `.fixed.inset-0.z-modal-backdrop` + MutationObserver. It never reads `data-auth-required` (that attribute is only a DOM/testing marker on RequireAuth containers; dialog detection already hides BottomNav when AuthModal opens).
  - `src/types/db.ts` `Database` interface — `profiles` is replaced by `tenant_profiles`/`landlord_profiles` Rows; `property_cards` Row loses `address`/`lat`/`lng`/`is_featured`/`created_at`; `public_profiles` unchanged.
  - `src/mocks/db.ts` provides `MOCK_PASSWORD = 'Password123!'`, `mockUserEmails`, `profiles: Profile[]` (with `role` field), `property_cards`, `bookings`, `conversations`/`messages`, `favorites` — plain data arrays consumed by `src/lib/api/*` functions and pure hooks.
  - Migrations `0001_init.sql` (schema incl. `verification_status as enum ('pending','approved','rejected')`, `handle_new_user()`, `is_admin()`/`is_landlord()`, `guard_*` triggers, `property_cards` view, FK constraint names are **auto-generated** — must be looked up in the constraint table, not assumed), `0002_rls_storage.sql` (policy names to drop/recreate), and **`0003_seed.sql` (already exists — the new migration is `0004`)**.
  - Design tokens: `#17294F`, `#2252D6`, rounded-3xl cards.

- **Key decisions (from design doc, already approved):**
  - Session status: `loading | signed_out | tenant | landlord` (never a 5th state).
  - Providers outside `BrowserRouter`; guard on `location.pathname` via hash-route matching.
  - Mode toggle is UI-only `localStorage`; `RequireAuth role` is the only permission check.
  - New landlords: `verification_status='pending'` (enum values `pending|approved|rejected` from 0001), drafts allowed, publish blocked until `approved`.
  - Supabase Auth `redirectTo` must stay `<origin>/` — `src/main.tsx` bootstrap forwards `?code=` (from `location.search`) into the hash route before React mounts.
  - Email-link lifecycle (design §5.6): `signUp` stashes `citadel-return-to` + `citadel-auth-flow='confirm'` in localStorage; `resetPasswordForEmail` stashes `citadel-auth-flow='recovery'`; `CallbackPage` reads `code` from **both** `location.search` and the hash query, exchanges it, then routes by stash (confirm → returnTo, recovery → `/auth/reset-password`); `PASSWORD_RECOVERY` auth event is the fallback when no stash exists.
  - Mock-first: all TDD runs against the mock service.

## §3 - Architecture

```
src/lib/auth/
├── storage.ts        # AuthStorage adapter (sessionStorage/localStorage) — pure, no React
├── returnTo.ts       # sanitizeReturnTo (same-origin relative path)
├── schemas.ts        # zod schemas + shared password rules
├── types.ts          # AuthService, AuthUser, AuthSession, AuthProfile, AuthError, StorageMode
├── mockAuth.ts       # MockAuthService (localStorage seed, MOCK_PASSWORD)
│   ├── service.ts        # createAuthService() — VITE_USE_MOCK switch
├── supabaseAuth.ts   # SupabaseAuthService (thin wrapper)
├── client.ts         # getSupabaseClient() singleton
├── AuthContext.tsx   # AuthProvider + useAuth() state machine
│   └── index.ts          # barrel (added for consumer imports)
src/components/auth/
├── AuthModal.tsx     # dialog with sign_in | register tabs
├── RequireAuth.tsx   # route guard
├── ModeToggle.tsx    # Tenant | Landlord pill
├── SwitchAccountDialog.tsx
├── AuthFormControls.tsx  # PasswordField, StrengthMeter, ErrorBanner, SubmitButton
└── ReturnToHandler.tsx   # post-login redirect + switch-account listener
src/pages/auth/       # Login, Register, ForgotPassword, ResetPassword, CheckEmail, Callback, LandingRedirect
src/pages/            # FavoritesPage, MessagesPage, BookingsPage
src/pages/landlord/   # LandlordDashboard (tabs) + LandlordBookingsTab, LandlordMessagesTab
```

**Data flow:** UI → `useAuth()` → `AuthService` (mock|supabase) → session/profile in context state → `RequireAuth`/`ModeToggle`/pages read context. Permissions come from `accountType` in context, which comes from the DB profile row — never from a client-side claim.

## §4 - Contracts

### Types (`src/lib/auth/types.ts`)

```ts
export type AccountType = "tenant" | "landlord" | "admin";
export type AuthStatus = "loading" | "signed_out" | "tenant" | "landlord";
export type StorageMode = "local" | "session";

export interface AuthUser {
  id: string;
  email: string;
  emailConfirmed: boolean;
  createdAt: string;
  /**
   * Mirrors Supabase's `raw_app_meta_data`, written by the signup trigger.
   * AuthContext resolution reads this FIRST; it is the only copy of
   * account_type that never comes from a client claim.
   */
  app_metadata?: {
    account_type?: AccountType;
  };
}
export interface AuthSession {
  user: AuthUser;
  storageMode: StorageMode;
  accessToken?: string;
}
export interface AuthProfile {
  id: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  account_type: AccountType;
  verification_status?: "pending" | "approved" | "rejected";
  business_name?: string | null;
}
export type AuthErrorCode =
  | "invalid_credentials"
  | "email_not_confirmed"
  | "user_exists"
  | "weak_password"
  | "rate_limited"
  | "network"
  | "unknown";
export interface AuthError {
  code: AuthErrorCode;
  message: string;
}

export interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
  accountType: "tenant" | "landlord";
  phone?: string;
  businessName?: string;
}
export interface SignInInput {
  email: string;
  password: string;
  remember: boolean;
}

export interface AuthService {
  signUp(
    input: SignUpInput,
  ): Promise<{ user: AuthUser | null; needsConfirmation: boolean }>;
  signIn(input: SignInInput): Promise<AuthSession>;
  signOut(): Promise<void>;
  resetPassword(email: string): Promise<void>;
  resendConfirmation(email: string): Promise<void>;
  getSession(): Promise<AuthSession | null>;
  /**
   * Fetch the profile row for a user id (tenant_profiles / landlord_profiles).
   * Used by AuthContext's profile-membership fallback when app_metadata is
   * missing. Returns null when no row exists.
   */
  getProfile(userId: string): Promise<AuthProfile | null>;
  onAuthChange(cb: (session: AuthSession | null) => void): () => void;
  exchangeCodeForSession(code: string): Promise<AuthSession>;
}

export interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  accountType: AccountType | null;
  profile: AuthProfile | null;
  signIn(input: SignInInput): Promise<void>;
  signUp(input: SignUpInput): Promise<{ needsConfirmation: boolean }>;
  signOut(): Promise<void>;
  resetPassword(email: string): Promise<void>;
  resendConfirmation(email: string): Promise<void>;
  exchangeCodeForSession(code: string): Promise<void>;
  error: AuthError | null;
  clearError(): void;
}
```

### Component props

```ts
<RequireAuth role?: 'tenant' | 'landlord'> // wraps a route element; renders <Outlet/> when allowed
<AuthModal isOpen open={mode?: 'sign_in'|'register'} returnTo?: string onClose onSwitchMode />
<ModeToggle />                                    // reads/writes localStorage 'citadel-mode'
<SwitchAccountDialog isOpen from={AccountType} to={AccountType} onCancel onConfirm />
```

### Public module API (exact exports)

| Module                         | Exports                                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------ |
| `src/lib/auth/storage.ts`      | `authStorage`, `AUTH_SESSION_KEY`, `AUTH_REMEMBER_KEY`, `AUTH_MODE_KEY`                          |
| `src/lib/auth/returnTo.ts`     | `sanitizeReturnTo(raw: string \| null \| undefined): string \| null`                             |
| `src/lib/auth/schemas.ts`      | `signInSchema`, `registerSchema`, `forgotPasswordSchema`, `resetPasswordSchema`, `passwordRules` |
| `src/lib/auth/mockAuth.ts`     | `createMockAuthService()`, `MOCK_SEED_KEY`, `resetMockAuthState()`                               |
| `src/lib/auth/client.ts`       | `getSupabaseClient()`                                                                            |
| `src/lib/auth/AuthContext.tsx` | `AuthProvider`, `useAuth`                                                                        |
| `src/components/auth/*`        | default exports (see §3 tree)                                                                    |

### Storage contract (`storage.ts`)

- `getItem(k)`: localStorage first, then sessionStorage.
- `setItem(k, v, mode)`: writes only to the chosen store; removes from the other (no duplicate).
- `removeItem(k)`: removes from both.
- `getMode(k)`: returns `'local' | 'session' | null` from which store holds `k`.
- `clearAuth()`: removes `AUTH_SESSION_KEY`, `AUTH_REMEMBER_KEY` from both stores, sets `AUTH_REMEMBER_KEY='0'` (sign-out opt-out flag).

### `sanitizeReturnTo` contract

- `null | undefined | ''` → `null`.
- Must start with `/`, must NOT start with `//`, must not contain `://`, must not start with `/\`.
- Hash-routed form `/#/listing/42` is normalized to `/listing/42` **before** the leading-`/` check (so `location.hash.slice(1)` output works).
- Anything else → `null`.

## §5 - Tasks

> TDD everywhere: each task states RED test(s) first. Run `npx vitest run <file>` after writing tests (expect FAIL), then implement, then re-run (expect PASS). Full gates at the end of each phase.

### Phase 0 — Scaffolding

- **T0.1** Create branch `feat/auth-system`. `git checkout -b feat/auth-system`. Commit nothing yet.
- **T0.2** Install deps: `npm install @supabase/supabase-js react-hook-form @hookform/resolvers`. Verify `npx tsc --noEmit` still passes (no code changes yet). Commit: `chore: add supabase client, react-hook-form, zod resolver`.

### Phase 1 — Pure helpers (no React)

- **T1.1 RED** `src/lib/auth/storage.test.ts`:
  - `setItem with mode 'local' writes to localStorage and clears sessionStorage`
  - `setItem with mode 'session' writes to sessionStorage and clears localStorage`
  - `getItem falls back to sessionStorage when localStorage empty`
  - `removeItem clears both stores`
  - `clearAuth clears session key from both stores and sets remember flag to '0'`
  - `getMode reports which store holds the key`
- **T1.2** Implement `src/lib/auth/storage.ts`. `npx vitest run src/lib/auth/storage.test.ts` → PASS.
- **T1.3 RED** `src/lib/auth/returnTo.test.ts`:
  - `returns null for null, undefined, empty string`
  - `accepts /listing/42`
  - `accepts /#/listing/42 and normalizes to /listing/42`
  - `rejects //evil.com (protocol-relative)`
  - `rejects https://evil.com`
  - `rejects /\\evil.com`
  - `rejects javascript:alert(1)`
  - `rejects relative path without leading slash`
- **T1.4** Implement `src/lib/auth/returnTo.ts`. PASS.
- **T1.5 RED** `src/lib/auth/schemas.test.ts`:
  - `signInSchema rejects password shorter than 8`
  - `signInSchema accepts valid credentials`
  - `registerSchema requires fullName for both account types`
  - `registerSchema requires phone for landlord, allows missing phone for tenant`
  - `registerSchema rejects password without letter and number`
  - `forgotPasswordSchema rejects invalid email`
  - `resetPasswordSchema rejects mismatched confirmation`
  - `passwordRules returns array of {label, met} with 3 rules`
- **T1.6** Implement `src/lib/auth/schemas.ts` (zod 4 idioms; `passwordRules(password)` is a pure function used by the strength meter). PASS.
- **T1.7** `npx tsc --noEmit && npx vitest run src/lib/auth`. Commit: `feat(auth): storage adapter, returnTo sanitizer, zod schemas with tests`.

### Phase 2 — Mock AuthService

- **T2.1 RED** `src/lib/auth/mockAuth.test.ts`:
  - `signIn rejects unknown email with invalid_credentials (no email-existence leak)`
  - `signIn rejects wrong password with invalid_credentials`
  - `signIn returns session with storageMode from remember flag`
  - `signUp creates tenant profile row when accountType is tenant`
  - `signUp creates landlord profile row with verification_status pending`
  - `signUp sets needsConfirmation true in mock (no real email)`
  - `signUp rejects duplicate email with user_exists`
  - `getSession returns null when no stored session`
  - `getSession returns stored session after signIn + page-style reload (fresh service instance)`
  - `signOut clears storage and getSession returns null`
  - `onAuthChange fires with session on signIn and null on signOut`
  - `exchangeCodeForSession throws for unknown code`
  - `resetPassword and resendConfirmation resolve without throwing (mock)`
- **T2.2** Implement `src/lib/auth/mockAuth.ts`:
  - Seed on first use: reads `mockUserEmails` + `profiles` from `src/mocks/db.ts`, writes a `MOCK_SEED_KEY` copy into localStorage (so password checks work without importing the huge db at runtime in tests — but the service **imports** `MOCK_PASSWORD`, `mockUserEmails`, `profiles` directly; the seed key only stores the credential map).
  - Sign-in lookups match by email case-insensitively; compare against `MOCK_PASSWORD`.
  - Profile reads come from an in-memory map seeded from `profiles`, keyed by user id; `signUp` inserts into that map + persists to `localStorage[MOCK_SEED_KEY]`.
  - `accountId` = deterministic `mock-<index>` uuid-ish string (no crypto dependency).
- **T2.3** PASS. `npx tsc --noEmit`. Commit: `feat(auth): mock AuthService with tests`.

### Phase 3 — AuthContext state machine

- **T3.1 RED** `src/lib/auth/AuthContext.test.tsx`:
  - `starts in loading and resolves to signed_out when getSession returns null`
  - `resolves to tenant when session + tenant profile exist`
  - `resolves to landlord when session + landlord profile exist`
  - `treats unresolvable account type as signed_out (never a fifth state)`
  - `signIn updates status and profile`
  - `signOut resets to signed_out and clears user`
  - `switching storage mode on signIn persists to the chosen store`
  - `subscribe is cleaned up on unmount (no state update after unmount)`
- **T3.2** Implement `src/lib/auth/AuthContext.tsx`:
  - `AuthProvider({ children, service? })` — `service` defaults to `createAuthService()` which reads `import.meta.env.VITE_USE_MOCK !== 'false'`.
  - State: `{ status, user, accountType, profile, error }`.
  - `useEffect` on mount: `service.getSession()` → resolve profile → set status; subscribe `onAuthChange` → re-resolve.
  - `resolveProfile(session)` is a separate exported-for-test helper: account type resolves **`session.user.app_metadata.account_type` first**, falling back to profile-table membership (`user.id` → tenant/landlord row); returns `{ accountType, profile } | null`. A session that resolves to neither is treated as `signed_out` (design §4 — never a 5th state).
  - `useAuth()` throws if no provider.
- **T3.3** PASS. Commit: `feat(auth): AuthProvider state machine with tests`.

### Phase 4 — RequireAuth + ModeToggle + SwitchAccountDialog

- **T4.1 RED** `src/components/auth/RequireAuth.test.tsx`:
  - `renders children when status matches required role`
  - `redirects to /auth/login?returnTo=<hash-path> when signed_out`
  - `redirects to /auth/login when tenant tries /landlord/*`
  - `does not redirect during loading (renders null, no modal)`
  - `renders skeleton while status is loading`
  - `marks container with data-auth-required="true"`
- **T4.2** Implement `src/components/auth/RequireAuth.tsx`:
  - Uses `useLocation()` + `useNavigate()` from `react-router-dom`.
  - Computes `returnTo = location.pathname + location.search` (hash route: `location.hash` already parsed by HashRouter into pathname/search).
  - `status === 'loading'` → render `<div data-auth-required="true" aria-busy="true">` skeleton (neutral pulse block, `role="status" aria-label="Checking session"`).
  - `status === 'signed_out'` → `<Navigate to={`/auth/login?returnTo=${encodeURIComponent(returnTo)}`} replace />`.
  - `role === 'landlord' && status === 'tenant'` → `<Navigate to="/auth/login?..." replace />` (tenant cannot enter landlord area).
  - `role === 'tenant' && status === 'landlord'` → render read-only notice (landlord session on tenant surface) — see T4.5.
  - Else render `<div data-auth-required="true">{children ?? <Outlet/>}</div>`.
- **T4.3 RED** `src/components/auth/ModeToggle.test.tsx`:
  - `renders Tenant and Landlord options`
  - `defaults to tenant when no stored mode`
  - `clicking Landlord writes citadel-mode=landlord to localStorage`
  - `does not change auth status or permissions (status stays tenant after toggle)`
- **T4.4** Implement `src/components/auth/ModeToggle.tsx` (pill, two `<button role="radio">` in `role="radiogroup"`, active pill uses `#2252D6`; `aria-checked`; localStorage key `AUTH_MODE_KEY = 'citadel-mode'` — pin the constant in `storage.ts`, design §UI).
- **T4.5 RED** `src/components/auth/SwitchAccountDialog.test.tsx`:
  - `renders ConfirmDialog with title naming both account types`
  - `confirm triggers onConfirm and stays open until parent closes`
  - `cancel triggers onCancel`
- **T4.6** Implement `src/components/auth/SwitchAccountDialog.tsx` wrapping `ConfirmDialog` with `title="Switch to a ${to} account?"` and `message` explaining re-authentication; `onConfirm` calls `signOut()` then navigates to `/${to}/login?returnTo=...`. **Pre-step:** extend `src/components/ConfirmDialog.tsx` with optional `confirmLabel?: string` and `danger?: boolean` props (default label "Confirm", default styling unchanged — existing callers unaffected).
- **T4.7** PASS. `npx tsc --noEmit`. Commit: `feat(auth): RequireAuth, ModeToggle, SwitchAccountDialog with tests`.

### Phase 5 — Auth form controls + AuthModal

- **T5.1 RED** `src/components/auth/AuthFormControls.test.tsx`:
  - `PasswordField toggles input type password/text on button press`
  - `PasswordField toggle button has aria-label Show password / Hide password`
  - `StrengthMeter shows 3 rules with met/unmet state`
  - `ErrorBanner renders message with role="alert"`
  - `SubmitButton shows spinner and sets aria-busy when loading`
  - `SubmitButton is disabled while loading`
- **T5.2** Implement `src/components/auth/AuthFormControls.tsx` (`PasswordField`, `StrengthMeter`, `ErrorBanner`, `SubmitButton`) — all presentational, no data fetching.
- **T5.3 RED** `src/components/auth/AuthModal.test.tsx`:
  - `renders sign_in tab by default`
  - `switching to register shows full name field`
  - `register form for landlord shows required phone and optional business name`
  - `register form for tenant shows optional phone`
  - `submitting valid sign-in calls useAuth().signIn with remember=true by default`
  - `unchecking remember me passes remember=false`
  - `invalid credentials renders generic error, no email-existence text`
  - `modal has role="dialog" aria-modal="true" and labelled heading`
  - `Escape closes the modal`
  - `focus moves into the dialog on open and is trapped`
  - `clicking backdrop closes`
  - `buttons show loading state while promise pending`
- **T5.4** Implement `src/components/auth/AuthModal.tsx`:
  - Composes `FocusTrap` + local tab state (`sign_in` | `register`).
  - `react-hook-form` + `zodResolver` imported from `@hookform/resolvers/zod` (verified working with zod v4; the top-level `@hookform/resolvers` entry does **not** export it) for both forms.
  - On success: if `returnTo` present → `navigate(sanitized, { replace: true })`; else close.
  - Error mapping via `mapAuthError(error)` → generic messages (`invalid_credentials` → "Invalid email or password").
  - Backdrop `z-modal-backdrop`, panel `z-modal`, matching existing `AuthModal` classNames for token parity.
- **T5.5 RED** `src/components/auth/ReturnToHandler.test.tsx`:
  - `navigates to returnTo after successful sign-in`
  - `listens for citadel:switch-account and opens SwitchAccountDialog`
  - `does not navigate when no returnTo`
- **T5.6** Implement `src/components/auth/ReturnToHandler.tsx` (reads `useSearchParams().get('returnTo')`, sanitizes, navigates once when `status` becomes tenant/landlord; `useEffect` adds `window.addEventListener('citadel:switch-account', ...)`).
- **T5.7** PASS. Commit: `feat(auth): accessible AuthModal with forms and returnTo handling`.

### Phase 6 — Auth pages + routes

- **T6.1 RED** `src/pages/auth/LoginPage.test.tsx`:
  - `renders AuthModal preloaded with sign_in mode`
  - `passes returnTo from query string to AuthModal`
  - `renders "Sign in to view this listing" copy when returnTo points at a listing`
- **T6.2** Implement `LoginPage`, `RegisterPage` (same pattern, `mode="register"`), `ForgotPasswordPage`, `ResetPasswordPage`, `CheckEmailPage`, `CallbackPage`, `LandingRedirect` — all thin wrappers over `AuthModal`/forms so logic stays testable in one place. Auth pages accept an optional `mode?: 'tenant' | 'landlord'` prop (default `tenant`); `mode='landlord'` preselects the landlord variant (landlord copy, required phone on register, submit navigates to `/landlord/dashboard` on success) and is what `/landlord/login|register|forgot-password` render.
  - `CheckEmailPage` reads `location.state?.email` (or query) and offers Resend → `resendConfirmation(email)` → local cooldown 30s.
  - `CallbackPage`: on mount, read `code` from **both** `location.search` and the hash query (`location.hash` split on `?`) — Supabase may append it before or inside the hash. If found → `exchangeCodeForSession(code)` → route by stash: `citadel-auth-flow === 'recovery'` → `/auth/reset-password` (replace), `'confirm'` → `sanitizeReturnTo(localStorage citadel-return-to) ?? '/'` (replace), no stash → treat as `PASSWORD_RECOVERY` fallback: if the session resolved, go `/auth/reset-password`, else `sanitizeReturnTo` ?? `/`. If no code at all → error state with link to `/auth/login`.
  - `LandingRedirect`: `/` when signed out renders the public landing (existing `Home`), no redirect.
- **T6.3 RED** `src/App.routes.test.tsx` (render with `MemoryRouter` + providers, mock service):
  - `/auth/login` renders login surface
  - `/listing/42` signed out → redirected to `/auth/login?returnTo=%2Flisting%2F42`
  - `/favorites` signed out → redirected with returnTo
  - `/landlord/dashboard` as tenant → redirected
  - `/favorites` as tenant → renders favorites page
  - `/` renders home for signed-out users (no redirect)
- **T6.4** Wire routes in `src/App.tsx`:
  ```tsx
  <Route path="/auth/login" element={<LoginPage />} />
  <Route path="/auth/register" element={<RegisterPage />} />
  <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
  <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
  <Route path="/auth/check-email" element={<CheckEmailPage />} />
  <Route path="/auth/callback" element={<CallbackPage />} />
  {/* Landlord auth surfaces — signed-out only; same AuthModal with landlord mode. */}
  <Route path="/landlord/login" element={<LoginPage mode="landlord" />} />
  <Route path="/landlord/register" element={<RegisterPage mode="landlord" />} />
  <Route path="/landlord/forgot-password" element={<ForgotPasswordPage mode="landlord" />} />
  <Route element={<RequireAuth />}>
    <Route path="/favorites" element={<FavoritesPage />} />
    <Route path="/messages" element={<MessagesPage />} />
    <Route path="/bookings" element={<BookingsPage />} />
    <Route path="/profile" element={<Profile />} />
  </Route>
  <Route element={<RequireAuth role="landlord" />}>
    <Route path="/landlord/dashboard" element={<LandlordDashboard />} />
    <Route path="/landlord/properties" element={<LandlordProperties />} />
    <Route path="/landlord/tenants" element={<Tenants />} />
    <Route path="/landlord/reviews" element={<Reviews />} />
    <Route path="/landlord/profile/:name" element={<LandlordProfile />} />
    <Route path="/manage-listings" element={<ManageListings />} />
    <Route path="/to-rate" element={<ToRate />} />
  </Route>
  ```
  Move `AuthProvider` **outside** `HashRouter` (it already is — verify order: Theme → Auth → Landlord → Toast → HashRouter). Add `<ReturnToHandler />` inside the router.
  **Bootstrap (design C8):** add to `src/main.tsx` before `createRoot(...).render(...)` — if `location.search` contains `?code=`, rewrite `location.hash` to include it (`#/auth/callback?code=...`) and strip it from `location.search`, so the hash router can route the PKCE code to `CallbackPage`. Guard with try/catch; no-op when there is no code.
- **T6.5** PASS. Commit: `feat(auth): auth pages and guarded routes`.

### Phase 7 — Consumer migration

- **T7.1** Update `src/components/Navbar.tsx`: use new `useAuth()` (`{ status, user, accountType, signOut }`), render `<ModeToggle />` between nav and actions, show avatar menu only when `status !== 'signed_out'`, add links to `/favorites`, `/messages`, `/bookings`.
- **T7.2** Update `src/pages/ListingDetail.tsx`: replace `requireAuth()` with `<RequireAuth>`-aware read-only mode — when `status === 'landlord'`, disable book/inquiry actions and render "Switch to a tenant account" button dispatching `citadel:switch-account`.
- **T7.3** Update `src/pages/Profile.tsx`, `src/pages/ManageListings.tsx`, `src/pages/landlord/*`, `src/pages/ListingDetail.tsx` to use `useAuth().accountType` instead of `useLandlord().isLandlord` (the old pattern is `useLandlord()` from `LandlordContext`, **not** `useAuth().isLandlord` — that never existed); guard with `RequireAuth role="landlord"` at route level (already in T6.4).
- **T7.4** Delete `src/lib/AuthContext.tsx`, `src/components/AuthModal.tsx`, **and `src/lib/LandlordContext.tsx`** (its `isLandlord` state is fully superseded by `useAuth().accountType`); remove `LandlordProvider` from the provider stack in `App.tsx`; add barrel `src/lib/auth/index.ts` re-exporting public API. Fix all imports (`grep -rn "lib/AuthContext\|components/AuthModal\|LandlordContext" src/` must return 0).
- **T7.5** RED `src/pages/ListingDetail.test.tsx` additions:
  - `signed-out click on listing shows auth modal with returnTo`
  - `landlord session sees read-only notice instead of booking CTA`
  - `tenant session sees booking CTA`
- **T7.6** PASS full suite. Commit: `refactor: migrate auth consumers to new provider`.

### Phase 8 — New pages (mock-backed)

- **T8.1 RED** `src/pages/FavoritesPage.test.tsx`:
  - `renders saved listings for signed-in tenant`
  - `renders empty state with CTA when no favorites`
  - `clicking a card navigates to /listing/:id`
- **T8.2** Implement `FavoritesPage` using plain data from `src/mocks/db.ts` (`favorites`, `property_cards`) through `src/lib/api/*`-style functions — there is **no** `MockSupabaseClient`; follow the existing pattern (`getListings` + `useListings` hook). Add `getFavorites(userId)` in `src/lib/api/favorites.ts` + `useFavorites()` in `src/hooks/useFavorites.ts`.
- **T8.3 RED** `src/pages/MessagesPage.test.tsx`:
  - `renders conversation list for signed-in user`
  - `selecting a conversation renders message thread`
  - `empty state when no conversations`
- **T8.4** Implement `MessagesPage` with `useConversations()` / `useMessages(conversationId)` in `src/lib/api/messages.ts` over mock conversations/messages.
- **T8.5 RED** `src/pages/BookingsPage.test.tsx`:
  - `renders tenant bookings with status badges`
  - `empty state when none`
- **T8.6** Implement `BookingsPage` with `useBookings()` in `src/lib/api/bookings.ts`.
- **T8.7 RED** `src/pages/landlord/LandlordDashboard.test.tsx`:
  - `renders tab navigation: Listings, Bookings, Messages, Profile`
  - `default tab is Listings`
  - `switching tab renders the matching panel`
- **T8.8** Implement `LandlordDashboard` + `LandlordBookingsTab` + `LandlordMessagesTab` (mock-backed; Listings/Profile tabs reuse existing `ManageListings`/`LandlordProfile` components).
- **T8.9** PASS. Commit: `feat: favorites, messages, bookings pages + landlord dashboard tabs`.

### Phase 9 — Supabase service

- **T9.1 RED** `src/lib/auth/client.test.ts`:
  - `getSupabaseClient returns the same instance on repeated calls`
  - `throws a clear error when VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY missing and VITE_USE_MOCK=false`
- **T9.2** Implement `client.ts` singleton with the design C8 options exactly: `createClient(url, key, { auth: { detectSessionInUrl: false, storageKey: 'sb-citadel-auth-token', persistSession: true, autoRefreshToken: true, storage: authStorageAdapter } })`. `detectSessionInUrl: false` is mandatory — otherwise Supabase silently consumes `?code=` and `CallbackPage` never sees it.
- **T9.3 RED** `src/lib/auth/supabaseAuth.test.ts` (mock `@supabase/supabase-js` with `vi.mock`):
  - `signIn maps Supabase error to AuthError invalid_credentials`
  - `signIn maps email-not-confirmed to email_not_confirmed`
  - `signUp passes account_type into options.data`
  - `signUp returns needsConfirmation from session presence`
  - `getSession returns null on error`
  - `exchangeCodeForSession calls exchangeCodeForSession with code`
  - `resetPasswordForEmail uses redirectTo origin root`
  - `signUp stashes citadel-return-to + citadel-auth-flow='confirm' before sending the email`
  - `resetPasswordForEmail stashes citadel-auth-flow='recovery'`
- **T9.4** Implement `supabaseAuth.ts` including the stash lifecycle (design §5.6): `signUp` writes `citadel-return-to` (when a returnTo is in play) + `citadel-auth-flow='confirm'`; `resetPasswordForEmail` writes `citadel-auth-flow='recovery'`; both stashes are read-and-cleared by `CallbackPage`. PASS. Commit: `feat(auth): Supabase AuthService adapter`.
- **T9.5** Update `src/types/db.ts`: replace `profiles` Row with `tenant_profiles`/`landlord_profiles` Rows; update `property_cards` Row (drop `address`, `lat`, `lng`, `is_featured`, `created_at`); keep `public_profiles`. `npx tsc --noEmit` must pass.

### Phase 10 — SQL migration `0004_split_profiles.sql`

Write `db/migrations/0004_split_profiles.sql` implementing design §7 in order (`0003_seed.sql` already exists — never reuse version 0003):

1. **T10.1** `begin;` — create enum-free tables (landlord `verification_status` reuses the **existing** `public.verification_status` enum from 0001: `pending|approved|rejected` — do not invent new values):
   ```sql
   create table public.admin_users (
     id uuid primary key references auth.users (id) on delete cascade,
     full_name text not null,
     created_at timestamptz not null default now()
   );
   create table public.tenant_profiles (
     id uuid primary key references auth.users (id) on delete cascade,
     full_name text not null,
     phone text,
     avatar_url text,
     created_at timestamptz not null default now(),
     updated_at timestamptz not null default now()
   );
   create table public.landlord_profiles (
     id uuid primary key references auth.users (id) on delete cascade,
     full_name text not null,
     phone text not null,
     avatar_url text,
     business_name text,
     verification_status public.verification_status not null default 'pending',
     verified_at timestamptz,
     created_at timestamptz not null default now(),
     updated_at timestamptz not null default now()
   );
   -- `admin` role users land here (design C6): profiles.role='admin' rows are
   -- moved into admin_users during the split; admins are never self-assignable.
   ```
2. **T10.2** Repoint FKs — for each of the 12 constraints found by
   `select conname, conrelid::regclass, confrelid::regclass from pg_constraint where confrelid = 'public.profiles'::regclass;`
   `alter table ... drop constraint ...; alter table ... add constraint ... foreign key (col) references public.tenant_profiles (id) on delete cascade;` (bookings/tenants → tenant_profiles; properties/reviews/conversations/etc. → landlord_profiles; mixed tables like `verification_documents` split by column semantics per design §7.2).
3. **T10.3** Drop `public.profiles`, its RLS policies, and its triggers (`t_guard_profile_update` etc.); migrate any `role='admin'` rows into `admin_users` (defensive — table is currently empty per design C6).
4. **T10.4** Replace `handle_new_user()`:
   ```sql
   create or replace function public.handle_new_user() returns trigger
   language plpgsql security definer set search_path = public as $$
   declare v_type text := coalesce(new.raw_user_meta_data ->> 'account_type', 'tenant');
   begin
     if v_type not in ('tenant','landlord') then v_type := 'tenant'; end if;
     if v_type = 'landlord' then
       insert into public.landlord_profiles (id, full_name, phone, business_name)
       values (new.id,
         coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email,''),'@',1)),
         coalesce(new.raw_user_meta_data ->> 'phone', ''),
         new.raw_user_meta_data ->> 'business_name');
     else
       insert into public.tenant_profiles (id, full_name, phone)
       values (new.id,
         coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email,''),'@',1)),
         new.raw_user_meta_data ->> 'phone');
     end if;
     return new;
   end; $$;
   ```
   (`raw_app_meta_data` mirror: `update auth.users set raw_app_meta_data = raw_app_meta_data || jsonb_build_object('account_type', v_type) where id = new.id;` inside the same function.)
5. **T10.5** SECURITY DEFINER helpers: `is_tenant()`, `is_landlord()` (membership in the two profile tables), `is_admin()` (**membership in `admin_users`** — after the profiles split there is no other home for admins), and `is_verified_landlord()` = `landlord_profiles.verification_status = 'approved'`.
6. **T10.6** RLS on both tables: `select` own row or admin; **no** `insert`/`delete` for authenticated (trigger-only); `update` own row with `guard_*`-style trigger blocking `id` change. Tenant→landlord phone visibility policy per design §7.6.
7. **T10.7** Repoint dependent policies (`properties_insert_landlord` now uses `is_landlord()`, publish gate adds `is_verified_landlord()`, etc.) — drop and recreate by name from `0002`.
8. **T10.8** Recreate `property_cards` without `address`/`lat`/`lng`/`is_featured`/`created_at`.
9. **T10.9** `approve_landlord(p_user_id uuid)` / `reject_landlord(p_user_id uuid, p_note text)` SECURITY DEFINER, `revoke execute ... from public, anon, authenticated;` (design §7.9).
10. **T10.10** `commit;`

- **Verification (no live DB — documented, not executed):** write `db/migrations/0004_split_profiles.DRYRUN.md` with the exact psql steps to apply on a scratch database and the 10 assertions to run (helper existence incl. `is_admin()` on `admin_users`, FK count = 0 on `profiles`, policy names present, view columns, trigger fires for both account types, admin cannot be self-assigned, publish gate blocks pending landlord, tenant cannot read unbooked landlord phone, `approve_landlord` works and sets `verification_status='approved'`, approval functions are not client-executable).
- Commit: `feat(db): split profiles into tenant/landlord/admin tables with RLS (0004)`.

### Phase 11 — Env, docs, checklist

- **T11.1** Write `.env.example`:
  ```
  VITE_USE_MOCK=true
  VITE_SUPABASE_URL=
  VITE_SUPABASE_ANON_KEY=
  ```
- **T11.2** Write `docs/auth/supabase-settings.md` (dashboard steps: enable email provider, set Site URL, add redirect URLs `http://localhost:3002/` and production origin, confirm-template note) and `docs/auth/migration-runbook.md` (apply 0004, run dry-run assertions, approve first landlord).
- **T11.3** Write `docs/auth/manual-test-checklist.md` — the 18 scenarios from design §10 (public browsing, modal + returnTo, register both types, wrong password generic error, remember-me both modes, mode toggle UI-only, cross-account dialog both directions, landlord read-only on listing, direct-URL guards, check-email + resend, callback, favorites/messages/bookings pages, landlord dashboard tabs, publish-gate copy, tenant blocked from `/landlord/*`, keyboard/focus/aria checks).
- **T11.4** Commit: `docs: env example, Supabase settings, migration runbook, manual test checklist`.

### Phase 12 — Verification gates

- **T12.1** `npm run lint` (eslint + `tsc --noEmit`) → 0 errors.
- **T12.2** `npm test` → all green; coverage of `src/lib/auth/**` ≥ 80%. Coverage provider is **not installed** — first run `npm i -D @vitest/coverage-v8`, then `npx vitest run --coverage`.
- **T12.3** `npm run build` → succeeds (Vite production build).
- **T12.4** `grep -rn "console.log\|: any\|TODO\|FIXME" src/lib/auth src/components/auth src/pages/auth` → 0 matches.
- **T12.5** Update `docs/superpowers/specs/2026-12-04-auth-system-design.md` §11 checklist statuses to ✅.
- **T12.6** Final commit: `chore: auth system verification gates green`.

## §6 - Success Criteria

1. `npm run lint`, `npm test`, `npm run build` all pass.
2. `src/lib/auth/**` and `src/components/auth/**` have ≥ 80% line coverage.
3. Every public export in §4 exists with the stated signature (checked by a contract test file `src/lib/auth/contracts.test.ts` that imports and asserts `typeof`).
4. Signed-out visit to `/listing/42` redirects to `/#/auth/login?returnTo=%2Flisting%2F42` and, after mock sign-in, lands back on `/listing/42`.
5. Tenant cannot load `/landlord/dashboard`; landlord on `/listing/:id` sees read-only + "Switch to a tenant account".
6. `VITE_USE_MOCK=true` requires no Supabase env vars; `VITE_USE_MOCK=false` without vars fails fast with a clear error.
7. `0004_split_profiles.sql` contains no `drop table` outside the guarded `profiles` replacement and is committed with a dry-run runbook.
8. No `any`, no `TODO`, no `console.log` in new auth code.

## §7 - Verification Strategy

- **Unit:** vitest for every pure module (storage, returnTo, schemas) and service (mockAuth, supabaseAuth with `vi.mock`).
- **Component:** @testing-library/react for AuthModal, RequireAuth, ModeToggle, SwitchAccountDialog, pages — user-event driven, asserting accessibility roles (`role="dialog"`, `aria-busy`, `role="alert"`).
- **Route-level:** `MemoryRouter` + mocked service asserting redirect URLs exactly.
- **Integration (mock):** full flow test `src/__integration__/auth-flow.test.tsx`: land on `/listing/42` signed out → modal → register tenant → redirected → favorites renders.
- **Build/lint:** `npm run lint && npm test && npm run build` before every commit that ends a phase.
- **SQL:** dry-run runbook (documented assertions) — never executed against the live DB by this plan.
