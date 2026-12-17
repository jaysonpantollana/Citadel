-- Landlords moderate reviews on their own listings: the original
-- policy only lets the reviewer (or an admin) delete, which made the
-- landlord Reviews page delete button fail silently under RLS.
create policy "reviews_delete_landlord" on public.reviews
  for delete
  to authenticated
  using (public.owns_property(property_id));
