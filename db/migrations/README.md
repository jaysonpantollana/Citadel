# Migrations moved

These migrations now live in [`supabase/migrations/`](../../supabase/migrations/) —
the Supabase CLI only manages SQL from that directory (`supabase db push`, `supabase migration list`).

Filenames follow the CLI's `<timestamp>_name.sql` convention, matching the versions
recorded in the live project's migration history:

- `20261204134928_init.sql` — core schema (applied to the live project 2026-12-04 via Supabase MCP)
- `20261204134937_rls_storage.sql` — RLS + storage policies (applied 2026-12-04 via Supabase MCP)
- `20261204135438_seed.sql` — seed data (applied 2026-12-04 via Supabase MCP)
- `20261210180000_property_images_user_folder.sql` — property-images write policies also allow the landlord's own `<user_id>/` folder (applied 2026-12-10 via Supabase MCP)

Notes:

- The original names were `0001_init.sql` / `0002_rls_storage.sql` / `0003_seed.sql`;
  renamed 2026-12-05 so `supabase db push` sees them as already applied.
- Two bugs were fixed before the seed applied: a `uuid`/`text` cast in the
  `auth.users` insert and a malformed UUID literal (11 chars instead of 12).
- `handle_new_user()` in the init migration had a column/value mismatch
  (`phone` listed but never supplied); fixed in-file and patched live with
  `CREATE OR REPLACE`.

The ERD stays here: [`../ERD.md`](../ERD.md).
