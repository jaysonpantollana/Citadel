# Landlord Mode toggle → landlord registration — design

**Date:** 2026-12-10
**Status:** Awaiting approval

## Intent

Clicking the "Landlord Mode" row in Profile (`src/pages/Profile.tsx:1126-1151`)
currently just flips a local boolean (`LandlordContext.isLandlord`, plain
`useState`) — no registration, no check. The user wants that click to make the
user register as a landlord: a separate landlord auth popup, distinct from the
tenant/user auth.

## Chosen approach (picked by user)

Wire the already-built landlord auth into the toggle:

- `src/components/auth/AuthModal.tsx` — `account="landlord"` variant
  (landlord copy, required phone, optional business name, register tab).
- `src/lib/auth/AuthContext.tsx` — resolves the Supabase session to
  `status: loading | signed_out | tenant | landlord` from
  `profiles.role` / `app_metadata`, never from a client claim.
- `src/lib/auth/supabaseAuth.ts` — `signUp` sends `role` in user metadata;
  the existing `handle_new_user()` trigger creates the profile row with
  `role='landlord'`, which is what makes `is_landlord()`/RLS treat the user
  as a landlord (no DB change needed).

Rejected: (a) landlord variant on the legacy `src/components/AuthModal.tsx`
— cosmetic only, `profiles.role` stays `tenant`, RLS still denies landlord
writes; (b) upgrading the same account tenant→landlord — blocked by
`guard_profile_role()` and contradicts the strict-separation design in
`docs/superpowers/plans/2026-12-04-auth-system.md`.

## Scope of this change (deliberately narrow)

Only the Profile toggle. The new auth system is **not** migrated app-wide in
this change: `App.tsx` and 8 other files still use the legacy
`src/lib/AuthContext.tsx` (`user`/`signIn`/`signUp`/`signOut`). The new
`AuthProvider` is mounted locally around the toggle in Profile and coexists
with the legacy provider at the root; both subscribe to the same Supabase
client, so a landlord sign-in/out via the new modal propagates to legacy
consumers through `onAuthStateChange`. Full app migration and
`/landlord/login|register` routes remain follow-ups (see Non-goals).

## Behavior

New extracted component `src/components/auth/LandlordModeToggle.tsx` owns one
of three gate states: `none | switch | auth`. It renders the exact existing
row (Building icon, knob, visuals unchanged) as a
`<button role="switch" aria-checked>` for keyboard/AT operability.

| Situation on click                    | Result                                                                                                                                                                                                       |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Toggle ON                             | Turns off (`setIsLandlord(false)`). UI mode only; the landlord session is untouched, so turning back on needs no re-auth.                                                                                    |
| OFF, new-auth `status === 'landlord'` | Turns on immediately, no popup.                                                                                                                                                                              |
| OFF, `status === 'tenant'`            | Confirm dialog: "You're signed in as a tenant. Landlord accounts are separate — sign out to register/sign in as a landlord?" Confirm → new-auth `signOut()` → landlord auth popup. Cancel → nothing changes. |
| OFF, `status === 'signed_out'`        | Landlord auth popup opens directly on the register tab.                                                                                                                                                      |
| OFF, `status === 'loading'`           | No-op until the session resolves (brief).                                                                                                                                                                    |

Popup: `<AuthModal account="landlord" mode="register" />`, no `returnTo`
(closing it stays on Profile). Its tabs let an existing landlord sign in
instead of registering.

Success rule (the load-bearing invariant): the toggle turns ON **only** when
the new auth resolves `status === 'landlord'` after the user went through
the gate. Implemented as a separate `awaitingLandlord` flag (set when the
switch/auth gate opens, cleared when it resolves or the user manually
toggles) rather than "while the modal is open", because `signUp` in
`AuthContext` does not apply the session itself — status flips later via
`onAuthChange`, possibly after AuthModal has already closed itself on
success. Effect: `status==='landlord' && awaitingLandlord` →
`setIsLandlord(true)`, clear flag, close gate. Consequences, all intended:

- Closing/cancelling the popup leaves the toggle OFF.
- Signing in with _tenant_ credentials through the landlord popup resolves
  `status==='tenant'`; the popup closes (existing AuthModal behavior),
  toggle stays OFF. Next click offers the switch dialog.
- Email-confirmation pending (`needsConfirmation`) shows AuthModal's
  "Check your email" state; toggle stays OFF until the confirmed landlord
  signs in.

Gate-after-manual-off: the sync effect is gated on `awaitingLandlord`
(which a manual toggle clears), so turning the toggle off while holding a
landlord session is not fought by the effect, and clicking on again hits
the `status==='landlord'` row above.

## Constraints the UX must state

- Tenant and landlord are separate Supabase accounts; **one email = one
  account**. Registering as a landlord with the current tenant's email fails
  with Supabase's generic already-registered error (mapped non-enumerating
  by `errors.ts`). The switch-dialog copy must say to use a different email
  for the landlord account.
- No role self-promotion: landlord-ness comes only from a landlord signup's
  profile row created by `handle_new_user()`.

## Files

- **New:** `src/components/auth/LandlordModeToggle.tsx` — gate state machine
  above; hosts `AuthModal` (landlord) + `ConfirmDialog` (switch).
- **New:** `src/components/auth/LandlordModeToggle.test.tsx` — vitest +
  Testing Library, fake `AuthService` via `AuthProvider service={...}`
  (existing pattern, e.g. `ModeToggle.test.tsx`), wrapped in
  `LandlordProvider` with a probe reading `useLandlord().isLandlord`.
- **Edited:** `src/pages/Profile.tsx` — replace the inline toggle row with
  `<NewAuthProvider><LandlordModeToggle/></NewAuthProvider>` (aliased
  imports to avoid clashing with the legacy `useAuth`/`AuthProvider` names).
  No other Profile behavior changes.

## Tests (TDD, RED first)

1. Signed-out: click → landlord register popup appears (landlord heading /
   phone field), toggle still OFF; completing a landlord signup that
   resolves `status==='landlord'` flips toggle ON and closes popup.
2. Tenant session: click → switch confirm appears, no popup yet; confirm
   calls `signOut` then opens landlord popup; cancel leaves everything OFF
   and signed in.
3. Landlord session: click → ON with no popup; click again → OFF.
4. Cancel/close popup without landlord status → stays OFF.
5. Tenant credentials via landlord popup → stays OFF.

Component tests with a fake service cover the gate; no E2E (no
`/landlord/*` routes wired yet).

## Non-goals / follow-ups

- No app-wide migration off legacy auth; no `/landlord/login`,
  `/landlord/register`, `/landlord/forgot-password` routes (the built
  `SwitchAccountDialog` navigates to `/landlord/login`, so this design uses
  the generic `ConfirmDialog` in place instead — popup must stay on Profile).
- No change to `LandlordContext` shape (`isLandlord` boolean) — consumers
  (`ListingDetail`, Profile stats/menus) unchanged.
- No persistence of the toggle across reloads beyond what a landlord
  session gives for free (next click while landlord session resolves turns
  it on without a popup).
