create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Profiles are viewable by authenticated users" on public.profiles;
create policy "Profiles are viewable by authenticated users"
  on public.profiles
  for select
  to authenticated
  using (is_public or id = auth.uid());

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles
  for insert
  to authenticated
  with check (id = auth.uid());

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create table if not exists public.cloud_solves (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  event text not null,
  scramble text not null,
  time_ms integer not null check (time_ms >= 0),
  penalty text not null default 'none' check (penalty in ('none', '+2', 'dnf')),
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists cloud_solves_user_created_idx
  on public.cloud_solves (user_id, created_at desc);

alter table public.cloud_solves enable row level security;

drop policy if exists "Users can read own solves or public profile solves" on public.cloud_solves;
create policy "Users can read own solves or public profile solves"
  on public.cloud_solves
  for select
  to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1
      from public.profiles p
      where p.id = cloud_solves.user_id
        and p.is_public = true
    )
  );

drop policy if exists "Users can insert their own solves" on public.cloud_solves;
create policy "Users can insert their own solves"
  on public.cloud_solves
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Users can update their own solves" on public.cloud_solves;
create policy "Users can update their own solves"
  on public.cloud_solves
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users can delete their own solves" on public.cloud_solves;
create policy "Users can delete their own solves"
  on public.cloud_solves
  for delete
  to authenticated
  using (user_id = auth.uid());
