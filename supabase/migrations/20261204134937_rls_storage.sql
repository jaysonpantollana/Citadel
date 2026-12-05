-- ============================================================
-- Citadel — 20261204134937_rls_storage.sql (formerly 0002_rls_storage.sql)
-- Row Level Security for EVERY table + storage buckets & policies.
-- Depends on 20261204134928_init.sql (helpers is_admin(), can_read_property(), …).
-- ============================================================

-- ------------------------------------------------------------
-- 1. ENABLE RLS ON EVERY TABLE
-- ------------------------------------------------------------
alter table public.profiles                  enable row level security;
alter table public.amenities                 enable row level security;
alter table public.properties                enable row level security;
alter table public.rooms                     enable row level security;
alter table public.property_images           enable row level security;
alter table public.room_images              enable row level security;
alter table public.property_amenities        enable row level security;
alter table public.room_amenities            enable row level security;
alter table public.house_rules               enable row level security;
alter table public.favorites                 enable row level security;
alter table public.viewing_requests          enable row level security;
alter table public.bookings                  enable row level security;
alter table public.payments                  enable row level security;
alter table public.reviews                   enable row level security;
alter table public.conversations             enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages                  enable row level security;
alter table public.notifications              enable row level security;
alter table public.reports                   enable row level security;
alter table public.verification_documents    enable row level security;

-- Table-level grants (Supabase default privileges usually cover this;
-- explicit here so a fresh project works even without them).
grant usage on schema public to anon, authenticated, service_role;
grant select on all tables in schema public to anon, authenticated, service_role;
grant insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;

-- ------------------------------------------------------------
-- 2. PROFILES
--    Public site reads public_profiles (safe columns); phone/bio stay private.
-- ------------------------------------------------------------
create policy "profiles_select_own_or_admin" on public.profiles
  for select using ((select auth.uid()) = id or public.is_admin());

create policy "profiles_insert_self" on public.profiles
  for insert with check ((select auth.uid()) = id);

-- Role/self-verification changes are blocked by guard_profile_role().
create policy "profiles_update_own_or_admin" on public.profiles
  for update using ((select auth.uid()) = id or public.is_admin())
  with check ((select auth.uid()) = id or public.is_admin());

create policy "profiles_delete_admin" on public.profiles
  for delete using (public.is_admin());

-- ------------------------------------------------------------
-- 3. AMENITIES (public catalog, admin-managed)
-- ------------------------------------------------------------
create policy "amenities_select_public" on public.amenities
  for select using (true);
create policy "amenities_write_admin" on public.amenities
  for insert with check (public.is_admin());
create policy "amenities_update_admin" on public.amenities
  for update using (public.is_admin()) with check (public.is_admin());
create policy "amenities_delete_admin" on public.amenities
  for delete using (public.is_admin());

-- ------------------------------------------------------------
-- 4. PROPERTIES
-- ------------------------------------------------------------
create policy "properties_select_visible" on public.properties
  for select using (public.can_read_property(id));

create policy "properties_insert_landlord" on public.properties
  for insert with check (owner_id = (select auth.uid()) and public.is_landlord());

create policy "properties_update_owner" on public.properties
  for update using (public.owns_property(id) or public.is_admin())
  with check (public.owns_property(id) or public.is_admin());

-- Hard delete is admin/owner only; normal flow is soft delete (deleted_at).
create policy "properties_delete_owner" on public.properties
  for delete using (public.owns_property(id) or public.is_admin());

-- ------------------------------------------------------------
-- 5. ROOMS + IMAGES + AMENITY JOINS + HOUSE RULES
-- ------------------------------------------------------------
create policy "rooms_select_visible" on public.rooms
  for select using (public.can_read_room(id));
create policy "rooms_insert_owner" on public.rooms
  for insert with check (public.owns_property(property_id) or public.is_admin());
create policy "rooms_update_owner" on public.rooms
  for update using (public.owns_property(property_id) or public.is_admin())
  with check (public.owns_property(property_id) or public.is_admin());
create policy "rooms_delete_owner" on public.rooms
  for delete using (public.owns_property(property_id) or public.is_admin());

create policy "property_images_select_visible" on public.property_images
  for select using (public.can_read_property(property_id));
create policy "property_images_insert_owner" on public.property_images
  for insert with check (public.owns_property(property_id) or public.is_admin());
create policy "property_images_update_owner" on public.property_images
  for update using (public.owns_property(property_id) or public.is_admin())
  with check (public.owns_property(property_id) or public.is_admin());
create policy "property_images_delete_owner" on public.property_images
  for delete using (public.owns_property(property_id) or public.is_admin());

create policy "room_images_select_visible" on public.room_images
  for select using (public.can_read_room(room_id));
create policy "room_images_insert_owner" on public.room_images
  for insert with check (public.owns_room(room_id) or public.is_admin());
create policy "room_images_update_owner" on public.room_images
  for update using (public.owns_room(room_id) or public.is_admin())
  with check (public.owns_room(room_id) or public.is_admin());
create policy "room_images_delete_owner" on public.room_images
  for delete using (public.owns_room(room_id) or public.is_admin());

create policy "property_amenities_select_visible" on public.property_amenities
  for select using (public.can_read_property(property_id));
create policy "property_amenities_write_owner" on public.property_amenities
  for insert with check (public.owns_property(property_id) or public.is_admin());
create policy "property_amenities_delete_owner" on public.property_amenities
  for delete using (public.owns_property(property_id) or public.is_admin());

create policy "room_amenities_select_visible" on public.room_amenities
  for select using (public.can_read_room(room_id));
create policy "room_amenities_write_owner" on public.room_amenities
  for insert with check (public.owns_room(room_id) or public.is_admin());
create policy "room_amenities_delete_owner" on public.room_amenities
  for delete using (public.owns_room(room_id) or public.is_admin());

create policy "house_rules_select_visible" on public.house_rules
  for select using (public.can_read_property(property_id));
create policy "house_rules_insert_owner" on public.house_rules
  for insert with check (public.owns_property(property_id) or public.is_admin());
create policy "house_rules_update_owner" on public.house_rules
  for update using (public.owns_property(property_id) or public.is_admin())
  with check (public.owns_property(property_id) or public.is_admin());
create policy "house_rules_delete_owner" on public.house_rules
  for delete using (public.owns_property(property_id) or public.is_admin());

-- ------------------------------------------------------------
-- 6. FAVORITES / VIEWING REQUESTS
-- ------------------------------------------------------------
create policy "favorites_select_own" on public.favorites
  for select using (user_id = (select auth.uid()));
create policy "favorites_insert_own" on public.favorites
  for insert with check (user_id = (select auth.uid()));
create policy "favorites_delete_own" on public.favorites
  for delete using (user_id = (select auth.uid()));

create policy "viewings_select_related" on public.viewing_requests
  for select using (
    tenant_id = (select auth.uid())
    or public.owns_property(property_id)
    or public.is_admin()
  );
create policy "viewings_insert_tenant" on public.viewing_requests
  for insert with check (tenant_id = (select auth.uid()));
-- Tenant cancels, landlord approves/declines/completes, admin moderates.
create policy "viewings_update_related" on public.viewing_requests
  for update using (
    tenant_id = (select auth.uid())
    or public.owns_property(property_id)
    or public.is_admin()
  )
  with check (
    tenant_id = (select auth.uid())
    or public.owns_property(property_id)
    or public.is_admin()
  );
create policy "viewings_delete_admin" on public.viewing_requests
  for delete using (public.is_admin());

-- ------------------------------------------------------------
-- 7. BOOKINGS / PAYMENTS
-- ------------------------------------------------------------
create policy "bookings_select_related" on public.bookings
  for select using (
    tenant_id = (select auth.uid())
    or public.owns_room(room_id)
    or public.is_admin()
  );
-- Normal path is create_booking() (SECURITY DEFINER); this policy covers
-- trusted invoker-rights callers and keeps intent explicit.
create policy "bookings_insert_tenant" on public.bookings
  for insert with check (tenant_id = (select auth.uid()));
create policy "bookings_update_related" on public.bookings
  for update using (
    tenant_id = (select auth.uid())
    or public.owns_room(room_id)
    or public.is_admin()
  )
  with check (
    tenant_id = (select auth.uid())
    or public.owns_room(room_id)
    or public.is_admin()
  );
create policy "bookings_delete_admin" on public.bookings
  for delete using (public.is_admin());

create policy "payments_select_related" on public.payments
  for select using (public.owns_booking(booking_id));
-- Landlords bill their own tenants; tenants submit proof via UPDATE.
create policy "payments_insert_landlord_or_admin" on public.payments
  for insert with check (
    public.is_admin()
    or public.owns_room(public.booking_room_id(booking_id))
  );
create policy "payments_update_related" on public.payments
  for update using (public.owns_booking(booking_id))
  with check (public.owns_booking(booking_id));
create policy "payments_delete_admin" on public.payments
  for delete using (public.is_admin());

-- ------------------------------------------------------------
-- 8. REVIEWS
-- ------------------------------------------------------------
create policy "reviews_select_public" on public.reviews
  for select using (public.can_read_property(property_id));
-- guard_review() enforces "completed booking by its own tenant".
create policy "reviews_insert_reviewer" on public.reviews
  for insert with check (reviewer_id = (select auth.uid()));
create policy "reviews_update_reviewer_or_landlord" on public.reviews
  for update using (
    reviewer_id = (select auth.uid())
    or public.owns_property(property_id)
    or public.is_admin()
  )
  with check (
    reviewer_id = (select auth.uid())
    or public.owns_property(property_id)
    or public.is_admin()
  );
create policy "reviews_delete_reviewer_or_admin" on public.reviews
  for delete using (reviewer_id = (select auth.uid()) or public.is_admin());

-- ------------------------------------------------------------
-- 9. CONVERSATIONS / MESSAGES
-- ------------------------------------------------------------
create policy "conversations_select_member" on public.conversations
  for select using (public.is_conversation_member(id));
create policy "conversations_insert_creator" on public.conversations
  for insert with check (created_by = (select auth.uid()));
create policy "conversations_update_member" on public.conversations
  for update using (public.is_conversation_member(id))
  with check (public.is_conversation_member(id));
create policy "conversations_delete_creator" on public.conversations
  for delete using (created_by = (select auth.uid()) or public.is_admin());

create policy "participants_select_member" on public.conversation_participants
  for select using (public.is_conversation_member(conversation_id));
-- Creator adds the counterparty (user_id = other) after inserting the row.
create policy "participants_insert_self_or_member" on public.conversation_participants
  for insert with check (
    user_id = (select auth.uid())
    or public.is_conversation_member(conversation_id)
  );
create policy "participants_update_own" on public.conversation_participants
  for update using (user_id = (select auth.uid()) or public.is_admin())
  with check (user_id = (select auth.uid()) or public.is_admin());
create policy "participants_delete_own_or_creator" on public.conversation_participants
  for delete using (
    user_id = (select auth.uid())
    or public.is_conversation_member(conversation_id)
  );

create policy "messages_select_member" on public.messages
  for select using (public.is_conversation_member(conversation_id));
create policy "messages_insert_member" on public.messages
  for insert with check (
    sender_id = (select auth.uid())
    and public.is_conversation_member(conversation_id)
  );
-- Only read_at may change: guard_message_update() rejects body edits.
create policy "messages_update_member" on public.messages
  for update using (public.is_conversation_member(conversation_id))
  with check (public.is_conversation_member(conversation_id));
create policy "messages_delete_sender" on public.messages
  for delete using (sender_id = (select auth.uid()) or public.is_admin());

-- ------------------------------------------------------------
-- 10. NOTIFICATIONS / REPORTS / VERIFICATION DOCUMENTS
-- ------------------------------------------------------------
create policy "notifications_select_own" on public.notifications
  for select using (user_id = (select auth.uid()));
create policy "notifications_insert_own" on public.notifications
  for insert with check (user_id = (select auth.uid()) or public.is_admin());
create policy "notifications_update_own" on public.notifications
  for update using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "notifications_delete_own" on public.notifications
  for delete using (user_id = (select auth.uid()));

create policy "reports_select_own_or_admin" on public.reports
  for select using (reporter_id = (select auth.uid()) or public.is_admin());
create policy "reports_insert_own" on public.reports
  for insert with check (reporter_id = (select auth.uid()));
create policy "reports_update_admin" on public.reports
  for update using (public.is_admin()) with check (public.is_admin());
create policy "reports_delete_admin" on public.reports
  for delete using (public.is_admin());

create policy "verification_select_own_or_admin" on public.verification_documents
  for select using (user_id = (select auth.uid()) or public.is_admin());
create policy "verification_insert_own" on public.verification_documents
  for insert with check (user_id = (select auth.uid()));
-- guard_verification_update() keeps status/reviewed_by admin-only.
create policy "verification_update_owner_or_admin" on public.verification_documents
  for update using (user_id = (select auth.uid()) or public.is_admin())
  with check (user_id = (select auth.uid()) or public.is_admin());
create policy "verification_delete_own_or_admin" on public.verification_documents
  for delete using (user_id = (select auth.uid()) or public.is_admin());

-- ------------------------------------------------------------
-- 11. STORAGE BUCKETS
--     Path conventions (enforced by the policies below):
--       property-images/<property_id>/<file>     public
--       avatars/<user_id>/<file>                 public
--       verification-docs/<user_id>/<file>       private
--       payment-proofs/<booking_id>/<file>       private
-- ------------------------------------------------------------

-- Extracts the owning uuid from "<uuid>/<file>". Returns NULL (deny) for a
-- malformed path instead of raising a cast error inside the policy.
create or replace function public.storage_folder_uuid(p_path text)
returns uuid
language sql
immutable
set search_path = public
as $$
  select case
    when p_path ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/'
    then split_part(p_path, '/', 1)::uuid
  end;
$$;
grant execute on function public.storage_folder_uuid(text) to anon, authenticated, service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('property-images', 'property-images', true,  10485760, array['image/jpeg','image/png','image/webp','image/avif']),
  ('avatars',         'avatars',         true,  2097152,  array['image/jpeg','image/png','image/webp']),
  ('verification-docs', 'verification-docs', false, 10485760, array['image/jpeg','image/png','image/webp','application/pdf']),
  ('payment-proofs',  'payment-proofs',  false, 10485760, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do nothing;

-- property-images — public read, landlord write on their own listing only.
create policy "property_images_public_read" on storage.objects
  for select using (bucket_id = 'property-images');

create policy "property_images_landlord_insert" on storage.objects
  for insert with check (
    bucket_id = 'property-images'
    and (
      public.owns_property(public.storage_folder_uuid(name))
      or public.is_admin()
    )
  );

create policy "property_images_landlord_update" on storage.objects
  for update using (
    bucket_id = 'property-images'
    and (public.owns_property(public.storage_folder_uuid(name)) or public.is_admin())
  )
  with check (
    bucket_id = 'property-images'
    and (public.owns_property(public.storage_folder_uuid(name)) or public.is_admin())
  );

create policy "property_images_landlord_delete" on storage.objects
  for delete using (
    bucket_id = 'property-images'
    and (public.owns_property(public.storage_folder_uuid(name)) or public.is_admin())
  );

-- avatars — public read, only inside your own uid folder.
create policy "avatars_public_read" on storage.objects
  for select using (bucket_id = 'avatars');

create policy "avatars_owner_insert" on storage.objects
  for insert with check (
    bucket_id = 'avatars'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin())
  );

create policy "avatars_owner_update" on storage.objects
  for update using (
    bucket_id = 'avatars'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin())
  ) with check (
    bucket_id = 'avatars'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin())
  );

create policy "avatars_owner_delete" on storage.objects
  for delete using (
    bucket_id = 'avatars'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin())
  );

-- verification-docs — PRIVATE: owner reads/writes own folder, admin reviews.
create policy "verification_docs_owner_read" on storage.objects
  for select using (
    bucket_id = 'verification-docs'
    and (
      ((storage.foldername(name))[1] = (select auth.uid())::text)
      or public.is_admin()
    )
  );

create policy "verification_docs_owner_insert" on storage.objects
  for insert with check (
    bucket_id = 'verification-docs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "verification_docs_owner_update" on storage.objects
  for update using (
    bucket_id = 'verification-docs'
    and (
      ((storage.foldername(name))[1] = (select auth.uid())::text)
      or public.is_admin()
    )
  ) with check (
    bucket_id = 'verification-docs'
    and (
      ((storage.foldername(name))[1] = (select auth.uid())::text)
      or public.is_admin()
    )
  );

create policy "verification_docs_owner_delete" on storage.objects
  for delete using (
    bucket_id = 'verification-docs'
    and (
      ((storage.foldername(name))[1] = (select auth.uid())::text)
      or public.is_admin()
    )
  );

-- payment-proofs — PRIVATE: the booking's tenant uploads, the landlord and
-- admins of that booking's property read/replace.
create policy "payment_proofs_party_read" on storage.objects
  for select using (
    bucket_id = 'payment-proofs'
    and public.owns_booking(public.storage_folder_uuid(name))
  );

create policy "payment_proofs_party_insert" on storage.objects
  for insert with check (
    bucket_id = 'payment-proofs'
    and public.owns_booking(public.storage_folder_uuid(name))
  );

create policy "payment_proofs_party_update" on storage.objects
  for update using (
    bucket_id = 'payment-proofs'
    and public.owns_booking(public.storage_folder_uuid(name))
  ) with check (
    bucket_id = 'payment-proofs'
    and public.owns_booking(public.storage_folder_uuid(name))
  );

create policy "payment_proofs_party_delete" on storage.objects
  for delete using (
    bucket_id = 'payment-proofs'
    and public.owns_booking(public.storage_folder_uuid(name))
  );
