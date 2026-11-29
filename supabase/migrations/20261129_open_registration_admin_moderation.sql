-- Jarabacoa 360: cualquier cuenta autenticada puede enviar anuncios.
-- La publicación sigue protegida: los anuncios de usuarios se guardan como pending.
create or replace function public.j360_can_publish()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null;
$$;

grant execute on function public.j360_can_publish() to authenticated;

-- Recargar el esquema de PostgREST
notify pgrst, 'reload schema';
