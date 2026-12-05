# Citadel — Authentication System Design

**Date:** 2026-12-04
**Status:** Awaiting approval (brainstorming gate — no product code until approved)
**Stack:** React 19 + TypeScript 5.8 (strict) + Vite 6 + Tailwind v4 + Supabase + `motion/react`

---

## 1. Context & Goals

Citadel is an Airbnb-style boarding-house rental app for Iligan City. It currently has a mock `AuthContext` (setTimeout-based), a single `profiles` table with a `role` column, and no route guards. This design adds a complete authentication system with strictly separated tenant and landlord accounts.

### Goals

- Public browsing (home, search, listing cards) with zero login friction.
- Auth modal on listing click when signed out; `returnTo` preserved across sign-in / email confirmation.
- Guarded direct URLs (`/listing/:id`, `/favorites`, `/messages`, `/bookings`, `/profile`, `/landlord/*`).
- Separate tenant and landlord accounts, forms, profile tables, and routes — one auth user = one immutable account type.
- Mode toggle pill (UI-only), cross-account dialog (never silent sign-out).
- Remember-me (localStorage vs sessionStorage) via a custom storage adapter.
- SQL migration splitting `profiles` into `tenant_profiles` / `landlord_profiles` with RLS enforcement.
- Mock-first: everything runs against mocks unless `VITE_USE_MOCK=false` (ADR-002).

### Non-goals

- OAuth/social providers (email + password only).
- Server-side rendering, real payments, admin UI (helpers only, no admin screens).
- Switching account type without signing out.
- Editing `db/ERD.md` beyond noting the split (doc update is a nice-to-have, not a gate).

---

## 2. Constraints & Assumptions

| #   | Constraint / Assumption                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C1  | **HashRouter stays** (ADR-001). Auth URLs are `/#/auth/login?returnTo=...`. Email redirects target `/#/auth/callback`.                                                                                                                                                                                                                                                                                                                                                                                                            |
| C2  | **Existing route is `/listing/:id` (singular).** The brief says `/listings/:id`; we keep the existing singular path to avoid breaking links. Guard behavior is identical.                                                                                                                                                                                                                                                                                                                                                         |
| C3  | Live Supabase has migrations `20261204134928_init.sql` + `20261204134937_rls_storage.sql` + `20261204135438_seed.sql` applied (verified 2026-12-04; originally recorded as already-applied, which was inaccurate — the DB was empty and they were applied during that session via the Supabase MCP). This work **authors** `supabase/migrations/<timestamp>_split_profiles.sql` plus run/verify handoff docs; the user applies it to the live project (decided 2026-12-04). No destructive SQL runs without the user in the loop. |
| C3b | The live DB **had no users** when this design was written; on 2026-12-04 `0003_seed` was applied, so it now holds **16 users** (1 admin, 5 landlords, 10 tenants). The §7.2 data-migration step is therefore **not** a no-op — it must move real rows. Re-verify counts before applying. No admin accounts existed at design time; one is now seeded.                                                                                                                                                                             |
| C4  | ADR-002 mock-first: API layer falls back to mocks. `VITE_USE_MOCK` selects the `AuthService` implementation.                                                                                                                                                                                                                                                                                                                                                                                                                      |
| C5  | Existing `useAuth()` consumers (App, Navbar, Profile, ManageListings, LandlordProperties, LandlordReviews, CreateListingModal, EditListingModal, ListingDetail) are migrated to the new hook shape.                                                                                                                                                                                                                                                                                                                               |
| C6  | Existing `profiles.role` data migrates: `tenant` → `tenant_profiles`, `landlord` → `landlord_profiles`, `admin` → new `admin_users` table. Written defensively so it is correct regardless of row count; note the table holds 16 seeded rows as of 2026-12-04 (was empty when this design was written).                                                                                                                                                                                                                           |
| C7  | zod is v4 (`^4.4.3`). Use `standardSchemaResolver` from `@hookform/resolvers` (zod v4 implements Standard Schema); `zodResolver` targets zod v3.                                                                                                                                                                                                                                                                                                                                                                                  |
| C8  | Supabase email confirmation uses PKCE. `detectSessionInUrl: false`; the callback route exchanges the code explicitly (reads it from both `location.search` and the hash query to survive either append order).                                                                                                                                                                                                                                                                                                                    |
| C9  | Design tokens preserved: `#17294F` (dark blue), `#2252D6` (button blue), `rounded-3xl` / `rounded-[1.5rem]` cards, neutral grays. Reuse `FocusTrap`, `ConfirmDialog`, `useFocusTrap`, `useIsAnyModalOpen`.                                                                                                                                                                                                                                                                                                                        |

---

## 3. Deliverable 1 — Routes Table

| Route                       | Access                  | Purpose / notes                                                                                                                                                                                                                                                                                    |
| --------------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                         | Public                  | Home (listing cards).                                                                                                                                                                                                                                                                              |
| `/category/:categoryId`     | Public                  | Search results.                                                                                                                                                                                                                                                                                    |
| `/maps`                     | Public                  | Map view.                                                                                                                                                                                                                                                                                          |
| `/listing/:id`              | **any**                 | Listing detail. Card click when signed out → AuthModal ("Sign in to view this listing", `returnTo=/listing/:id`). Direct URL when signed out → redirect `/auth/login?returnTo=...`. Landlord session renders **read-only** (no favorite/book/message/viewing; shows "Switch to a tenant account"). |
| `/auth/login`               | signed-out only         | Tenant/general login page (tabs: Sign in / Create account). Signed-in visitor → redirect to their home.                                                                                                                                                                                            |
| `/auth/register`            | signed-out only         | Register: full name, email, password (min 8, strength hint, show/hide), optional phone.                                                                                                                                                                                                            |
| `/auth/forgot-password`     | signed-out only         | Always proceeds to check-email screen (never reveals email existence).                                                                                                                                                                                                                             |
| `/auth/reset-password`      | signed-out (email link) | Set new password.                                                                                                                                                                                                                                                                                  |
| `/auth/check-email`         | Public                  | Confirmation pending + Resend button.                                                                                                                                                                                                                                                              |
| `/auth/callback`            | Public                  | Exchanges PKCE code → session → redirect to `returnTo` (or `/`).                                                                                                                                                                                                                                   |
| `/landlord/login`           | signed-out only         | Landlord login.                                                                                                                                                                                                                                                                                    |
| `/landlord/register`        | signed-out only         | Landlord register: full name, email, password, **required phone**, optional business name.                                                                                                                                                                                                         |
| `/landlord/forgot-password` | signed-out only         | Landlord forgot password.                                                                                                                                                                                                                                                                          |
| `/landlord/dashboard`       | **landlord**            | Hub with tabs: Listings, Bookings, Messages, Profile. New landlords land here → onboarding / verification pending.                                                                                                                                                                                 |
| `/favorites`                | **tenant**              | Tenant favorites.                                                                                                                                                                                                                                                                                  |
| `/messages`                 | **any**                 | Conversations (tenant ↔ landlord).                                                                                                                                                                                                                                                                 |
| `/bookings`                 | **tenant**              | Tenant bookings. Landlord bookings live in `/landlord/dashboard`.                                                                                                                                                                                                                                  |
| `/profile`                  | **tenant**              | Tenant profile. Landlord profile → `/landlord/profile/:name`.                                                                                                                                                                                                                                      |
| `/to-rate`                  | **tenant**              | Existing.                                                                                                                                                                                                                                                                                          |
| `/manage-listings`          | **landlord**            | Existing.                                                                                                                                                                                                                                                                                          |
| `/landlord/properties`      | **landlord**            | Existing.                                                                                                                                                                                                                                                                                          |
| `/landlord/tenants`         | **landlord**            | Existing.                                                                                                                                                                                                                                                                                          |
| `/landlord/reviews`         | **landlord**            | Existing.                                                                                                                                                                                                                                                                                          |
| `/landlord/profile/:name`   | **landlord**            | Existing.                                                                                                                                                                                                                                                                                          |
| `/terms`, `/privacy`        | Public                  | Existing.                                                                                                                                                                                                                                                                                          |

**Guard rules (`<RequireAuth role="tenant|landlord|any">`)**

- `status === 'loading'` → render skeleton (never flash the modal or a redirect).
- `signed_out` → redirect to `/auth/login?returnTo=<current>` (or `/landlord/login?returnTo=...` for landlord routes).
- Wrong role signed in → redirect to that role's home (tenant → `returnTo ?? /`, landlord → `/landlord/dashboard`). No redirect loops.
- `returnTo` is validated as a same-origin relative path (see §5.4).

---

## 4. Deliverable 1 — Auth State Diagram

```mermaid
stateDiagram-v2
    [*] --> loading: app mount
    loading --> signed_out: getSession() → no session
    loading --> tenant: getSession() → session, account_type=tenant
    loading --> landlord: getSession() → session, account_type=landlord

    signed_out --> loading: signIn / signUp submitted
    loading --> tenant: auth resolves (tenant)
    loading --> landlord: auth resolves (landlord)
    loading --> signed_out: auth fails (error shown, stay signed out)

    tenant --> signed_out: signOut()
    landlord --> signed_out: signOut()

    tenant --> signed_out: SwitchAccountDialog confirm\n(then navigate /landlord/login)
    landlord --> signed_out: SwitchAccountDialog confirm\n(then navigate /auth/login)

    note right of tenant
        tenant ↔ landlord is NEVER a direct transition.
        Cross-mode attempts open SwitchAccountDialog;
        confirm = explicit sign-out, cancel = stay.
    end note
```

**Invariants**

- `status` is exactly one of `loading | signed_out | tenant | landlord`.
- No modal or redirect renders while `loading`.
- `accountType` is derived from the session (`app_metadata.account_type`, written by the SQL trigger) and drives UI only — **never** permissions. RLS is the authority.
- The mode toggle writes `localStorage['citadel-mode']` and is read by no permission code path.

---

## 5. Auth Architecture

### 5.1 Service interface (`src/lib/auth/AuthService.ts`)

```ts
export type AuthStatus = "loading" | "signed_out" | "tenant" | "landlord";
export type AccountType = "tenant" | "landlord";

export interface AuthUser {
  id: string;
  email: string;
  accountType: AccountType;
}

export interface AuthProfile {
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  businessName?: string | null; // landlord
  isVerified?: boolean; // landlord
  verificationStatus?: "pending" | "approved" | "rejected"; // landlord
}

export interface AuthSession {
  user: AuthUser;
  profile: AuthProfile | null;
}

export interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
  phone?: string; // required when accountType=landlord (schema-enforced)
  businessName?: string; // landlord only
  accountType: AccountType;
  remember: boolean;
}

export interface SignInInput {
  email: string;
  password: string;
  remember: boolean;
}

export interface AuthResult {
  session: AuthSession | null;
  error?: string; // already genericized — never leaks email existence
}

export interface AuthService {
  signUp(input: SignUpInput): Promise<AuthResult>;
  signIn(input: SignInInput): Promise<AuthResult>;
  signOut(): Promise<void>;
  resetPassword(email: string): Promise<void>;
  getSession(): Promise<AuthSession | null>;
  onAuthChange(cb: (session: AuthSession | null) => void): () => void;
  exchangeCodeForSession(code: string): Promise<AuthResult>; // callback route
  resendConfirmation(email: string): Promise<void>;
}
```

**Implementations** (`src/lib/auth/`):

- `mockAuthService.ts` — in-memory users, `setTimeout` latency, `VITE_USE_MOCK=true` (default).
- `supabaseAuthService.ts` — `@supabase/supabase-js`, `VITE_USE_MOCK=false`.
- `index.ts` — `export const authService: AuthService = import.meta.env.VITE_USE_MOCK === 'false' ? supabaseAuthService : mockAuthService;`

**Error mapping (both implementations):**

- Sign-in failure → `"Invalid email or password."` (single generic string; no email-existence signal).
- Sign-up failure → `"Could not create account. Please try again."` unless the password is the cause → `"Password must be at least 8 characters."`
- `resetPassword` → always resolves to the check-email flow; never signals whether the email exists.

### 5.2 Provider (`src/lib/auth/AuthContext.tsx`)

```ts
interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  accountType: AccountType | null;
  profile: AuthProfile | null;
  signIn(input: SignInInput): Promise<AuthResult>;
  signUp(input: SignUpInput): Promise<AuthResult>;
  signOut(): Promise<void>;
  resetPassword(email: string): Promise<void>;
  resendConfirmation(email: string): Promise<void>;
  error: string | null;
}
```

- On mount: `status='loading'` → `authService.getSession()` → set `signed_out | tenant | landlord`. **No redirect and no modal during this window.**
- Account type resolution: `app_metadata.account_type` first, falling back to profile-table membership (`tenant_profiles`/`landlord_profiles`). If a session exists but neither resolves (should be impossible given the trigger), treat as `signed_out` rather than inventing a fifth state.
- Subscribes to `onAuthChange` for token refresh / cross-tab sign-out.
- Providers order in `App.tsx`: `Theme → Auth → Landlord → Toast → Router` (unchanged; `AuthModal` is rendered by the route tree / Navbar, not a provider).

### 5.3 Remember-me storage adapter (`src/lib/auth/storage.ts`)

```ts
const REMEMBER_KEY = "citadel-auth-remember"; // 'true' | 'false'
const STORAGE_KEY = "sb-citadel-auth-token"; // supabase storageKey

const adapter: AuthStorage = {
  getItem(key) {
    return localStorage.getItem(key) ?? sessionStorage.getItem(key) ?? null;
  },
  setItem(key, value) {
    if (localStorage.getItem(REMEMBER_KEY) === "true")
      localStorage.setItem(key, value);
    else sessionStorage.setItem(key, value);
  },
  removeItem(key) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  },
};
```

- **Checked (default):** `remember=true` → `localStorage` + auto-refresh token; survives browser restart.
- **Unchecked:** `remember=false` → `sessionStorage`; cleared when the browser closes.
- `getItem` checks localStorage first, then sessionStorage (a session in either store is found).
- `signOut()` → `adapter.removeItem(STORAGE_KEY)` (clears **both**) + `localStorage.removeItem(REMEMBER_KEY)`.
- After registration + email confirmation, the callback sign-in honors the remember preference saved at register time (opt-out persists as `REMEMBER_KEY='false'`).
- Passed to `createClient` as `auth.storage` (single client — see §5.5).

### 5.4 `returnTo` validation (`src/lib/auth/returnTo.ts`)

```ts
export function sanitizeReturnTo(
  raw: string | null | undefined,
  fallback: string,
): string {
  if (!raw) return fallback;
  if (!raw.startsWith("/")) return fallback; // absolute URLs rejected
  if (raw.startsWith("//")) return fallback; // protocol-relative rejected
  if (raw.includes("://")) return fallback; // embedded scheme rejected
  if (raw.startsWith("/\\")) return fallback; // backslash trick rejected
  return raw;
}
```

Applied on every redirect target (login, register, callback). Prevents open redirects.

### 5.5 Supabase client (`src/lib/auth/supabaseClient.ts`)

```ts
export const supabase = createClient(url, anonKey, {
  auth: {
    storage: adapter,
    storageKey: "sb-citadel-auth-token",
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false, // we handle /auth/callback explicitly (HashRouter)
  },
});
```

- Singleton guarded against Vite HMR double-instantiation.
- Only the **anon** key ships to the frontend. Service-role key never appears client-side.
- Account type read from `session.user.app_metadata.account_type` (raw `raw_app_meta_data`, written by the SQL trigger; not user-editable).

### 5.6 Email-link flows (confirmation + recovery)

SPA state does not survive the trip to the email inbox, so cross-email state lives in `localStorage` stashes written **before** the email is sent:

| Stash key           | Written when                                                                     | Read by                                                                          |
| ------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `citadel-return-to` | `signUp()` (with the current `returnTo`)                                         | `CallbackPage` after successful code exchange → sanitized navigate → key cleared |
| `citadel-auth-flow` | `'recovery'` when `resetPasswordForEmail()` is called; `'confirm'` at `signUp()` | Bootstrap + `CallbackPage` to pick the destination                               |

**Confirmation flow**

1. `signUp()` stashes `returnTo`, sets `citadel-auth-flow='confirm'`, calls `signUp({ emailRedirectTo: <origin>/#/auth/callback })`.
2. User clicks the email link → Supabase verify → redirects to the app with `?code=...` (PKCE).
3. Bootstrap (in `main.tsx`/`App`) sees `location.search` contains `code` and forwards to `#/auth/callback?code=...` — this survives Supabase appending the query either before or after the hash.
4. `CallbackPage` calls `exchangeCodeForSession(code)` → reads `citadel-return-to` (fallback: `returnTo` search param) → `sanitizeReturnTo()` → navigate → clear both stashes.

**Recovery flow**

1. `resetPasswordForEmail(email, { redirectTo: <origin>/#/auth/callback })` after stashing `citadel-auth-flow='recovery'`.
2. Same bootstrap forward, but `CallbackPage` sees the flow flag → navigates to `/auth/reset-password?code=...` **without** redirecting to `returnTo`.
3. `ResetPasswordPage` exchanges the code itself, then renders the new-password form (`updateUser({ password })`), then signs the user in per remember-me.

**Fallback:** `onAuthStateChange` emitting `PASSWORD_RECOVERY` routes to `/auth/reset-password` even if the stash is missing (e.g. link opened on a different device).

**Dashboard config implication (Deliverable 4):** Site URL = app origin; Redirect URL allowlist includes `<origin>/` (wildcard `/**`) so both `/#/auth/callback` and `/#/auth/reset-password` resolve.

---

## 6. Components

| Component             | Path                                          | Responsibility                                                                                                                                                                                                                                                |
| --------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AuthModal`           | `src/components/auth/AuthModal.tsx`           | Overlay with Sign in / Create account tabs; "Sign in to view this listing" when opened from a listing; remembers `returnTo`; focus trap, Esc, aria labels, loading/error button states. Shares form components with the `/auth/*` pages.                      |
| `RequireAuth`         | `src/lib/auth/RequireAuth.tsx`                | Route guard (§3 rules). Skeleton while `loading`.                                                                                                                                                                                                             |
| `ModeToggle`          | `src/components/auth/ModeToggle.tsx`          | Navbar pill "Tenant \| Landlord mode". Writes `localStorage['citadel-mode']`. UI-only.                                                                                                                                                                        |
| `SwitchAccountDialog` | `src/components/auth/SwitchAccountDialog.tsx` | Built on `ConfirmDialog`. Copy: _"You're signed in as a tenant. Landlord accounts are separate. Sign out to continue with a landlord account?"_ (and the reverse). Confirm → `signOut()` + navigate to the other login. Cancel → stay. Never silent sign-out. |
| `PasswordStrength`    | `src/components/auth/PasswordStrength.tsx`    | Strength hint under the password field.                                                                                                                                                                                                                       |
| Form components       | `src/components/auth/`                        | `LoginForm`, `RegisterForm`, `ForgotPasswordForm`, `ResetPasswordForm` — used by both modal and pages.                                                                                                                                                        |

**Listing detail behavior**

- Signed out + card click → open `AuthModal` (no navigation), `returnTo = /listing/:id`.
- Signed out + direct URL → `<RequireAuth role="any">` redirects to `/auth/login?returnTo=/listing/:id`.
- Landlord session → render read-only; favorite / book / message / viewing actions replaced with a "Switch to a tenant account" button that opens `SwitchAccountDialog`.

**Landlord onboarding**

- New landlord (unverified) lands on `/landlord/dashboard` → onboarding screen showing `verification_status: pending`.
- Drafts (`status='draft'`) may be created; publishing (`status='live'`) is blocked until `landlord_profiles.is_verified = true` (enforced in RLS, §7).
- Approval is an operator action, not UI: run `SELECT approve_landlord('<uuid>');` from the SQL editor (§7.9). Documented in the handoff checklist; the onboarding screen shows the flip to approved.

---

## 7. SQL Migration — `supabase/migrations/<timestamp>_split_profiles.sql`

### 7.1 New tables

```sql
CREATE TABLE admin_users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);

CREATE TABLE tenant_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE landlord_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text NOT NULL,               -- required for landlords
  avatar_url text,
  business_name text,
  is_verified boolean NOT NULL DEFAULT false,
  verification_status verification_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
-- verification_status enum: pending | approved | rejected (exists from 20261204134928_init.sql)
```

### 7.2 Data migration

```sql
INSERT INTO tenant_profiles (id, full_name, phone, avatar_url)
SELECT id, full_name, phone, avatar_url FROM profiles WHERE role = 'tenant';

INSERT INTO landlord_profiles (id, full_name, phone, avatar_url, business_name)
SELECT id, full_name, COALESCE(phone, ''), avatar_url, NULL FROM profiles WHERE role = 'landlord';

INSERT INTO admin_users (id) SELECT id FROM profiles WHERE role = 'admin';
```

### 7.3 FK repointing (order matters)

| Column                                        | New references           |
| --------------------------------------------- | ------------------------ |
| `properties.owner_id`                         | `landlord_profiles(id)`  |
| `verification_documents.user_id`              | `landlord_profiles(id)`  |
| `bookings.tenant_id`                          | `tenant_profiles(id)`    |
| `favorites.user_id`                           | `tenant_profiles(id)`    |
| `viewing_requests.tenant_id`                  | `tenant_profiles(id)`    |
| `reviews.reviewer_id`                         | `tenant_profiles(id)`    |
| `messages.sender_id`, `notifications.user_id` | stay on `auth.users(id)` |

Steps: drop `property_cards` view → drop FK constraints referencing `profiles` → add new FKs → drop policies/helpers referencing `profiles` → drop `profiles`.

### 7.4 Signup trigger

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_type text;
  v_phone text;
BEGIN
  v_type := NEW.raw_user_meta_data->>'account_type';
  IF v_type IS NULL OR v_type NOT IN ('tenant','landlord') THEN
    v_type := 'tenant';                       -- default tenant
  END IF;
  -- admins are never self-assignable: account_type only accepts tenant|landlord

  NEW.raw_app_meta_data := jsonb_set(
    COALESCE(NEW.raw_app_meta_data, '{}'::jsonb),
    '{account_type}', to_jsonb(v_type)
  );

  v_phone := COALESCE(NEW.raw_user_meta_data->>'phone', '');

  IF v_type = 'tenant' THEN
    INSERT INTO public.tenant_profiles (id, full_name, phone)
    VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name',''), NULLIF(v_phone,''));
  ELSE
    IF v_phone = '' THEN
      RAISE EXCEPTION 'phone is required for landlord accounts';  -- app validates first
    END IF;
    INSERT INTO public.landlord_profiles (id, full_name, phone, business_name)
    VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name',''), v_phone,
            NULLIF(NEW.raw_user_meta_data->>'business_name',''));
  END IF;
  RETURN NEW;
END; $$;
-- existing trigger `on_auth_user_created` stays attached (function replaced in place)
```

### 7.5 Helpers (SECURITY DEFINER, STABLE)

```sql
CREATE OR REPLACE FUNCTION public.is_tenant() RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS
$$ SELECT EXISTS (SELECT 1 FROM tenant_profiles WHERE id = auth.uid()) $$;

CREATE OR REPLACE FUNCTION public.is_landlord() RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS
$$ SELECT EXISTS (SELECT 1 FROM landlord_profiles WHERE id = auth.uid()) $$;

CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS
$$ SELECT EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid()) $$;
```

Membership-based (profile tables), not user-editable metadata. `GRANT EXECUTE` to `anon, authenticated`.

### 7.6 RLS policies (summary)

| Table                    | Rule                                                                                                                                                                                                                                  |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tenant_profiles`        | `SELECT/UPDATE` own row only (`id = auth.uid()`). **No client `INSERT`/`DELETE`** (trigger creates; cascade deletes). Account type immutable (PK `id` cannot change).                                                                 |
| `landlord_profiles`      | Same as above.                                                                                                                                                                                                                        |
| `admin_users`            | No client policies (deny-all to `anon`/`authenticated`).                                                                                                                                                                              |
| `properties`             | `SELECT`: any authenticated user. `INSERT`/`UPDATE`: `is_landlord() AND owner_id = auth.uid()`, **CHECK** additionally requires `status <> 'live' OR landlord is_verified` → unverified landlords can save drafts but cannot publish. |
| `favorites`              | Own rows only, `is_tenant()`.                                                                                                                                                                                                         |
| `bookings`               | Tenant: own (`tenant_id = auth.uid()`). Landlord: bookings on own properties.                                                                                                                                                         |
| `viewing_requests`       | Tenant own rows.                                                                                                                                                                                                                      |
| `reviews`                | Reviewer inserts own; reads for authenticated.                                                                                                                                                                                        |
| `messages`               | `sender_id = auth.uid() OR recipient_id = auth.uid()` (both reference `auth.users`).                                                                                                                                                  |
| `notifications`          | Own rows.                                                                                                                                                                                                                             |
| `verification_documents` | Landlord own (`user_id = auth.uid() AND is_landlord()`).                                                                                                                                                                              |

### 7.7 Cross-role reads

```sql
-- Tenant sees only safe landlord fields (no phone)
CREATE VIEW landlord_public_profiles AS
  SELECT id, full_name, avatar_url, business_name, is_verified
  FROM landlord_profiles;
GRANT SELECT ON landlord_public_profiles TO authenticated;

-- Phone only to a tenant with an active booking with that landlord
CREATE FUNCTION landlord_phone_for_tenant(p_landlord uuid) RETURNS text
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT lp.phone FROM landlord_profiles lp
  WHERE lp.id = p_landlord
    AND EXISTS (
      SELECT 1 FROM bookings b
      JOIN properties p ON p.id = b.property_id
      WHERE p.owner_id = p_landlord
        AND b.tenant_id = auth.uid()
        AND b.status IN (/* active/confirmed literals read from 20261204134928_init.sql */)
    ) $$;
GRANT EXECUTE ON FUNCTION landlord_phone_for_tenant(uuid) TO authenticated;
```

### 7.8 Public `property_cards` view (fixes a leak)

Current view exposes `latitude`, `longitude`, `address` to anonymous users. Rebuild with safe fields only:

```sql
CREATE VIEW property_cards AS
  SELECT id, cover_image, title, barangay, city, starting_price, rating, category_id
  FROM properties;
GRANT SELECT ON property_cards TO anon, authenticated;
-- base `properties` has no anon policy → anon sees nothing outside the view
```

### 7.9 Landlord approval helpers (no admin UI in scope)

Publishing is gated on `is_verified`, so the migration ships SECURITY DEFINER approval functions for an operator to run from the SQL editor (documented in the handoff checklist):

```sql
CREATE OR REPLACE FUNCTION public.approve_landlord(p_landlord uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE landlord_profiles
     SET is_verified = true, verification_status = 'approved', updated_at = now()
   WHERE id = p_landlord $$;

CREATE OR REPLACE FUNCTION public.reject_landlord(p_landlord uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE landlord_profiles
     SET is_verified = false, verification_status = 'rejected', updated_at = now()
   WHERE id = p_landlord $$;

REVOKE EXECUTE ON FUNCTION approve_landlord(uuid), reject_landlord(uuid)
  FROM PUBLIC, anon, authenticated;   -- service_role / SQL editor only
```

- Landlord-facing status is **read-only**: no client policy allows updating `is_verified` or `verification_status` on `landlord_profiles` (own-row `UPDATE` policy excludes those columns via `WITH CHECK`).
- Demo path: after registering a landlord, run `SELECT public.approve_landlord('<uuid>');` — the dashboard onboarding screen flips to approved and publish unlocks.

---

## 8. Files to Create / Modify

**New — `src/lib/auth/`:**
`types.ts`, `AuthService.ts`, `mockAuthService.ts`, `supabaseAuthService.ts`, `supabaseClient.ts`, `storage.ts`, `returnTo.ts`, `schemas.ts`, `AuthContext.tsx`, `RequireAuth.tsx`, `index.ts`

**New — `src/components/auth/`:**
`AuthModal.tsx`, `LoginForm.tsx`, `RegisterForm.tsx`, `ForgotPasswordForm.tsx`, `ResetPasswordForm.tsx`, `ModeToggle.tsx`, `SwitchAccountDialog.tsx`, `PasswordStrength.tsx`

**New — `src/pages/auth/`:**
`LoginPage.tsx`, `RegisterPage.tsx`, `ForgotPasswordPage.tsx`, `ResetPasswordPage.tsx`, `CheckEmailPage.tsx`, `CallbackPage.tsx`, `LandlordLoginPage.tsx`, `LandlordRegisterPage.tsx`, `LandlordForgotPasswordPage.tsx`

**New — `src/pages/`:**
`FavoritesPage.tsx`, `MessagesPage.tsx`, `BookingsPage.tsx` (mock-backed, tenant), `src/pages/landlord/DashboardPage.tsx` + tab components `LandlordBookingsTab.tsx`, `LandlordMessagesTab.tsx` (mock-backed, landlord — Listings/Profile tabs reuse existing `LandlordProperties` / `LandlordProfile` content)

**New — other:**
`supabase/migrations/<timestamp>_split_profiles.sql`, `.env.example`

**Modified:**
`src/App.tsx` (routes + guards), `src/components/Navbar.tsx` (ModeToggle, new `useAuth`), `src/components/AuthModal.tsx` (rewritten → `src/components/auth/AuthModal.tsx`), `src/lib/AuthContext.tsx` (replaced by `src/lib/auth/`), `src/pages/ListingDetail.tsx` (guard + read-only landlord), `src/pages/Profile.tsx`, `src/pages/ManageListings.tsx`, `src/pages/LandlordProperties.tsx`, `src/pages/LandlordReviews.tsx`, `src/components/CreateListingModal.tsx`, `src/components/EditListingModal.tsx` (new `useAuth` shape), `package.json`

---

## 9. Dependencies

| Package                    | Status      | Action                                            |
| -------------------------- | ----------- | ------------------------------------------------- |
| `react-router-dom` v7.14.2 | installed   | use as-is (no `react-router` install needed)      |
| `zod` v4.4.3               | installed   | use as-is                                         |
| `@supabase/supabase-js`    | **missing** | install                                           |
| `react-hook-form`          | **missing** | install                                           |
| `@hookform/resolvers`      | **missing** | install (use `standardSchemaResolver` for zod v4) |

Dev/test: `vitest`, `@testing-library/react`, `@testing-library/user-event` already present.

---

## 10. Test Plan

**Unit (vitest)**

- `sanitizeReturnTo`: accepts `/listing/1`; rejects `https://evil.com`, `//evil.com`, `/\\evil.com`, `javascript:alert(1)`, empty → fallback.
- Storage adapter: remember=true → localStorage; remember=false → sessionStorage; `getItem` finds either; `removeItem` clears both; sign-out clears both + flag.
- zod schemas: password min 8; landlord phone required; business name optional; tenant phone optional.
- `AuthProvider`: loading → signed_out/tenant/landlord transitions via mock service; sign-out clears; cross-tab `onAuthChange`.
- `RequireAuth`: skeleton while loading; signed-out redirect with sanitized `returnTo`; wrong-role redirect (no loop).

**Component (vitest + testing-library)**

- `AuthModal`: tab switch, Esc closes, focus trap, generic error on bad credentials, remember-me default checked, loading button state.
- `SwitchAccountDialog`: both directions, confirm signs out, cancel does not.
- `ModeToggle`: persists to localStorage; no permission effect.

**E2E (Playwright, optional / mock mode)**

- Public browse → click listing → modal → register → land on listing.
- Direct URL `/favorites` signed out → `/auth/login?returnTo=...` → after sign-in → `/favorites`.
- Landlord register → dashboard → onboarding; publish blocked while unverified.
- Cross-account dialog flow.

**SQL (manual checklist — deliverable 5)**

- New tenant signup creates only `tenant_profiles` row; `app_metadata.account_type='tenant'`.
- New landlord signup with no phone rejected by DB; with phone creates only `landlord_profiles` row.
- `is_tenant()`/`is_landlord()`/`is_admin()` correct for each role; anon → all false.
- Tenant cannot `INSERT` into `landlord_profiles` or modify account type.
- Tenant reads `landlord_public_profiles` without phone; `landlord_phone_for_tenant` returns phone only with an active booking.
- Unverified landlord can save `draft`, cannot set `live`.
- `SELECT approve_landlord('<uuid>')` flips `is_verified`/`verification_status`; landlord client `UPDATE` cannot change those columns itself.
- Anonymous `SELECT property_cards` returns safe fields only (no lat/lng/address); anonymous `SELECT properties` returns nothing.
- Remember-me: checked survives restart; unchecked cleared on browser close; sign-out clears both.
- Migration is a no-op on data (empty DB) but applies cleanly end-to-end on a scratch project before handoff.

---

## 11. Deliverables Checklist

1. ✅ This plan — routes table (§3) + Mermaid auth state diagram (§4).
2. ⬜ `supabase/migrations/<timestamp>_split_profiles.sql` (§7) — **authored + dry-run verified on a scratch DB, handed off for the user to apply live** (no live destructive run by the builder).
3. ⬜ All code files in full (§8), strict TS, no `any`, no placeholders.
4. ⬜ `.env.example` + Supabase dashboard settings guide (Site URL, Redirect URLs incl. `/#/auth/callback`, email confirmation, anon key) + **migration run/verify instructions**.
5. ⬜ Manual test checklist (§10 SQL section expanded into a standalone checklist, incl. `approve_landlord` step).

---

## 12. Security Invariants (enforced in code + RLS)

- Client never decides account type or permissions; RLS is authoritative. `accountType` from the client is UI-only.
- No tokens logged; no secrets in the frontend beyond the anon key.
- `returnTo` sanitized (same-origin relative path only).
- Sign-in errors are generic; email existence is never revealed.
- Profile rows: no client `INSERT`/`DELETE`; account type immutable.
- Only verified landlords can publish; drafts allowed while pending.
