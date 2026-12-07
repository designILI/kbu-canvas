-- 0011: a profile for everyone (7 Dec 2026). Anyone signed in fills in their own profile (Account → My profile).
-- Name, photo and "About me" are seen by the people in their courses (classmates and teaching team). Every other
-- detail is optional, and for each one the person chooses who sees it:
--   'everyone' = people in my courses, 'teachers' = the teaching team of my courses (and the programme office),
--   'me' = only me.
-- Nobody outside the person's courses sees anything; the site is sign-in only.

create table if not exists public.profile_details (
  user_id            uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  pronouns           text not null default '' check (char_length(pronouns) <= 40),
  role_title         text not null default '' check (char_length(role_title) <= 120),
  workplace          text not null default '' check (char_length(workplace) <= 120),
  location           text not null default '' check (char_length(location) <= 120),
  years_in_education int check (years_in_education between 0 and 60),
  interests          text not null default '' check (char_length(interests) <= 300),
  languages          text not null default '' check (char_length(languages) <= 200),
  hopes              text not null default '' check (char_length(hopes) <= 500),
  phone              text not null default '' check (phone = '' or phone ~ '^\+?[0-9 ]{7,20}$'),
  link               text not null default '' check (link = '' or (link ~* '^https?://[^ ]+$' and char_length(link) <= 300)),
  visibility         jsonb not null default '{}'::jsonb check (
                       jsonb_typeof(visibility) = 'object' and octet_length(visibility::text) < 2000
                       and not jsonb_path_exists(visibility, '$.* ? (@ != "everyone" && @ != "teachers" && @ != "me")')),
  updated_at         timestamptz not null default now()
);
alter table public.profile_details enable row level security;
drop policy if exists "profile_details: own" on public.profile_details;
create policy "profile_details: own" on public.profile_details for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.profile_details from anon, authenticated;
grant select, insert, update, delete on public.profile_details to authenticated;

-- A person's own name and "About me" (the photo goes through save_profile, which checks the file's folder).
grant update (bio) on public.profiles to authenticated;

-- Every course a person is in: their batch's courses, courses they audit, courses they teach.
create or replace function public.courses_of(p uuid) returns setof text
language sql stable security definer set search_path = public as $$
  select k.id from public.courses k join public.batch_students b on b.batch_id = k.batch_id where b.user_id = p
  union select a.course_id from public.course_auditors a where a.user_id = p
  union select s.course_id from public.course_staff s where s.user_id = p
$$;

-- Do I share a course with p? (Or it's me, or I'm the programme office.)
create or replace function public.shares_course(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (p = auth.uid() or public.is_admin() or exists (
    select 1 from public.courses_of(p) x where x in (select public.courses_of(auth.uid()))))
$$;

-- Do I teach a course p is in? (Or I'm the programme office.)
create or replace function public.teaches_person(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (public.is_admin() or exists (
    select 1 from public.course_staff s where s.user_id = auth.uid() and s.course_id in (select public.courses_of(p))))
$$;

-- Who sees a detail when the person hasn't chosen: contact details only them, everything else people in their courses.
create or replace function public.profile_default_visibility(f text) returns text
language sql immutable as $$ select case when f in ('phone', 'link', 'email') then 'me' else 'everyone' end $$;

-- A person's profile, with only what this viewer may see. Null when the viewer shares no course with them.
create or replace function public.person_card(p uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  me boolean := p = auth.uid();
  teacher boolean;
  pr public.profiles;
  d jsonb;
  vis jsonb;
  f text;
  lvl text;
  out jsonb;
begin
  if not public.shares_course(p) then return null; end if;
  teacher := me or public.teaches_person(p);
  select * into pr from public.profiles where id = p;
  if not found then return null; end if;
  select to_jsonb(x) into d from public.profile_details x where x.user_id = p;
  d := coalesce(d, '{}'::jsonb) || jsonb_build_object('email', pr.email);
  vis := coalesce(d->'visibility', '{}'::jsonb);
  out := jsonb_build_object(
    'id', p,
    'name', coalesce(nullif(pr.full_name, ''), split_part(pr.email, '@', 1)),
    'photo', pr.photo_path,
    'bio', coalesce(pr.bio, ''),
    'is_me', me,
    'roles', coalesce((
      select jsonb_agg(r order by o, r) from (
        select 0 as o, b.name || ' student' as r from public.batch_students bs join public.batches b on b.id = bs.batch_id where bs.user_id = p
        union all
        select 1, case s.role when 'ta' then 'Teaching Assistant' else 'Instructor' end || ' · ' || k.code
          from public.course_staff s join public.courses k on k.id = s.course_id where s.user_id = p
        union all
        select 2, 'Audit student · ' || k.code from public.course_auditors a join public.courses k on k.id = a.course_id where a.user_id = p
      ) roles), '[]'::jsonb));
  foreach f in array array['pronouns', 'role_title', 'workplace', 'location', 'years_in_education', 'interests',
                           'languages', 'hopes', 'phone', 'link', 'email'] loop
    lvl := coalesce(vis->>f, public.profile_default_visibility(f));
    if me or lvl = 'everyone' or (lvl = 'teachers' and teacher) then
      if d ? f and d->>f is not null and d->>f <> '' then out := out || jsonb_build_object(f, d->f); end if;
    end if;
  end loop;
  if me then out := out || jsonb_build_object('visibility', vis); end if;
  return out;
end $$;

-- Everyone in a course, for anyone who can see the course: the teaching team, the batch's students, audit students.
create or replace function public.course_people(c text)
returns table (user_id uuid, full_name text, photo_path text, role text)
language sql stable security definer set search_path = public as $$
  select x.user_id, coalesce(nullif(p.full_name, ''), split_part(p.email, '@', 1)), p.photo_path, x.role
  from (
    select s.user_id, case s.role when 'ta' then 'Teaching Assistant' else 'Instructor' end as role, case s.role when 'ta' then 1 else 0 end as o
      from public.course_staff s where s.course_id = c
    union all
    select b.user_id, 'Student', 2 from public.courses k join public.batch_students b on b.batch_id = k.batch_id where k.id = c
    union all
    select a.user_id, 'Audit student', 3 from public.course_auditors a where a.course_id = c
  ) x join public.profiles p on p.id = x.user_id
  where public.can_see_course(c)
  order by x.o, 2
$$;

revoke all on function public.courses_of(uuid), public.shares_course(uuid), public.teaches_person(uuid),
  public.profile_default_visibility(text), public.person_card(uuid), public.course_people(text) from public, anon;
grant execute on function public.shares_course(uuid), public.teaches_person(uuid), public.profile_default_visibility(text),
  public.person_card(uuid), public.course_people(text) to authenticated;
