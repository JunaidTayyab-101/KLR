create table if not exists public.store_visits (
  visit_day date not null,
  session_id uuid not null,
  primary key (visit_day, session_id)
);

alter table public.store_visits enable row level security;
revoke all on public.store_visits from public, anon, authenticated;

create or replace function public.record_store_visit(p_session_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.store_visits (visit_day, session_id)
  values ((now() at time zone 'Asia/Karachi')::date, p_session_id)
  on conflict (visit_day, session_id) do nothing;
$$;

create or replace function public.admin_store_visit_counts()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not coalesce(public.is_admin(), false) then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  return (
    select jsonb_build_object(
      'today', count(*) filter (where visit_day = (now() at time zone 'Asia/Karachi')::date),
      'total', count(*)
    )
    from public.store_visits
  );
end;
$$;

revoke all on function public.record_store_visit(uuid) from public, anon, authenticated;
grant execute on function public.record_store_visit(uuid) to anon, authenticated;
revoke all on function public.admin_store_visit_counts() from public, anon, authenticated;
grant execute on function public.admin_store_visit_counts() to authenticated;
