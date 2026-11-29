-- Jarabacoa 360: imágenes de servicios y profesiones
alter table public.j360_categories
  add column if not exists image_url text;

drop policy if exists "Admins can update service category images" on public.j360_categories;

create policy "Admins can update service category images"
on public.j360_categories
for update
to authenticated
using (public.j360_is_admin())
with check (public.j360_is_admin());
