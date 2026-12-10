-- Landlord contact on listing pages: getListing read the owner from
-- public.profiles, but profiles RLS (own-or-admin only) returns no row for
-- visitors, so the landlord avatar/name/phone never rendered.
-- Expose phone + socials through public_profiles (already anon/authenticated
-- readable) for LANDLORDS only — tenant phones stay private.

create or replace view public.public_profiles as
select
  p.id,
  p.full_name,
  p.avatar_url,
  p.is_verified,
  p.role,
  p.created_at,
  case when p.role = 'landlord' then p.phone end as phone,
  case when p.role = 'landlord' then p.facebook_url end as facebook_url,
  case when p.role = 'landlord' then p.instagram_url end as instagram_url,
  case when p.role = 'landlord' then p.x_url end as x_url,
  case when p.role = 'landlord' then p.tiktok_url end as tiktok_url
from public.profiles p;

grant select on public.public_profiles to anon, authenticated;
