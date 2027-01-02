grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete
  on table public.profiles
  to authenticated;

grant select, insert, update, delete
  on table public.cloud_solves
  to authenticated;

grant all on table public.profiles to service_role;
grant all on table public.cloud_solves to service_role;

revoke all on table public.profiles from anon;
revoke all on table public.cloud_solves from anon;
