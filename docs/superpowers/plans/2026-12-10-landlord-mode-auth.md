# Landlord Mode toggle → landlord registration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Clicking "Landlord Mode" in Profile registers/signs in the user as a landlord via the landlord auth popup, and the toggle only turns on once a landlord session actually resolves.

**Architecture:** Extract the toggle row from `Profile.tsx` into `LandlordModeToggle`, which consumes the _new_ auth (`src/lib/auth/AuthContext`, status `tenant|landlord`) plus the existing `LandlordContext` flag. Profile mounts the new `AuthProvider` locally around it; legacy auth elsewhere is untouched. Toggle-on is driven by an `awaitingLandlord` flag + `status==='landlord'`, never by the popup merely closing.

**Tech Stack:** React + TypeScript, react-router-dom (already present), vitest + Testing Library, Supabase (existing client), lucide-react.

**Spec:** `docs/superpowers/specs/2026-12-10-landlord-mode-auth-design.md`

## Global Constraints

- Tenant and landlord are separate Supabase accounts; one email = one account. Switch-dialog copy must say to use a different email for the landlord account.
- Landlord-ness comes only from `profiles.role` via the signup trigger — never set `isLandlord` from form input or popup close.
- The landlord popup is the built `src/components/auth/AuthModal.tsx` with `account="landlord"`, `mode="register"`, and **no** `returnTo` (stay on Profile).
- Do not reuse `SwitchAccountDialog` (it navigates to the nonexistent `/landlord/login` route); use `src/components/ConfirmDialog.tsx` in place.
- Keep the toggle row's visuals identical to today; only semantics change (`<button role="switch" aria-checked>`).
- No app-wide auth migration, no new routes, no `LandlordContext` shape change, no DB changes.

## Review Focus

- Popup closed/cancelled without a landlord session → toggle stays OFF. (Task 1 test 4)
- Tenant credentials used in the landlord popup → status `tenant`, toggle stays OFF, no half-on state. (Task 1 test 5)
- Register-success race: `signUp` doesn't apply the session in `AuthContext`; status flips via `onAuthChange` possibly after AuthModal closed itself → `awaitingLandlord` must survive modal close. (Task 1 test 1 emits the session via the fake `onAuthChange` callback _after_ submit)
- Email confirmation pending (`needsConfirmation: true`) → AuthModal shows "Check your email", toggle stays OFF. (Task 1 test 6)
- Tenant switch declined (Cancel) → still signed in as tenant, no popup, toggle OFF. (Task 1 test 2b)

---

### Task 1: LandlordModeToggle component + gate tests

**Files:**

- Create: `src/components/auth/LandlordModeToggle.tsx`
- Test: `src/components/auth/LandlordModeToggle.test.tsx`

**Interfaces:**

- Consumes: `useAuth()` from `src/lib/auth/AuthContext` (`status`, `signOut`); `useLandlord()` from `src/lib/LandlordContext` (`isLandlord`, `setIsLandlord`); `AuthModal` from `./AuthModal` (props `isOpen`, `mode`, `account`, `onClose`); `ConfirmDialog` default export from `../ConfirmDialog` (props `isOpen`, `onClose`, `onConfirm`, `title`, `message`, `confirmLabel`, `danger`).
- Produces: `export function LandlordModeToggle()` — no props; throws (via the hooks) if used outside both providers. This is the exact component Task 2 mounts in Profile.

- [ ] **Step 1: Write the failing tests**

Render helper: wrap in `LandlordProvider` + new-auth `AuthProvider service={fake}` (pattern from `ModeToggle.test.tsx:27-67`), plus a probe rendering `isLandlord` from `useLandlord()` into `data-testid="landlord-on"`. Fake `AuthService` (full interface from `src/lib/auth/types.ts`): `getSession` returns a preset session or `null`; `onAuthChange` captures the callback so tests can emit sessions; `signUp` returns `{ user: null, needsConfirmation: false }` (or `true` in test 6) without emitting; `signIn` returns a tenant session; `signOut` is a `vi.fn()`. Sessions: tenant/landlord `AuthSession` objects with `app_metadata: { account_type: ... }` (as in `ModeToggle.test.tsx:14-25`). The toggle row is queried by role `switch` with accessible name matching /Landlord Mode/.

Tests (names and key assertions):

1. `signed-out click opens landlord register popup; emitting a landlord session after signup turns toggle on` — click switch → popup shows "Create a landlord account to list your property." and a required "Phone number" field, probe `false`; fill Full name/Email/Password/Phone via labels, submit "Create account" → then emit landlord session through captured `onAuthChange` → probe `true`, popup gone.
2. `tenant click asks to switch; confirming signs out then opens landlord popup` — initial tenant session; click → confirm dialog (title /Switch to a landlord account/, message mentions separate account + different email) and no popup; click confirm ("Sign out") → `signOut` called once, landlord popup appears.
   2b. `tenant click then cancel leaves toggle off and does not sign out` — click confirm dialog's "Cancel" → `signOut` not called, probe `false`.
3. `landlord session turns on with no popup, and off again without re-auth` — initial landlord session; click → probe `true`, no dialog/popup; click again → probe `false`; click a third time → probe `true` again, still no popup (session still landlord).
4. `closing the popup without a landlord session leaves toggle off` — signed-out; click → popup; close it (its X button / Escape) → probe `false`.
5. `tenant credentials in the landlord popup leave toggle off` — signed-out; click → popup; switch to the "Sign in" tab, submit valid-looking credentials (fake `signIn` resolves tenant session) → popup closes, probe still `false`.
6. `pending email confirmation leaves toggle off` — signed-out; click → popup; submit register with fake `signUp` returning `needsConfirmation: true` → "Check your email" shown, probe `false`.

- [ ] **Step 2: Run tests to verify RED**

Run: `npm test -- src/components/auth/LandlordModeToggle.test.tsx`
Expected: FAIL — module/component does not exist.

- [ ] **Step 3: Implement `LandlordModeToggle` in `src/components/auth/LandlordModeToggle.tsx`**

State: `gate: "none" | "switch" | "auth"` and `awaitingLandlord: boolean`.
Effect: when `status === "landlord" && awaitingLandlord` → `setIsLandlord(true)`, clear `awaitingLandlord`, `setGate("none")`. (This ordering is the spec's race fix — do not gate on the modal being open.)
Click handler, exactly the spec table: if `isLandlord` → `setIsLandlord(false)` + clear `awaitingLandlord`; else if `status === "landlord"` → `setIsLandlord(true)`; else if `status === "tenant"` → `setGate("switch")`; else if `status === "loading"` → no-op; else (`signed_out`) → `setAwaitingLandlord(true); setGate("auth")`.
Switch confirm (`ConfirmDialog`, `confirmLabel="Sign out"`, `danger`): `onConfirm` awaits `signOut()`, then `setAwaitingLandlord(true); setGate("auth")`; stay on the dialog if `signOut` rejects. `onClose` → `setGate("none")`.
Render the existing row markup from `Profile.tsx` (Building icon, "Landlord Mode" label, knob with conditional `Check`) as `<button type="button" role="switch" aria-checked={isLandlord} aria-label="Landlord Mode">` with the same classes; the row's `onClick` is the handler above. Below it, render `<AuthModal isOpen={gate === "auth"} mode="register" account="landlord" onClose={() => setGate("none")} />` (deliberately no `returnTo`) and the switch `ConfirmDialog`. Closing the modal sets gate `none` but must **not** clear `awaitingLandlord`.

- [ ] **Step 4: Run tests to verify GREEN**

Run: `npm test -- src/components/auth/LandlordModeToggle.test.tsx`
Expected: PASS (all six tests).

- [ ] **Step 5: Commit**

```bash
git add src/components/auth/LandlordModeToggle.tsx src/components/auth/LandlordModeToggle.test.tsx
git commit -m "feat: landlord mode toggle gated on landlord registration"
```

### Task 2: Wire the toggle into Profile

**Files:**

- Modify: `src/pages/Profile.tsx` (imports; toggle row at lines 1126-1151)

**Interfaces:**

- Consumes: `LandlordModeToggle` (Task 1) and `AuthProvider` aliased from `src/lib/auth/AuthContext` (must not clash with Profile's existing legacy `useAuth`/`AuthProvider` imports from `src/lib/AuthContext`).
- Produces: Profile's Landlord Mode row rendered as `<AuthProvider><LandlordModeToggle /></AuthProvider>` (new-auth provider, default Supabase service); identical visuals.

- [ ] **Step 1: Edit `src/pages/Profile.tsx`**

Replace the inline row (the `div` with `onClick={() => setIsLandlord(!isLandlord)}` through its closing tag, currently lines 1126-1151) with the provider-wrapped `LandlordModeToggle`. Add aliased imports for the new `AuthProvider`/`LandlordModeToggle`. Remove the now-unused `Check` lucide import (its only use was the toggle knob — verify with grep; `Building` stays, still used at line ~544). Do not touch any other Profile behavior.

- [ ] **Step 2: Run the full verification loop**

Run: `npm test` (expect all suites pass, including Task 1's)
Run: `npm run lint` (eslint + `tsc --noEmit`; expect clean)
Run: `npm run build` (expect success)
Expected: all PASS. If Profile breaks under an existing test, fix the wiring, not the test, unless the test asserted the old free-toggle behavior.

- [ ] **Step 3: Commit**

```bash
git add src/pages/Profile.tsx
git commit -m "feat: profile landlord toggle opens landlord registration"
```

---

## Self-review notes

- Spec coverage: behavior table → Task 1 Step 3 + tests 1-5; email-pending → test 6; different-email constraint → switch copy in Task 1 Step 3 + test 2 assertion; no-routes/no-migration non-goals → Global Constraints; Profile-only wiring → Task 2. The spec's "signUps resolve landlord" race → `awaitingLandlord` in Task 1 Step 3 and Review Focus.
- Type consistency: `LandlordModeToggle()` (no props), `AuthModal` props (`account="landlord"`, `mode="register"`, no `returnTo`), `ConfirmDialog` props, and `useLandlord()`/`useAuth()` (new) names are used identically in both tasks.
