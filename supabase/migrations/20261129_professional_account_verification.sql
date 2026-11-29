-- Jarabacoa 360: verificación de profesionales a nivel de cuenta.
-- Solo administradores pueden otorgar o retirar el distintivo.
create table if not exists public.j360_professional_verifications (
  user_id uuid primary key references auth.users(id) on delete cascade,
  verified_at timestamptz not null default now()
);

alter table public.j360_professional_verifications enable row level security;

revoke all on public.j360_professional_verifications from anon, authenticated;

create or replace function public.j360_verified_professionals()
returns table(user_id uuid)
language sql
stable
security definer
set search_path = public
as $$
  select v.user_id
  from public.j360_professional_verifications v;
$$;

revoke all on function public.j360_verified_professionals() from public;
grant execute on function public.j360_verified_professionals() to anon, authenticated;

create or replace function public.j360_set_professional_verified(target uuid, verified boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(public.j360_is_admin(), false) is not true then
    raise exception 'Solo un administrador puede verificar profesionales';
  end if;

  if verified then
    insert into public.j360_professional_verifications(user_id)
    values (target)
    on conflict (user_id) do nothing;
  else
    delete from public.j360_professional_verifications
    where user_id = target;
  end if;
end;
$$;

revoke all on function public.j360_set_professional_verified(uuid, boolean) from public;
grant execute on function public.j360_set_professional_verified(uuid, boolean) to authenticated;

notify pgrst, 'reload schema';
