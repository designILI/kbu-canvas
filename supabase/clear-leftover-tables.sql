-- KBU Canvas, ONE-TIME clean-up of the kbu-canvas Supabase project (7 Dec 2026).
-- The kbu-canvas project contained an empty, leftover copy of the tournament app's tables.
-- Run this ONLY in the kbu-canvas project (check the name at the top of Supabase), before setup.sql.
-- It refuses to run if the project holds any tournament, team or match, or any KBU table.
do $check$
declare n bigint := 0;
begin
  if to_regclass('public.batches') is not null then
    raise exception 'STOP: KBU Canvas tables are already here. Nothing to clear.';
  end if;
  if to_regclass('public.tournaments') is null then
    raise exception 'STOP: no leftover tournament tables here. Nothing to clear.';
  end if;
  execute 'select (select count(*) from public.tournaments) + (select count(*) from public.teams) + (select count(*) from public.matches)' into n;
  if n > 0 then
    raise exception 'STOP: this database has % tournaments/teams/matches. It may be the live tournament app. Do not clear it.', n;
  end if;
end $check$;

drop schema public cascade;
create schema public;
grant usage on schema public to postgres, anon, authenticated, service_role;
grant all on schema public to postgres, service_role;
alter default privileges in schema public grant all on tables to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to postgres, anon, authenticated, service_role;
select 'Cleared. Now run supabase/setup.sql.' as result;
