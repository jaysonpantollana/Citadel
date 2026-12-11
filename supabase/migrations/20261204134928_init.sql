-- ============================================================
-- Citadel — Boarding House / Room / Bedspace Rentals
-- 20261204134928_init.sql — core schema (formerly 0001_init.sql)
-- Runs top-to-bottom in the Supabase SQL editor with zero errors.
-- Order: extensions → enums → tables → constraints → indexes
--        → triggers → functions → views
-- ============================================================

-- ------------------------------------------------------------
-- 1. EXTENSIONS
-- ------------------------------------------------------------
create schema if not exists extensions;
-- IF NOT EXISTS: projects created before schema-aware extensions already have pgcrypto in public.
create extension if not exists pgcrypto with schema extensions;

-- ------------------------------------------------------------
-- 2. ENUMS
-- ------------------------------------------------------------
create type public.user_role          as enum ('tenant','landlord','admin');
create type public.property_type      as enum ('boarding_house','apartment','dormitory','house','studio');
create type public.gender_policy      as enum ('any','male_only','female_only');
create type public.property_status    as enum ('draft','pending_review','published','archived');
create type public.room_type          as enum ('bedspace','shared','private','studio');
create type public.room_status        as enum ('available','full','maintenance');
create type public.amenity_category   as enum ('connectivity','comfort','kitchen','bathroom','laundry','parking','security','other');
create type public.viewing_status     as enum ('pending','approved','declined','completed','cancelled');
create type public.booking_status     as enum ('pending','approved','rejected','active','completed','cancelled');
create type public.payment_type       as enum ('deposit','advance','monthly_rent','refund');
create type public.payment_method     as enum ('cash','gcash','maya','bank_transfer');
create type public.payment_status     as enum ('pending','paid','failed','refunded');
create type public.review_target_type as enum ('profile','property','room','review','message');
create type public.report_status      as enum ('pending','reviewed','resolved','dismissed');
create type public.verification_doc_type as enum ('government_id','school_id','company_id','proof_of_address');
create type public.verification_status   as enum ('pending','approved','rejected');
create type public.notification_type  as enum ('booking_request','booking_update','viewing_request','viewing_update','message','review','payment','verification','system');

-- ------------------------------------------------------------
-- 3. TABLES
-- ------------------------------------------------------------

-- Profile is a projection of the auth user: deleting the auth user must
-- delete the profile, hence ON DELETE CASCADE on the auth.users FK.
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '',
  avatar_url  text,
  phone       text,
  bio         text,
  role        public.user_role not null default 'tenant',
  is_verified boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint chk_profiles_full_name check (char_length(full_name) between 0 and 120)
);

create table public.amenities (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  icon        text,
  category    public.amenity_category not null default 'other',
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.properties (
  id               uuid primary key default gen_random_uuid(),
  -- Cascade: a deleted landlord account must not leave orphan listings.
  owner_id         uuid not null references public.profiles (id) on delete cascade,
  title            text not null,
  description      text not null default '',
  property_type    public.property_type not null,
  address          text not null,
  barangay         text not null,
  city             text not null,
  province         text not null default 'Lanao del Norte',
  lat              double precision check (lat is null or lat between -90 and 90),
  lng              double precision check (lng is null or lng between -180 and 180),
  nearby_landmarks text,
  gender_policy    public.gender_policy not null default 'any',
  curfew_time      time,
  status           public.property_status not null default 'draft',
  is_featured      boolean not null default false,
  -- Maintained by recalc_property_rating(); never written by clients.
  rating_avg       numeric(3,2) not null default 0,
  review_count     integer not null default 0,
  -- Generated FTS column: immutable to_tsvector(regconfig, text) only.
  search_tsv       tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(address, '') || ' ' || coalesce(barangay, '') || ' ' || coalesce(city, '')), 'C') ||
    setweight(to_tsvector('english', coalesce(nearby_landmarks, '')), 'D')
  ) stored,
  deleted_at       timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint chk_properties_rating check (rating_avg >= 0 and rating_avg <= 5),
  constraint chk_properties_review_count check (review_count >= 0),
  constraint chk_properties_title check (char_length(title) between 3 and 200)
);

create table public.rooms (
  id                 uuid primary key default gen_random_uuid(),
  -- Cascade: rooms are part of the listing aggregate, they do not outlive it.
  property_id        uuid not null references public.properties (id) on delete cascade,
  name               text not null,
  room_type          public.room_type not null,
  capacity           integer not null default 1,
  occupied_count     integer not null default 0,
  monthly_price      numeric(10,2) not null,
  deposit_amount     numeric(10,2) not null default 0,
  advance_months     integer not null default 0,
  size_sqm           numeric(6,2),
  utilities_included text[] not null default '{}',
  available_from     date,
  status             public.room_status not null default 'available',
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint uq_rooms_property_name unique (property_id, name),
  constraint chk_rooms_capacity check (capacity >= 1),
  constraint chk_rooms_occupied check (occupied_count >= 0 and occupied_count <= capacity),
  constraint chk_rooms_price check (monthly_price >= 0),
  constraint chk_rooms_deposit check (deposit_amount >= 0),
  constraint chk_rooms_advance check (advance_months >= 0 and advance_months <= 12),
  constraint chk_rooms_size check (size_sqm is null or size_sqm > 0)
);

create table public.property_images (
  id           uuid primary key default gen_random_uuid(),
  property_id  uuid not null references public.properties (id) on delete cascade,
  storage_path text not null,
  sort_order   integer not null default 0,
  is_cover     boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint uq_property_images_path unique (property_id, storage_path)
);

create table public.room_images (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references public.rooms (id) on delete cascade,
  storage_path text not null,
  sort_order  integer not null default 0,
  is_cover    boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint uq_room_images_path unique (room_id, storage_path)
);

create table public.property_amenities (
  property_id uuid not null references public.properties (id) on delete cascade,
  amenity_id  uuid not null references public.amenities (id) on delete cascade,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (property_id, amenity_id)
);

create table public.room_amenities (
  room_id    uuid not null references public.rooms (id) on delete cascade,
  amenity_id uuid not null references public.amenities (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (room_id, amenity_id)
);

create table public.house_rules (
  id          uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  rule_text   text not null,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint chk_house_rules_text check (char_length(rule_text) between 2 and 500)
);

-- Composite PK: the (user, property) pair is the identity, so no surrogate id.
create table public.favorites (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  property_id uuid not null references public.properties (id) on delete cascade,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (user_id, property_id)
);

create table public.viewing_requests (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references public.profiles (id) on delete cascade,
  property_id       uuid not null references public.properties (id) on delete cascade,
  requested_datetime timestamptz not null,
  status            public.viewing_status not null default 'pending',
  note              text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint chk_viewing_note check (note is null or char_length(note) <= 1000)
);

create table public.bookings (
  id                    uuid primary key default gen_random_uuid(),
  -- RESTRICT: payments and reviews hang off a booking; deleting a room must
  -- never silently destroy rental history. Archive the room instead.
  room_id               uuid not null references public.rooms (id) on delete restrict,
  -- Cascade: a deleted tenant account takes its bookings with it.
  tenant_id             uuid not null references public.profiles (id) on delete cascade,
  move_in_date          date not null,
  duration_months       integer not null default 1,
  monthly_price_snapshot numeric(10,2) not null,
  deposit_snapshot      numeric(10,2) not null default 0,
  status                public.booking_status not null default 'pending',
  note                  text,
  decided_at            timestamptz,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  constraint chk_bookings_duration check (duration_months between 1 and 24),
  constraint chk_bookings_price check (monthly_price_snapshot >= 0),
  constraint chk_bookings_deposit check (deposit_snapshot >= 0)
);

create table public.payments (
  id           uuid primary key default gen_random_uuid(),
  -- Cascade: a payment without its booking is meaningless; account deletion
  -- must export financial history first (documented operational rule).
  booking_id   uuid not null references public.bookings (id) on delete cascade,
  amount       numeric(10,2) not null,
  type         public.payment_type not null,
  method       public.payment_method not null default 'gcash',
  status       public.payment_status not null default 'pending',
  reference_no text,
  proof_path   text,
  due_date     date,
  paid_at      timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint chk_payments_amount check (amount >= 0)
);

create table public.reviews (
  id                 uuid primary key default gen_random_uuid(),
  -- One review per completed stay (spec): enforced by unique + trigger.
  booking_id         uuid not null references public.bookings (id) on delete cascade,
  reviewer_id        uuid not null references public.profiles (id) on delete cascade,
  property_id        uuid not null references public.properties (id) on delete cascade,
  rating_overall     integer not null,
  rating_cleanliness integer not null,
  rating_location    integer not null,
  rating_value       integer not null,
  comment            text not null default '',
  landlord_reply     text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint uq_reviews_booking unique (booking_id),
  constraint chk_reviews_overall check (rating_overall between 1 and 5),
  constraint chk_reviews_cleanliness check (rating_cleanliness between 1 and 5),
  constraint chk_reviews_location check (rating_location between 1 and 5),
  constraint chk_reviews_value check (rating_value between 1 and 5),
  constraint chk_reviews_comment check (char_length(comment) between 0 and 3000),
  constraint chk_reviews_reply check (landlord_reply is null or char_length(landlord_reply) <= 1500)
);

create table public.conversations (
  id              uuid primary key default gen_random_uuid(),
  -- SET NULL: the chat history stays reachable even if the listing disappears.
  property_id     uuid references public.properties (id) on delete set null,
  created_by      uuid not null references public.profiles (id) on delete cascade,
  last_message_at timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table public.conversation_participants (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id         uuid not null references public.profiles (id) on delete cascade,
  last_read_at    timestamptz,
  joined_at       timestamptz not null default now(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create table public.messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id       uuid not null references public.profiles (id) on delete cascade,
  body            text not null,
  read_at         timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint chk_messages_body check (char_length(body) between 1 and 5000)
);

create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  type       public.notification_type not null,
  title      text not null,
  body       text,
  link       text,
  is_read    boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_notifications_title check (char_length(title) between 1 and 200)
);

create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type public.review_target_type not null,
  -- Polymorphic target (profile/property/room/review/message): a single FK is
  -- impossible, so integrity is enforced by the insert policy + admin review.
  target_id   uuid not null,
  reason      text not null,
  status      public.report_status not null default 'pending',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint chk_reports_reason check (char_length(reason) between 5 and 1000)
);

create table public.verification_documents (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  doc_type     public.verification_doc_type not null,
  storage_path text not null unique,
  status       public.verification_status not null default 'pending',
  -- SET NULL: removing the reviewer must not destroy the submitted document.
  reviewed_by  uuid references public.profiles (id) on delete set null,
  review_note  text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 4. CONSTRAINTS (cross-table / partial uniques)
-- ------------------------------------------------------------

-- Exactly one cover image per property and per room.
create unique index uq_property_images_cover on public.property_images (property_id) where is_cover;
create unique index uq_room_images_cover on public.room_images (room_id) where is_cover;

-- A tenant cannot hold two active reservations for the same room.
create unique index uq_bookings_tenant_room_active
  on public.bookings (tenant_id, room_id)
  where status in ('pending','approved','active');

-- A landlord cannot double-book the same viewing slot for the same property.
create unique index uq_viewing_unique_slot
  on public.viewing_requests (tenant_id, property_id, requested_datetime)
  where status = 'pending';

-- ------------------------------------------------------------
-- 5. INDEXES (FKs, hot filters, geo, full-text)
-- ------------------------------------------------------------

-- properties
create index idx_properties_owner on public.properties (owner_id);
create index idx_properties_city on public.properties (lower(city));
create index idx_properties_barangay on public.properties (city, barangay);
create index idx_properties_status on public.properties (status, created_at desc) where deleted_at is null;
create index idx_properties_type on public.properties (property_type);
create index idx_properties_featured on public.properties (is_featured, rating_avg desc) where deleted_at is null and status = 'published';
create index idx_properties_geo on public.properties (lat, lng);
create index idx_properties_rating on public.properties (rating_avg desc, review_count desc);
create index idx_properties_search on public.properties using gin (search_tsv);
create index idx_properties_created on public.properties (created_at desc);

-- rooms
create index idx_rooms_property on public.rooms (property_id);
create index idx_rooms_property_status on public.rooms (property_id, status);
create index idx_rooms_price on public.rooms (monthly_price);
create index idx_rooms_type on public.rooms (room_type);
create index idx_rooms_available_price on public.rooms (monthly_price) where status = 'available';

-- images / rules / joins
create index idx_property_images_property on public.property_images (property_id, sort_order);
create index idx_room_images_room on public.room_images (room_id, sort_order);
create index idx_house_rules_property on public.house_rules (property_id, sort_order);
create index idx_property_amenities_amenity on public.property_amenities (amenity_id);
create index idx_room_amenities_amenity on public.room_amenities (amenity_id);
create index idx_amenities_category on public.amenities (category, sort_order);

-- user activity
create index idx_favorites_user on public.favorites (user_id, created_at desc);
create index idx_favorites_property on public.favorites (property_id);
create index idx_viewings_tenant on public.viewing_requests (tenant_id, status);
create index idx_viewings_property on public.viewing_requests (property_id, status);
create index idx_viewings_status on public.viewing_requests (status, requested_datetime);

-- bookings / payments
create index idx_bookings_room on public.bookings (room_id);
create index idx_bookings_room_status on public.bookings (room_id, status);
create index idx_bookings_tenant on public.bookings (tenant_id, status);
create index idx_bookings_created on public.bookings (created_at desc);
create index idx_payments_booking on public.payments (booking_id);
create index idx_payments_status on public.payments (status, due_date);
create index idx_payments_due on public.payments (due_date) where status = 'pending';

-- reviews / moderation
create index idx_reviews_property on public.reviews (property_id, created_at desc);
create index idx_reviews_reviewer on public.reviews (reviewer_id);

-- messaging
create index idx_conversations_property on public.conversations (property_id);
create index idx_conversations_creator on public.conversations (created_by);
create index idx_conversations_last_message on public.conversations (last_message_at desc nulls last);
create index idx_conversation_participants_user on public.conversation_participants (user_id);
create index idx_messages_conversation on public.messages (conversation_id, created_at);
create index idx_notifications_user_unread on public.notifications (user_id, created_at desc) where is_read = false;
create index idx_notifications_user on public.notifications (user_id, created_at desc);
create index idx_reports_reporter on public.reports (reporter_id);
create index idx_reports_status on public.reports (status, created_at desc);
create index idx_reports_target on public.reports (target_type, target_id);
create index idx_verification_user on public.verification_documents (user_id);
create index idx_verification_status on public.verification_documents (status, created_at);

-- ------------------------------------------------------------
-- 6. FUNCTIONS  (helpers first — policies and triggers depend on them)
-- ------------------------------------------------------------

-- Reads the profiles table (never user-editable JWT metadata).
-- SECURITY DEFINER so policy checks do not recurse through profiles RLS.
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.is_landlord()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('landlord','admin')
  );
$$;

create or replace function public.owns_property(p_property_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.properties
    where id = p_property_id and owner_id = auth.uid()
  );
$$;

-- True for published, non-deleted listings, their owner, or an admin.
create or replace function public.can_read_property(p_property_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select p_property_id is not null and (
    exists (
      select 1 from public.properties
      where id = p_property_id and status = 'published' and deleted_at is null
    )
    or public.owns_property(p_property_id)
    or public.is_admin()
  );
$$;

create or replace function public.owns_room(p_room_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.rooms r
    join public.properties p on p.id = r.property_id
    where r.id = p_room_id and p.owner_id = auth.uid()
  );
$$;

create or replace function public.can_read_room(p_room_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select p_room_id is not null and (
    exists (
      select 1 from public.rooms r
      join public.properties p on p.id = r.property_id
      where r.id = p_room_id and p.status = 'published' and p.deleted_at is null
    )
    or public.owns_room(p_room_id)
    or public.is_admin()
  );
$$;

create or replace function public.booking_room_id(p_booking_id uuid)
returns uuid
language sql
security definer
set search_path = public
stable
as $$
  select room_id from public.bookings where id = p_booking_id;
$$;

-- Tenant of the booking, or landlord of the booked room's property, or admin.
create or replace function public.owns_booking(p_booking_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select public.is_admin()
    or exists (
      select 1 from public.bookings b
      where b.id = p_booking_id and b.tenant_id = auth.uid()
    )
    or exists (
      select 1 from public.bookings b
      join public.rooms r on r.id = b.room_id
      join public.properties p on p.id = r.property_id
      where b.id = p_booking_id and p.owner_id = auth.uid()
    );
$$;

create or replace function public.is_conversation_member(p_conversation_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select p_conversation_id is not null and (
    public.is_admin()
    or exists (
      select 1 from public.conversation_participants cp
      where cp.conversation_id = p_conversation_id and cp.user_id = auth.uid()
    )
  );
$$;

-- Generic updated_at maintenance for every table that has the column.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Creates the profile row on signup. Role is NEVER taken from client metadata
-- unless it is 'landlord' — self-service admins would be a privilege escalation.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_requested text := coalesce(new.raw_user_meta_data ->> 'role', 'tenant');
begin
  insert into public.profiles (id, full_name, avatar_url, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url',
    case when v_requested = 'landlord' then 'landlord'::public.user_role
         else 'tenant'::public.user_role end
  );
  return new;
end;
$$;

-- A user can never change their own role (or self-verify).
-- auth.uid() IS NULL means migrations/service-role context: trusted, allowed.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'Role changes require an administrator';
    end if;
    if new.is_verified is distinct from old.is_verified then
      raise exception 'Verification status is managed by administrators';
    end if;
  end if;
  return new;
end;
$$;

-- Atomically keeps rooms.occupied_count and rooms.status in sync with bookings.
-- SECURITY DEFINER: booking inserts come from tenants who have no UPDATE grant
-- on rooms; the trigger must be able to write the room row.
create or replace function public.sync_room_occupancy()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room       uuid;
  v_capacity   integer;
  v_room_state public.room_status;
  v_occupied   integer;
  v_reserved   integer;
begin
  v_room := coalesce(new.room_id, old.room_id);
  select capacity, status into v_capacity, v_room_state
  from public.rooms where id = v_room;
  if not found then
    return coalesce(new, old);
  end if;

  -- occupied = tenants physically in the room (approved / active).
  select count(*) into v_occupied
  from public.bookings
  where room_id = v_room and status in ('approved','active');

  -- reserved = beds blocked for occupancy checks, pending included so a
  -- second tenant cannot reserve the last bed while the first is unreviewed.
  select count(*) into v_reserved
  from public.bookings
  where room_id = v_room and status in ('pending','approved','active');

  update public.rooms
  set occupied_count = v_occupied,
      status = case
        when v_room_state = 'maintenance' then 'maintenance'::public.room_status
        when v_reserved >= v_capacity        then 'full'::public.room_status
        else 'available'::public.room_status
      end,
      updated_at = now()
  where id = v_room;

  return coalesce(new, old);
end;
$$;

-- Reviews are only allowed on a completed booking by its own tenant.
-- auth.uid() IS NULL = migration/service-role context (trusted) for the identity
-- check only; the completed-booking rule is enforced for everyone.
create or replace function public.guard_review()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
  v_property uuid;
begin
  select * into v_booking from public.bookings where id = new.booking_id;
  if not found then
    raise exception 'Booking not found';
  end if;

  if v_booking.status <> 'completed' then
    raise exception 'Only completed stays can be reviewed';
  end if;

  if auth.uid() is not null then
    if new.reviewer_id is distinct from auth.uid() then
      raise exception 'You can only review your own stay';
    end if;
    if new.reviewer_id is distinct from v_booking.tenant_id then
      raise exception 'Only the booking tenant can review this stay';
    end if;
  end if;

  if tg_op = 'UPDATE' then
    if new.booking_id is distinct from old.booking_id
       or new.reviewer_id is distinct from old.reviewer_id then
      raise exception 'A review cannot be re-pointed to another booking';
    end if;
  end if;

  -- Derive the property from the booking so it can never disagree.
  select r.property_id into v_property from public.rooms r where r.id = v_booking.room_id;
  new.property_id := v_property;
  return new;
end;
$$;

-- Keeps properties.rating_avg / review_count correct on every review change.
create or replace function public.recalc_property_rating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_property uuid;
begin
  v_property := coalesce(new.property_id, old.property_id);
  update public.properties
  set rating_avg = coalesce(
        (select round(avg(r.rating_overall), 2)
         from public.reviews r where r.property_id = v_property), 0),
      review_count = (
        select count(*) from public.reviews r where r.property_id = v_property),
      updated_at = now()
  where id = v_property;
  return coalesce(new, old);
end;
$$;

-- Tenants may only attach a proof; landlords may settle status; admins do anything.
create or replace function public.guard_payment_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_landlord uuid;
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  select p.owner_id into v_landlord
  from public.bookings b
  join public.rooms r on r.id = b.room_id
  join public.properties p on p.id = r.property_id
  where b.id = old.booking_id;

  if auth.uid() = v_landlord then
    if new.amount is distinct from old.amount
       or new.booking_id is distinct from old.booking_id
       or new.type is distinct from old.type then
      raise exception 'Landlords cannot change payment amounts or type';
    end if;
    return new;
  end if;

  if new.amount is distinct from old.amount
     or new.booking_id is distinct from old.booking_id
     or new.type is distinct from old.type
     or new.method is distinct from old.method
     or new.due_date is distinct from old.due_date
     or new.status is distinct from old.status then
    raise exception 'Tenants can only attach payment proofs';
  end if;
  return new;
end;
$$;

-- Messages are immutable apart from read_at.
create or replace function public.guard_message_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.body is distinct from old.body
     or new.sender_id is distinct from old.sender_id
     or new.conversation_id is distinct from old.conversation_id then
    raise exception 'Messages are immutable';
  end if;
  return new;
end;
$$;

-- Tenants may resubmit documents while pending; only admins decide the outcome.
create or replace function public.guard_verification_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.status is distinct from old.status
       or new.reviewed_by is distinct from old.reviewed_by
       or new.review_note is distinct from old.review_note
       or new.user_id is distinct from old.user_id then
      raise exception 'Only administrators can review verification documents';
    end if;
  end if;
  return new;
end;
$$;

-- Atomic overbooking protection. SECURITY DEFINER because it must FOR UPDATE
-- the room row (requires UPDATE privilege tenants do not have).
create or replace function public.create_booking(
  p_room_id uuid,
  p_tenant_id uuid,
  p_move_in_date date,
  p_duration_months integer default 1,
  p_note text default null
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room      public.rooms%rowtype;
  v_property  public.properties%rowtype;
  v_reserved  integer;
  v_booking   public.bookings%rowtype;
begin
  if p_tenant_id is null or p_move_in_date is null or p_room_id is null then
    raise exception 'room_id, tenant_id and move_in_date are required';
  end if;
  if p_duration_months between 1 and 24 is not true then
    raise exception 'duration_months must be between 1 and 24';
  end if;
  if auth.uid() is not null and p_tenant_id <> auth.uid() and not public.is_admin() then
    raise exception 'You can only create a booking for yourself';
  end if;
  if not exists (select 1 from public.profiles where id = p_tenant_id and role = 'tenant') then
    raise exception 'Only tenants can book rooms';
  end if;

  -- Row lock serializes concurrent create_booking() calls on the same room.
  select * into v_room from public.rooms where id = p_room_id for update;
  if not found then
    raise exception 'Room not found';
  end if;
  if v_room.status = 'maintenance' then
    raise exception 'Room is under maintenance';
  end if;

  select * into v_property from public.properties where id = v_room.property_id;
  if v_property.deleted_at is not null or v_property.status <> 'published' then
    raise exception 'This listing is not open for booking';
  end if;

  select count(*) into v_reserved
  from public.bookings
  where room_id = p_room_id and status in ('pending','approved','active');

  if v_reserved + 1 > v_room.capacity then
    raise exception 'No beds left in this room';
  end if;

  -- Duplicate guard (matches uq_bookings_tenant_room_active).
  if exists (
    select 1 from public.bookings
    where tenant_id = p_tenant_id and room_id = p_room_id
      and status in ('pending','approved','active')
  ) then
    raise exception 'You already have an active booking for this room';
  end if;

  insert into public.bookings (
    room_id, tenant_id, move_in_date, duration_months,
    monthly_price_snapshot, deposit_snapshot, status, note
  ) values (
    p_room_id, p_tenant_id, p_move_in_date, p_duration_months,
    v_room.monthly_price, v_room.deposit_amount, 'pending', p_note
  )
  returning * into v_booking;

  return v_booking;
end;
$$;

-- Full search used by the frontend. All parameters are optional filters.
create or replace function public.search_properties(
  p_city text default null,
  p_min_price numeric default null,
  p_max_price numeric default null,
  p_room_type public.room_type default null,
  p_gender_policy public.gender_policy default null,
  p_amenities text[] default null,
  p_near_lat double precision default null,
  p_near_lng double precision default null,
  p_radius_km double precision default null,
  p_sort text default 'newest',
  p_limit integer default 20,
  p_offset integer default 0,
  p_query text default null
)
returns table (
  id uuid,
  title text,
  description text,
  property_type public.property_type,
  address text,
  barangay text,
  city text,
  lat double precision,
  lng double precision,
  gender_policy public.gender_policy,
  curfew_time time,
  is_featured boolean,
  rating_avg numeric,
  review_count integer,
  cover_image_path text,
  min_monthly_price numeric,
  available_room_count bigint,
  distance_km double precision,
  created_at timestamptz
)
language sql
set search_path = public
stable
as $$
  with matched as (
    select
      p.id, p.title, p.description, p.property_type, p.address, p.barangay,
      p.city, p.lat, p.lng, p.gender_policy, p.curfew_time, p.is_featured,
      p.rating_avg, p.review_count, p.created_at,
      -- Rooms that satisfy the room_type filter, aggregated per property.
      mr.min_price,
      mr.available_count,
      case
        when p_near_lat is not null and p_near_lng is not null
             and p.lat is not null and p.lng is not null
        then 6371.0 * acos(least(1.0, greatest(-1.0,
               sin(radians(p_near_lat)) * sin(radians(p.lat)) +
               cos(radians(p_near_lat)) * cos(radians(p.lat)) *
               cos(radians(p.lng) - radians(p_near_lng)))))
      end as distance_km
    from public.properties p
    left join lateral (
      select min(r.monthly_price) as min_price,
             count(*) filter (where r.status = 'available') as available_count
      from public.rooms r
      where r.property_id = p.id
        and (p_room_type is null or r.room_type = p_room_type)
    ) mr on true
    where p.deleted_at is null
      and p.status = 'published'
      and (p_city is null or lower(p.city) = lower(p_city))
      and (p_gender_policy is null or p.gender_policy = p_gender_policy)
      and (p_query is null or p.search_tsv @@ plainto_tsquery('english', p_query))
      -- Must carry ALL requested amenities.
      and (p_amenities is null or not exists (
        select 1 from unnest(p_amenities) as want(slug)
        where not exists (
          select 1
          from public.property_amenities pa
          join public.amenities a on a.id = pa.amenity_id
          where pa.property_id = p.id and a.slug = want.slug
        )
      ))
  ),
  filtered as (
    select m.*
    from matched m
    where (p_min_price is null or m.min_price >= p_min_price)
      and (p_max_price is null or m.min_price <= p_max_price)
      and (p_radius_km is null or m.distance_km is null or m.distance_km <= p_radius_km)
  )
  select
    f.id, f.title, f.description, f.property_type, f.address, f.barangay,
    f.city, f.lat, f.lng, f.gender_policy, f.curfew_time, f.is_featured,
    f.rating_avg, f.review_count,
    (select pi.storage_path from public.property_images pi
     where pi.property_id = f.id
     order by pi.is_cover desc, pi.sort_order
     limit 1) as cover_image_path,
    f.min_price as min_monthly_price,
    f.available_count as available_room_count,
    f.distance_km,
    f.created_at
  from filtered f
  where (p_max_price is null or f.min_price is not null)
  order by
    case when p_sort = 'price_asc'  then f.min_price end asc  nulls last,
    case when p_sort = 'price_desc' then f.min_price end desc nulls last,
    case when p_sort = 'rating'     then f.rating_avg end desc nulls last,
    case when p_sort = 'distance'   then f.distance_km end asc nulls last,
    case when p_sort not in ('price_asc','price_desc','rating','distance')
         then f.created_at end desc nulls last,
    f.created_at desc
  limit greatest(p_limit, 1)
  offset greatest(p_offset, 0);
$$;

-- ------------------------------------------------------------
-- 7. TRIGGERS
-- ------------------------------------------------------------

create trigger t_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger t_profiles_role_guard before update on public.profiles
  for each row execute function public.guard_profile_role();

create trigger t_amenities_updated_at before update on public.amenities
  for each row execute function public.set_updated_at();
create trigger t_properties_updated_at before update on public.properties
  for each row execute function public.set_updated_at();
create trigger t_rooms_updated_at before update on public.rooms
  for each row execute function public.set_updated_at();
create trigger t_property_images_updated_at before update on public.property_images
  for each row execute function public.set_updated_at();
create trigger t_room_images_updated_at before update on public.room_images
  for each row execute function public.set_updated_at();
create trigger t_property_amenities_updated_at before update on public.property_amenities
  for each row execute function public.set_updated_at();
create trigger t_room_amenities_updated_at before update on public.room_amenities
  for each row execute function public.set_updated_at();
create trigger t_house_rules_updated_at before update on public.house_rules
  for each row execute function public.set_updated_at();
create trigger t_favorites_updated_at before update on public.favorites
  for each row execute function public.set_updated_at();
create trigger t_viewings_updated_at before update on public.viewing_requests
  for each row execute function public.set_updated_at();
create trigger t_bookings_updated_at before update on public.bookings
  for each row execute function public.set_updated_at();
create trigger t_payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();
create trigger t_reviews_updated_at before update on public.reviews
  for each row execute function public.set_updated_at();
create trigger t_conversations_updated_at before update on public.conversations
  for each row execute function public.set_updated_at();
create trigger t_conversation_participants_updated_at before update on public.conversation_participants
  for each row execute function public.set_updated_at();
create trigger t_messages_updated_at before update on public.messages
  for each row execute function public.set_updated_at();
create trigger t_notifications_updated_at before update on public.notifications
  for each row execute function public.set_updated_at();
create trigger t_reports_updated_at before update on public.reports
  for each row execute function public.set_updated_at();
create trigger t_verification_updated_at before update on public.verification_documents
  for each row execute function public.set_updated_at();

-- Signup → profile row
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create trigger t_bookings_sync_room after insert or update or delete on public.bookings
  for each row execute function public.sync_room_occupancy();

create trigger t_reviews_guard before insert or update on public.reviews
  for each row execute function public.guard_review();
create trigger t_reviews_recalc after insert or update or delete on public.reviews
  for each row execute function public.recalc_property_rating();

create trigger t_payments_guard before update on public.payments
  for each row execute function public.guard_payment_update();

create trigger t_messages_guard before update on public.messages
  for each row execute function public.guard_message_update();

create trigger t_verification_guard before update on public.verification_documents
  for each row execute function public.guard_verification_update();

-- ------------------------------------------------------------
-- 8. VIEWS
-- ------------------------------------------------------------

-- Card used by listing grids. security_invoker so the caller's RLS applies.
create view public.property_cards
with (security_invoker = true) as
select
  p.id,
  p.title,
  p.property_type,
  p.address,
  p.barangay,
  p.city,
  p.province,
  p.lat,
  p.lng,
  p.gender_policy,
  p.curfew_time,
  p.is_featured,
  p.rating_avg,
  p.review_count,
  p.created_at,
  (select pi.storage_path from public.property_images pi
   where pi.property_id = p.id
   order by pi.is_cover desc, pi.sort_order limit 1) as cover_image_path,
  (select min(r.monthly_price) from public.rooms r where r.property_id = p.id) as min_monthly_price,
  (select count(*) from public.rooms r
   where r.property_id = p.id and r.status = 'available') as available_room_count
from public.properties p
where p.deleted_at is null and p.status = 'published';

-- Public-safe profile projection: phone/bio stay behind profiles RLS.
-- Not security_invoker on purpose: it exposes only non-sensitive columns and
-- must be readable by anonymous visitors (landlord cards, review bylines).
create view public.public_profiles as
select
  p.id,
  p.full_name,
  p.avatar_url,
  p.is_verified,
  p.role,
  p.created_at
from public.profiles p;

grant select on public.property_cards to anon, authenticated;
grant select on public.public_profiles to anon, authenticated;

-- ------------------------------------------------------------
-- 9. EXECUTE GRANTS
-- ------------------------------------------------------------
revoke execute on function public.create_booking(uuid, uuid, date, integer, text) from public, anon;
grant  execute on function public.create_booking(uuid, uuid, date, integer, text) to authenticated, service_role;

grant execute on function public.search_properties(text, numeric, numeric, public.room_type, public.gender_policy, text[], double precision, double precision, double precision, text, integer, integer, text)
  to anon, authenticated, service_role;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_landlord() to anon, authenticated;
grant execute on function public.owns_property(uuid) to anon, authenticated;
grant execute on function public.can_read_property(uuid) to anon, authenticated;
grant execute on function public.owns_room(uuid) to anon, authenticated;
grant execute on function public.can_read_room(uuid) to anon, authenticated;
grant execute on function public.booking_room_id(uuid) to anon, authenticated;
grant execute on function public.owns_booking(uuid) to anon, authenticated;
grant execute on function public.is_conversation_member(uuid) to anon, authenticated;
