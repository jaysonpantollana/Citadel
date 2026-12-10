-- Landlord profile social links: URLs the landlord provides in Edit Profile,
-- shown as icons on their listing pages (alongside name/avatar/phone, which
-- already live on profiles). Idempotent: safe to re-run.

alter table public.profiles
  add column if not exists facebook_url  text,
  add column if not exists instagram_url text,
  add column if not exists x_url         text,
  add column if not exists tiktok_url    text;
