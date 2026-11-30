-- Jarabacoa 360: permitir que el administrador elimine cualquier anuncio,
-- independientemente de si es una renta, venta u otra categoría.
-- Los propietarios conservan el control sobre sus propios anuncios según las políticas existentes.

alter table public.j360_listings enable row level security;

drop policy if exists "j360_admin_delete_any_listing" on public.j360_listings;
create policy "j360_admin_delete_any_listing"
on public.j360_listings
for delete
to authenticated
using (coalesce(public.j360_is_admin(), false));

notify pgrst, 'reload schema';
