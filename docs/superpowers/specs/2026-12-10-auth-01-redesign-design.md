# Auth redesign — watermelon auth-01 look, Citadel design

## Intent

Restyle the shared auth modal (`src/components/auth/AuthModal.tsx`, used by
LoginPage/RegisterPage, landlord routes, and `LandlordModeToggle`) to look
like watermelon's `auth-01` registry item, adjusted to Citadel's existing
design tokens. Visual change only.

## Approaches considered

1. **Restyle existing AuthModal (chosen).** Keep every behavior, adopt the
   auth-01 nested-card layout with project tokens and lucide icons already
   in the codebase. No new dependencies, no shadcn init.
2. Literal `npx shadcn add …auth-01.json`, then restyle — rejected: project
   has no shadcn config (`components.json`, `ui/*` primitives, `react-icons`
   all absent); init would churn Tailwind v4 `@theme` tokens for a
   presentational-only gain.
3. Add standalone `Auth1` component alongside — rejected: duplicates the auth
   surface; the registry component takes callbacks only and would lose
   register fields, validation, and `returnTo` handling.

## Design

- **Shell (from auth-01):** centered `max-w-sm` card — outer
  `bg-neutral-100 rounded-4xl p-2`, inner white `rounded-3xl` panel with the
  registry's soft shadow (`0 2px 4px rgb(0 0 0 / 0.12)`), scrollable inner
  (`max-h-[calc(100dvh-2rem)] overflow-y-auto`) so the taller register form
  fits small screens. Portal, backdrop (`data-testid="auth-backdrop"`),
  `FocusTrap`, close button (`aria-label="Close"`) unchanged.
- **Heading:** project style kept — centered, `font-display`, navy
  `#17294F`, bold; subtitle `text-sm text-neutral-500` (tenant/landlord copy
  unchanged).
- **Tabs:** existing Sign in / Create account tablist kept as-is (segments
  already match the auth-01 segmented look; tests pin `role=tab`).
- **Inputs:** leading lucide icons inside fields — `Mail` on every email
  field, `Lock` in `PasswordField` — with existing labels kept (tests query
  by label; placeholders unchanged). Eye show/hide toggle unchanged.
- **Submit:** project blue as a subtle vertical gradient
  (`from-[#2252D6] to-[#1a41aa]`, hover brightens), keeping the loading
  spinner + stable label from `SubmitButton`.
- **Removed:** the social/OAuth row **and** its divider — no GitHub, Google,
  or Microsoft buttons (per user decision; no OAuth is wired today, so no
  dead buttons).
- **Bottom prompt (from auth-01 footer):** on the outer muted card below the
  inner panel — sign-in: “New to Citadel? Create an account”; register:
  “Already have an account? Sign in”. Wired to the existing tab switch
  (`handleSwitchMode`). Hidden in the pending-confirmation state.
- **Unchanged behavior:** react-hook-form + zod validation, field errors,
  `StrengthMeter`, `ErrorBanner`, remember-me, forgot-password link,
  tenant/landlord `account` prop, `returnTo` restore on success,
  pending-confirmation screen.

## Amendment: create-account (register tab) follows watermelon auth-02

Approved after initial approval. The register tab adopts auth-02's layout
instead of auth-01's; sign-in keeps auth-01. Both tenant and landlord
register views get it identically (shared modal).

- Panel widens to `max-w-md` on the register tab only (sign-in stays
  `max-w-sm`); same nested muted-outer/white-inner shell.
- Heading/subtitle **left-aligned** on register (auth-02), centered on
  sign-in (auth-01).
- Fields keep project schema/copy: Full name (single field — no first/last
  split), Email, Password (+ strength meter), Phone, Business name
  (landlord). Leading icons: `User` on Full name, `Mail`, `Lock`.
- Submit: "Create account" with trailing lucide `ArrowRight` (hidden while
  loading spinner is shown).
- Google/Apple social buttons and the "or sign up with email" divider are
  **removed** (same no-dead-OAuth decision as auth-01). The auth-02
  bottom prompt is replaced by the existing tab-switch prompt below the
  panel.

## Scope / non-goals

- Files: `AuthModal.tsx` (shell, email icons, bottom prompt),
  `AuthFormControls.tsx` (password lock icon, submit gradient), tests in
  `AuthModal.test.tsx` (no-social assertion, bottom-prompt switch).
- No new dependencies (`react-icons` not needed; lucide equivalents exist).
- Legacy `src/components/AuthModal.tsx` (Navbar/ListingDetail surface) is
  out of scope.
- No OAuth wiring, no API/behavior changes.

## Verification

- `npx vitest run src/components/auth/` green (existing contract tests +
  new assertions).
- `tsc --noEmit` + ESLint on touched files.
- Browser check at `#/auth/login` (and register tab): layout matches
  auth-01 structure in Citadel colors, no social buttons, tab/prompt
  switching works, submit still validates.
