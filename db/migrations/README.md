# Migrations moved

These migrations now live in [`supabase/migrations/`](../../supabase/migrations/) —
the Supabase CLI only manages SQL from that directory (`supabase db push`, `supabase migration list`).

- `0001_init.sql` — core schema (applied to the live project 2026-12-04 via SQL editor)
- `0002_rls_storage.sql` — RLS + storage policies (applied to the live project 2026-12-04 via SQL editor)
- `0003_seed.sql` — seed data

The ERD stays here: [`../ERD.md`](../ERD.md).
