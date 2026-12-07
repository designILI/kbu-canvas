-- LOCAL TESTING ONLY. Do not run this on Supabase.
-- Recreates the small parts of Supabase that the migrations rely on:
-- the auth schema, auth.uid(), and the anon / authenticated roles.

-- Like Supabase: pgcrypto lives in the "extensions" schema, which is on the
-- default search path but NOT on the search path of functions pinned to "public".
create schema if not exists extensions;
create extension if not exists pgcrypto schema extensions;
do $$ begin
  execute format('alter database %I set search_path = "$user", public, extensions', current_database());
end $$;
set search_path = "$user", public, extensions;

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;

-- Like Supabase: every new function in "public" is callable by anon and authenticated
-- unless a migration takes that away.
alter default privileges in schema public grant execute on functions to anon, authenticated;

create schema if not exists auth;
create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  is_anonymous boolean not null default false,
  email_confirmed_at timestamptz default now(),  -- like Supabase: set once the email is confirmed
  last_sign_in_at timestamptz
);

create or replace function auth.uid() returns uuid
language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
