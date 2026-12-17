-- ============================================================
-- Citadel — landlord tenant admission
-- 20261218120000_landlord_tenant_admission.sql
-- Lets a landlord admit (approve -> active) a tenant into their
-- listing, finds a registered tenant by email, adds a tenant
-- directly, and notifies both sides on every booking decision.
-- The notification inserts run in SECURITY DEFINER triggers
-- because notifications RLS only allows users to insert rows
-- for themselves.
-- ============================================================

-- ------------------------------------------------------------
-- 1. Only the property owner (or an admin) may decide a booking.
--    A tenant may only cancel their own pending/approved booking.
--    auth.uid() IS NULL = migration/service-role context: trusted.
-- ------------------------------------------------------------
create or replace function public.guard_booking_decision()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op <> 'UPDATE' then
    return new;
  end if;

  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  if new.status is distinct from old.status then
    if public.owns_room(new.room_id) then
      if new.status in ('approved','active','rejected','completed','cancelled') then
        new.decided_at := coalesce(new.decided_at, now());
      end if;
      return new;
    end if;

    if old.tenant_id = auth.uid()
       and new.status = 'cancelled'
       and old.status in ('pending','approved') then
      return new;
    end if;

    raise exception 'Only the landlord can admit or decide a booking';
  end if;

  return new;
end;
$$;

drop trigger if exists t_bookings_guard_decision on public.bookings;
create trigger t_bookings_guard_decision
  before update on public.bookings
  for each row execute function public.guard_booking_decision();

-- ------------------------------------------------------------
-- 2. Notify tenant/landlord on booking creation and decisions.
-- ------------------------------------------------------------
create or replace function public.notify_booking_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  v_title text;
  v_target uuid;
  v_type public.notification_type;
  v_subject text;
  v_body text;
begin
  select p.owner_id, p.title into v_owner, v_title
  from public.rooms r
  join public.properties p on p.id = r.property_id
  where r.id = coalesce(new.room_id, old.room_id);

  if tg_op = 'INSERT' then
    if new.status = 'pending' then
      v_target := v_owner;
      v_type := 'booking_request';
      v_subject := 'New rental application';
      v_body := 'A tenant applied for ' || coalesce(v_title, 'your listing')
        || '. Review and admit them from your Tenants page.';
    else
      v_target := new.tenant_id;
      v_type := 'booking_update';
      v_subject := 'You are admitted as a tenant';
      v_body := 'Your landlord admitted you to ' || coalesce(v_title, 'a listing')
        || '. Move-in date: ' || new.move_in_date::text || '.';
    end if;
    if v_target is not null then
      insert into public.notifications (user_id, type, title, body, link)
      values (v_target, v_type, v_subject, v_body, '/profile');
    end if;
    return new;
  end if;

  if new.status is distinct from old.status then
    -- Tenant cancelling notifies the landlord; everything else
    -- notifies the tenant about the landlord's decision.
    if new.status = 'cancelled' and auth.uid() is not null
       and auth.uid() = old.tenant_id and not public.is_admin() then
      v_target := v_owner;
      v_subject := 'Booking cancelled by tenant';
      v_body := 'The tenant cancelled their booking for '
        || coalesce(v_title, 'your listing') || '.';
    else
      v_target := new.tenant_id;
      v_subject := case new.status
        when 'approved' then 'Booking approved'
        when 'active' then 'You are admitted as a tenant'
        when 'rejected' then 'Booking declined'
        when 'completed' then 'Stay completed'
        when 'cancelled' then 'Booking cancelled'
        else 'Booking updated'
      end;
      v_body := case new.status
        when 'approved' then 'You were approved for ' || coalesce(v_title, 'a listing') || '.'
        when 'active' then 'You are now admitted as a tenant of ' || coalesce(v_title, 'a listing') || '. Move-in date: ' || new.move_in_date::text || '.'
        when 'rejected' then 'Your application for ' || coalesce(v_title, 'a listing') || ' was declined by the landlord.'
        when 'completed' then 'Your stay at ' || coalesce(v_title, 'a listing') || ' has been marked completed.'
        when 'cancelled' then 'Your booking for ' || coalesce(v_title, 'a listing') || ' was cancelled by the landlord.'
        else 'Your booking status changed to ' || new.status::text || '.'
      end;
    end if;
    v_type := 'booking_update';
    if v_target is not null then
      insert into public.notifications (user_id, type, title, body, link)
      values (v_target, v_type, v_subject, v_body, '/profile');
    end if;
  end if;

  return coalesce(new, old);
end;
$$;

drop trigger if exists t_bookings_notify on public.bookings;
create trigger t_bookings_notify
  after insert or update of status on public.bookings
  for each row execute function public.notify_booking_change();

-- ------------------------------------------------------------
-- 3. Landlord decides a booking (admit / reject / complete...).
--    Capacity is re-checked under a room lock so the last bed
--    cannot be double-admitted.
-- ------------------------------------------------------------
create or replace function public.set_booking_status(
  p_booking_id uuid,
  p_status public.booking_status
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
  v_room public.rooms%rowtype;
  v_reserved integer;
  v_allowed boolean;
begin
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Booking not found';
  end if;

  if auth.uid() is not null and not public.is_admin()
     and not public.owns_room(v_booking.room_id) then
    raise exception 'Only the landlord of this listing can decide this booking';
  end if;

  v_allowed := case
    when v_booking.status = 'pending'
      and p_status in ('approved','active','rejected','cancelled') then true
    when v_booking.status = 'approved'
      and p_status in ('active','cancelled') then true
    when v_booking.status = 'active'
      and p_status in ('completed','cancelled') then true
    else false
  end;
  if not v_allowed then
    raise exception 'Cannot move a % booking to %', v_booking.status, p_status;
  end if;

  if p_status in ('approved','active')
     and v_booking.status not in ('approved','active') then
    select * into v_room from public.rooms where id = v_booking.room_id for update;
    if not found then
      raise exception 'Room not found';
    end if;
    if v_room.status = 'maintenance' then
      raise exception 'Room is under maintenance';
    end if;
    select count(*) into v_reserved
    from public.bookings
    where room_id = v_booking.room_id
      and status in ('pending','approved','active')
      and id <> v_booking.id;
    if v_reserved + 1 > v_room.capacity then
      raise exception 'No beds left in this room';
    end if;
  end if;

  update public.bookings
  set status = p_status, decided_at = now()
  where id = p_booking_id
  returning * into v_booking;

  return v_booking;
end;
$$;

-- ------------------------------------------------------------
-- 4. Landlord looks up a registered tenant by account email.
--    Profiles RLS hides other users, so the lookup runs
--    SECURITY DEFINER and only returns tenant accounts.
-- ------------------------------------------------------------
create or replace function public.landlord_find_tenant(p_email text)
returns table (id uuid, full_name text, phone text)
language plpgsql
security definer
set search_path = public
stable
as $$
begin
  if auth.uid() is null or not public.is_landlord() then
    raise exception 'Only landlords can look up tenants';
  end if;

  return query
  select p.id, p.full_name, p.phone
  from auth.users u
  join public.profiles p on p.id = u.id
  where lower(u.email) = lower(trim(p_email))
    and p.role = 'tenant';
end;
$$;

-- ------------------------------------------------------------
-- 5. Landlord admits a registered tenant directly (no pending
--    application): creates an active booking with price snapshots.
-- ------------------------------------------------------------
create or replace function public.landlord_add_tenant(
  p_room_id uuid,
  p_tenant_id uuid,
  p_move_in_date date,
  p_duration_months integer default 1
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms%rowtype;
  v_reserved integer;
  v_booking public.bookings%rowtype;
begin
  if p_room_id is null or p_tenant_id is null or p_move_in_date is null then
    raise exception 'room_id, tenant_id and move_in_date are required';
  end if;
  if p_duration_months between 1 and 24 is not true then
    raise exception 'duration_months must be between 1 and 24';
  end if;
  if auth.uid() is not null and not public.is_admin()
     and not public.owns_room(p_room_id) then
    raise exception 'You can only add tenants to your own listings';
  end if;
  if not exists (select 1 from public.profiles where id = p_tenant_id and role = 'tenant') then
    raise exception 'Tenant account not found';
  end if;

  select * into v_room from public.rooms where id = p_room_id for update;
  if not found then
    raise exception 'Room not found';
  end if;
  if v_room.status = 'maintenance' then
    raise exception 'Room is under maintenance';
  end if;

  select count(*) into v_reserved
  from public.bookings
  where room_id = p_room_id and status in ('pending','approved','active');
  if v_reserved + 1 > v_room.capacity then
    raise exception 'No beds left in this room';
  end if;

  if exists (
    select 1 from public.bookings
    where tenant_id = p_tenant_id and room_id = p_room_id
      and status in ('pending','approved','active')
  ) then
    raise exception 'This tenant already has an active booking for this room';
  end if;

  insert into public.bookings (
    room_id, tenant_id, move_in_date, duration_months,
    monthly_price_snapshot, deposit_snapshot, status, decided_at
  ) values (
    p_room_id, p_tenant_id, p_move_in_date, p_duration_months,
    v_room.monthly_price, v_room.deposit_amount, 'active', now()
  )
  returning * into v_booking;

  return v_booking;
end;
$$;

-- ------------------------------------------------------------
-- 6. Grants
-- ------------------------------------------------------------
revoke execute on function public.set_booking_status(uuid, public.booking_status) from public, anon;
revoke execute on function public.landlord_find_tenant(text) from public, anon;
revoke execute on function public.landlord_add_tenant(uuid, uuid, date, integer) from public, anon;

grant execute on function public.set_booking_status(uuid, public.booking_status)
  to authenticated, service_role;
grant execute on function public.landlord_find_tenant(text)
  to authenticated, service_role;
grant execute on function public.landlord_add_tenant(uuid, uuid, date, integer)
  to authenticated, service_role;
