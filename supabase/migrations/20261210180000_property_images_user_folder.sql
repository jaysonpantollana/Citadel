-- Landlord image uploads go to property-images/<user_id>/<file>: on create,
-- uploadPropertyImage() runs BEFORE the property row exists, so the original
-- policies (first folder must be an owned property_id) rejected every
-- non-admin landlord upload. Allow the owner's own user folder as well as
-- the canonical <property_id>/ folder; public read is unchanged.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('property-images', 'property-images', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

drop policy if exists "property_images_landlord_insert" on storage.objects;
create policy "property_images_landlord_insert" on storage.objects
  for insert with check (
    bucket_id = 'property-images'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or public.owns_property(public.storage_folder_uuid(name))
      or public.is_admin()
    )
  );

drop policy if exists "property_images_landlord_update" on storage.objects;
create policy "property_images_landlord_update" on storage.objects
  for update using (
    bucket_id = 'property-images'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or public.owns_property(public.storage_folder_uuid(name))
      or public.is_admin()
    )
  )
  with check (
    bucket_id = 'property-images'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or public.owns_property(public.storage_folder_uuid(name))
      or public.is_admin()
    )
  );

drop policy if exists "property_images_landlord_delete" on storage.objects;
create policy "property_images_landlord_delete" on storage.objects
  for delete using (
    bucket_id = 'property-images'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or public.owns_property(public.storage_folder_uuid(name))
      or public.is_admin()
    )
  );
