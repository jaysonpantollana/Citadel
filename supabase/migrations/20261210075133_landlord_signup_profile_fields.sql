-- Landlord signup: persist phone + business_name supplied by the landlord
-- registration form (supabaseAuth signUp metadata). Applied to the live
-- Citadel project via MCP (version 20261210075133); kept here so the repo
-- stays the source of truth. Idempotent: safe to re-run.

alter table public.profiles
  add column if not exists business_name text;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_requested text := coalesce(new.raw_user_meta_data ->> 'role', 'tenant');
begin
  insert into public.profiles (id, full_name, avatar_url, phone, business_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url',
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    nullif(new.raw_user_meta_data ->> 'business_name', ''),
    case when v_requested = 'landlord' then 'landlord'::public.user_role
         else 'tenant'::public.user_role end
  );
  return new;
end;
$$;
