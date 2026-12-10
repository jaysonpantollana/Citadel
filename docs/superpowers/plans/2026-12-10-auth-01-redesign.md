# Auth-01 Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the shared `AuthModal` into the watermelon auth-01 nested-card layout using Citadel tokens, with the social/OAuth row removed and all auth behavior unchanged.

**Architecture:** Visual-only change inside the existing modal: outer muted shell + inner white panel (auth-01 structure), leading lucide icons in inputs, gradient submit, and an auth-01-style bottom prompt wired to the existing tab switch. No new dependencies, no shadcn init, props/behavior identical.

**Tech Stack:** React 19, TypeScript, Tailwind CSS v4 (`@theme` tokens in `src/index.css`), lucide-react, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-10-auth-01-redesign-design.md`

## Global Constraints

- No social/OAuth buttons (no GitHub/Google/Microsoft/Slack) and no "or use your credentials" divider — removed entirely per user decision.
- Behavior unchanged: tabs, RHF+zod validation, field errors, `StrengthMeter`, `ErrorBanner`, remember-me, forgot-password, tenant/landlord `account` prop, `returnTo` restore, pending-confirmation state, `role=dialog` via FocusTrap, `data-testid="auth-backdrop"`, close `aria-label="Close"`.
- Colors from existing project tokens only: navy `#17294F`, blue `#2252D6` → `#1a41aa`, neutral scale. No new dependencies (no `react-icons`, no shadcn init).
- Legacy `src/components/AuthModal.tsx` untouched.

## Review Focus

- Register form is taller than sign-in (name/phone/business fields) — inner panel must scroll on small screens instead of overflowing the viewport.
- Bottom-prompt button accessible names must not collide with the submit button (prompt is "Create an account" on the sign-in tab, "Sign in" on the register tab).
- Leading icons must be `aria-hidden` and must not intercept clicks (password eye toggle still clickable; icon must not cover input text — keep `pl-10`).
- Prompt must be hidden during pending-confirmation state (no tab switch offered mid-confirmation).
- Focus trap and backdrop click-to-close must survive the new shell nesting.

---

### Task 1: AuthFormControls — lock icon + gradient submit

**Files:**

- Modify: `src/components/auth/AuthFormControls.tsx` (`PasswordField`, `SubmitButton`)
- Test: `src/components/auth/AuthFormControls.test.tsx`

**Interfaces:**

- Consumes: existing `PasswordFieldProps` / `SubmitButtonProps` (unchanged signatures).
- Produces: `PasswordField` renders a decorative lucide `Lock` icon; `SubmitButton` uses blue gradient classes. No API change for `AuthModal`.

- [ ] **Step 1: Write the failing test**

Add to `AuthFormControls.test.tsx` (inside the PasswordField describe): render `<PasswordField />`, assert `container.querySelector(".lucide-lock")` is not null. (SubmitButton gradient is asserted indirectly by keeping the existing loading-label tests green; no class-name test.)

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/auth/AuthFormControls.test.tsx`
Expected: FAIL — no `.lucide-lock` element.

- [ ] **Step 3: Implement**

In `PasswordField`: import `Lock` from lucide-react; render `<Lock size={16} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />` inside the relative wrapper, before the input; input keeps `pl-10 pr-12`.
In `SubmitButton`: replace `bg-[#2252D6] … hover:bg-[#1a41aa]` with `bg-gradient-to-b from-[#2252D6] to-[#1a41aa] hover:brightness-110` (keep spinner, `aria-busy`, disabled styles, stable label).

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/components/auth/AuthFormControls.test.tsx`
Expected: PASS (existing toggle/label/spinner tests + new lock-icon test).

- [ ] **Step 5: Commit**

```bash
git add src/components/auth/AuthFormControls.tsx src/components/auth/AuthFormControls.test.tsx
git commit -m "feat(auth): lock icon in password field, gradient submit"
```

### Task 2: AuthModal shell — auth-01 nested card, email icons, bottom prompt, no social row

**Files:**

- Modify: `src/components/auth/AuthModal.tsx` (portal return JSX, email field wrappers, prompt constants)
- Test: `src/components/auth/AuthModal.test.tsx`

**Interfaces:**

- Consumes: `PasswordField`/`SubmitButton` from Task 1; existing `handleSwitchMode`, `tab` state, `pendingConfirmation`.
- Produces: no outward API change (`AuthModalProps` untouched).

- [ ] **Step 1: Write the failing tests**

Add to `AuthModal.test.tsx`:

```tsx
it("renders no social/OAuth buttons or divider", () => {
  renderAuth();
  expect(screen.queryByText(/or use your credentials/i)).toBeNull();
  expect(
    screen.queryByRole("button", { name: /github|google|microsoft|slack/i }),
  ).toBeNull();
});

it("bottom prompt switches to the register tab", async () => {
  const user = userEvent.setup();
  renderAuth();
  await user.click(screen.getByRole("button", { name: "Create an account" }));
  expect(screen.getByLabelText("Full name")).toBeDefined();
});

it("hides the bottom prompt in the pending-confirmation state", async () => {
  // Reuse the file's existing needsConfirmation sign-up flow; after the
  // "Check your email" heading appears, assert no prompt button
  // ("Create an account" / "Sign in" prompt) is rendered.
});

it("email fields show a leading mail icon", () => {
  const { container } = renderAuth();
  expect(container.querySelector(".lucide-mail")).not.toBeNull();
});
```

(Adapt `renderAuth` to the file's existing helper signature if it returns render result; follow the patterns already in the file.)

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/components/auth/AuthModal.test.tsx`
Expected: FAIL — prompt button and mail icon absent (no-social test may already pass; that is fine, it pins the requirement).

- [ ] **Step 3: Implement**

1. Import `Mail` from lucide-react alongside `X`.
2. Email fields (sign-in + register): wrap the `<input>` in `<div className="relative">`, add `<Mail size={16} aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />`, add `pl-10` to the input class (extend `fieldClass` usage per-field, leave label + error span outside the wrapper).
3. Shell (auth-01 sign-in / auth-02 register — amendment approved by user): replace the `FocusTrap` className `bg-white rounded-3xl overflow-hidden shadow-2xl` with the nested shell, width and heading alignment conditional on `tab`:
   - FocusTrap (outer): `relative w-full ${tab === "register" ? "max-w-md" : "max-w-sm"} bg-neutral-100 rounded-4xl p-2 shadow-2xl z-10 z-modal`
   - Heading/subtitle alignment: register is left-aligned (auth-02), sign-in centered (auth-01) — conditional text alignment classes on the heading and subtitle elements; pending-confirmation view stays centered.
   - Register fields get the auth-02 treatment: leading `User` icon on Full name (wrap like the email `Mail` icon), submit label "Create account" with trailing lucide `ArrowRight` (render arrow only when not submitting). No Google/Apple buttons, no "or sign up with email" divider.
   - New inner div: `bg-white rounded-3xl px-6 py-6 shadow-[0_2px_4px_0px_rgba(0,0,0,0.12)] max-h-[calc(100dvh-2.5rem)] overflow-y-auto`
   - Move existing content (heading, subtitle/confirmation, tabs, ErrorBanner, tabpanel) inside the inner div; close button stays absolute on the outer (relative) FocusTrap.
   - Below the inner div, inside the outer: bottom prompt (only when `pendingConfirmation === null`):
     sign-in tab → `New to Citadel?` + button "Create an account" → `handleSwitchMode("register")`;
     register tab → `Already have an account?` + button "Sign in" → `handleSwitchMode("sign_in")`.
     Style: `flex items-center justify-center gap-1.5 pt-4 pb-2 text-sm text-neutral-500`, prompt button `font-semibold text-[#2252D6] hover:underline underline-offset-4`.
4. Remove nothing else; keep `p-8` content padding replaced by inner `px-6 py-6` (adjust only as needed so existing spacing/tests still pass).

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/components/auth/`
Expected: PASS — all existing contract tests (tabs by role, labels, dialog, focus trap, submit) plus the 3 new tests.

- [ ] **Step 5: Commit**

```bash
git add src/components/auth/AuthModal.tsx src/components/auth/AuthModal.test.tsx
git commit -m "feat(auth): restyle modal to auth-01 nested card, drop social row"
```

### Task 3: Verification

- [ ] **Step 1:** `npx vitest run src/components/auth/` — all pass.
- [ ] **Step 2:** `npx tsc --noEmit && npx eslint src/components/auth/AuthModal.tsx src/components/auth/AuthFormControls.tsx` — clean.
- [ ] **Step 3:** Browser check on the running dev server (`http://localhost:3002`): open `#/auth/login`, screenshot sign-in + register views; confirm auth-01 nested-card structure in Citadel colors, no social buttons/divider, prompt switches tabs, register form scrolls within the panel on a mobile viewport, submit validation still fires. Repeat for the **landlord** variant (Profile → Landlord Mode toggle register popup, and/or landlord login surface): same nested-card design, landlord copy/fields (phone required, business name), no social row.
- [ ] **Step 4:** `git diff --stat` review — only the two component files + tests changed (plus this plan/spec docs).
