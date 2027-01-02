create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category text not null default 'feedback'
    check (category in ('feedback', 'bug', 'feature')),
  message text not null
    check (char_length(message) between 1 and 4000),
  created_at timestamptz not null default now()
);

create index if not exists feedback_user_created_idx
  on public.feedback (user_id, created_at desc);

alter table public.feedback enable row level security;

drop policy if exists "Users can insert their own feedback" on public.feedback;
create policy "Users can insert their own feedback"
  on public.feedback
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Users can read their own feedback" on public.feedback;
create policy "Users can read their own feedback"
  on public.feedback
  for select
  to authenticated
  using (user_id = auth.uid());

grant usage on schema public to authenticated, service_role;
grant select, insert on table public.feedback to authenticated;
grant all on table public.feedback to service_role;
revoke all on table public.feedback from anon;

create or replace function public.enforce_feedback_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  recent_count integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('feedback:' || new.user_id::text, 0));

  select count(*)
  into recent_count
  from public.feedback
  where user_id = new.user_id
    and created_at > now() - interval '10 minutes';

  if recent_count >= 5 then
    raise exception 'Feedback rate limit exceeded. Please wait a few minutes and try again.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists feedback_rate_limit on public.feedback;

create trigger feedback_rate_limit
  before insert on public.feedback
  for each row
  execute function public.enforce_feedback_rate_limit();
