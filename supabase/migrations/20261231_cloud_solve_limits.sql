create table if not exists public.user_plans (
  user_id uuid primary key references auth.users (id) on delete cascade,
  tier text not null default 'free'
    check (tier in ('free', 'pro')),
  max_solves_per_event integer not null default 500
    check (max_solves_per_event > 0),
  updated_at timestamptz not null default now()
);

alter table public.user_plans enable row level security;

drop policy if exists "Users can read their own plan" on public.user_plans;
create policy "Users can read their own plan"
  on public.user_plans
  for select
  to authenticated
  using (user_id = auth.uid());

grant select on table public.user_plans to authenticated;
grant all on table public.user_plans to service_role;
revoke all on table public.user_plans from anon;

create index if not exists cloud_solves_user_event_created_idx
  on public.cloud_solves (user_id, event, created_at desc);

create or replace function public.enforce_cloud_solve_retention()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  solve_limit integer := 500;
begin
  perform pg_advisory_xact_lock(
    hashtextextended('solves:' || new.user_id::text || ':' || new.event, 0)
  );

  select max_solves_per_event
  into solve_limit
  from public.user_plans
  where user_id = new.user_id;

  if solve_limit is null then
    solve_limit := 500;
  end if;

  delete from public.cloud_solves
  where ctid in (
    select ctid
    from public.cloud_solves
    where user_id = new.user_id
      and event = new.event
    order by created_at desc, id desc
    offset solve_limit
  );

  return new;
end;
$$;

drop trigger if exists cloud_solves_retention_limit on public.cloud_solves;

create trigger cloud_solves_retention_limit
  after insert on public.cloud_solves
  for each row
  execute function public.enforce_cloud_solve_retention();
