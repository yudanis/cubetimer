alter table public.cloud_solves
  add column if not exists uploaded_at timestamptz not null default now();

create index if not exists cloud_solves_user_uploaded_idx
  on public.cloud_solves (user_id, uploaded_at desc);

create or replace function public.enforce_cloud_solve_insert_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  recent_count integer;
begin
  -- Allow older local backlog uploads without counting them as fresh writes.
  if new.created_at < now() - interval '5 minutes' then
    new.uploaded_at := now();
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));

  select count(*)
  into recent_count
  from public.cloud_solves
  where user_id = new.user_id
    and uploaded_at > now() - interval '1 minute';

  if recent_count >= 120 then
    raise exception 'Cloud sync rate limit exceeded. Please wait a minute and try again.'
      using errcode = 'P0001';
  end if;

  new.uploaded_at := now();
  return new;
end;
$$;

drop trigger if exists cloud_solves_insert_rate_limit on public.cloud_solves;

create trigger cloud_solves_insert_rate_limit
  before insert on public.cloud_solves
  for each row
  execute function public.enforce_cloud_solve_insert_rate_limit();
