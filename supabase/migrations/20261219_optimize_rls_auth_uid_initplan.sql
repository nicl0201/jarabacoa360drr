do $$
declare
  p record;
  using_expr text;
  check_expr text;
  stmt text;
begin
  for p in
    select schemaname, tablename, policyname, cmd, qual, with_check
    from pg_policies
    where schemaname = 'public'
      and (coalesce(qual, '') like '%auth.uid()%'
        or coalesce(with_check, '') like '%auth.uid()%')
  loop
    using_expr := case when p.qual is null then null
      else replace(p.qual, 'auth.uid()', '(select auth.uid())') end;
    check_expr := case when p.with_check is null then null
      else replace(p.with_check, 'auth.uid()', '(select auth.uid())') end;
    stmt := format('ALTER POLICY %I ON %I.%I', p.policyname, p.schemaname, p.tablename);
    if p.cmd in ('ALL', 'SELECT', 'UPDATE', 'DELETE') and using_expr is not null then
      stmt := stmt || format(' USING (%s)', using_expr);
    end if;
    if p.cmd in ('ALL', 'INSERT', 'UPDATE') and check_expr is not null then
      stmt := stmt || format(' WITH CHECK (%s)', check_expr);
    end if;
    execute stmt;
  end loop;
end
$$;