# Security TODO — manual follow-ups

> Status note: `.env` is already untracked going forward (commit `8158355`
> "fix: remediate security audit findings"; verified with
> `git ls-files -- .env` returning empty on branch `audit-fixes`). The
> history purge below is still pending — `.env` exists in older commits
> reachable from `--all`, so the file's previous contents must be treated
> as compromised until the purge and the key rotations are done.
>
> No secret values belong in this file. Rotate keys in their dashboards
> and update only the local (untracked) `.env` — never commit real values.

## 1. Rotate exposed keys (do this first)

A credential that has appeared in git history must be treated as
compromised, even after the file is untracked or purged:

- [ ] **PENSYVE_API_KEY** — revoke/rotate it in the Pensyve dashboard,
      then put the new value in the local `.env` only. It is a
      server-only secret: never prefix it with `VITE_` (Vite would ship
      it to the browser) and never commit it.
- [ ] **MapTiler API key** (`VITE_MAPTILER_API_KEY`) — rotate it in the
      MapTiler dashboard, then update the local `.env` only. Note this
      key is exposed to the browser by design (`VITE_*` vars are inlined
      into the client bundle), so the domain restriction in §3 is the
      real mitigation — rotation alone does not make it secret.
- [ ] Confirm the old values no longer work (revoked), not merely that
      new ones were issued alongside them.

## 2. Purge `.env` from git history

Untracking (done in `8158355`) does not remove past commits. This step
rewrites history on every branch/ref, so coordinate timing with anyone
who has the repo cloned.

> **Warning:** `--invert-paths` is essential. `git filter-repo
--path .env --force` alone keeps _only_ `.env` and deletes everything
> else; `--invert-paths` inverts that to remove `.env` and keep the
> rest of the tree.

1. Delete local agent checkpoint refs first — they are extra refs that
   still point at history containing `.env` and would survive / be
   rewritten inconsistently:

   ```sh
   git for-each-ref refs/agents
   # delete each ref listed above, e.g.:
   git for-each-ref --format='%(refname)' refs/agents | while read ref; do
     git update-ref -d "$ref"
   done
   ```

2. Run the purge (requires `git-filter-repo`; this rewrites all refs
   and removes the `origin` remote by design):

   ```sh
   git filter-repo --path .env --invert-paths --force
   ```

3. Re-add `origin` afterwards:

   ```sh
   git remote add origin <origin-url>
   ```

4. Verify the purge is complete — this must print nothing:

   ```sh
   git log --all -- .env
   ```

5. Publish the rewritten history (force-with-lease, so the push still
   fails if someone pushed in the meantime):

   ```sh
   git push --force-with-lease origin --all
   ```

6. Collaborators must **re-clone** the repository. Do not tell them to
   `git pull` — pulling rewritten history onto an old clone merges the
   two incompatible histories and can resurrect the purged commits.

7. Re-check after the push that `git log --all -- .env` is still empty
   on a fresh clone.

## 3. Restrict the MapTiler key by domain

In the MapTiler dashboard key settings, restrict the (rotated) key to
only the origins the app actually runs on:

- the production domain: `https://<prod-domain>`
- local development: `http://localhost:3002`

Remove any leftover wildcard/unrestricted referrer allowance.

## 4. Supabase Auth redirect allowlist

In the Supabase dashboard (Authentication → URL Configuration →
Redirect URLs), allowlist the password-reset redirect the app uses:

- `http://localhost:3002/auth/reset-password`
- `https://<prod-domain>/auth/reset-password`

Without these entries Supabase will not redirect back to the app after
a password-reset email link is followed.

## Dependency audit

Checked 2026-12-16 (document-only — no `npm audit fix` / install run):

- `npm audit` → **0 vulnerabilities**
- `npm audit --omit=dev` → **0 vulnerabilities**

Versions verified in `package.json` (the tree was already upgraded in
earlier commits on this branch):

- `@maptiler/sdk` 5.0.0 — `maplibre-gl` (6.11.2) comes in transitively
  via the SDK; it is not a direct dependency of this project.
- `react-router-dom` 7.18.7
- `zod` 4.6.7
