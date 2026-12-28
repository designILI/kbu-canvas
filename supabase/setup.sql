-- KBU Canvas: the whole database in one file (made by scripts/setup-sql.mjs from supabase/migrations).
-- Paste all of it into Supabase → SQL Editor → Run. Safe to run again after an update.

-- Guard: KBU Canvas has its own Supabase project. Refuse to run in any other app's database
-- (for example the Khelum Go tournament app, which has a 'tournaments' table).
do $guard$ begin
  if to_regclass('public.tournaments') is not null or to_regclass('public.matches') is not null then
    raise exception 'STOP: this database belongs to another app (it has tournament tables). Open the kbu-canvas project in Supabase and run this there.';
  end if;
end $guard$;

-- ===== 0001_canvas.sql =====
-- =====================================================================
-- KBU Canvas: the database (Step 8). Who can see and change what is decided HERE,
-- in row-level security and in a few functions, not in the screens.
--
-- What lives in the database:            What stays in the app's code (for now):
--   batches, courses (ids only)             course outlines (sessions, readings, assignments)
--   people and who is in which batch        onboarding tasks, term dates, the calendar
--   who teaches which course (faculty/TA)
--   the teaching team's edits to a run
--   hand-ins (files in private storage) and grades
-- =====================================================================

create extension if not exists pgcrypto schema extensions;

-- ---------------- batches and courses ----------------
create table if not exists public.batches (
  id   text primary key,               -- 'b1', 'b2' (the app's student ids)
  name text not null                   -- 'Batch 1'
);

create table if not exists public.courses (
  id       text primary key,           -- 'course-1', 'b1-course-7' (as in lib/mock/data.ts)
  batch_id text not null references public.batches(id),
  code     text not null default '',
  title    text not null default ''
);

-- ---------------- people ----------------
-- The programme office: an Admin can add people and see every course.
create table if not exists public.app_admins (
  email text primary key check (email = lower(email))
);

create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text not null default '',
  full_name  text not null default '' check (char_length(full_name) <= 120),
  created_at timestamptz not null default now()
);

create table if not exists public.batch_students (
  batch_id text not null references public.batches(id) on delete cascade,
  user_id  uuid not null references auth.users(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (batch_id, user_id)
);

create table if not exists public.course_staff (
  course_id text not null references public.courses(id) on delete cascade,
  user_id   uuid not null references auth.users(id) on delete cascade,
  role      text not null check (role in ('faculty', 'ta')),
  primary key (course_id, user_id)
);

-- An email the office typed in before that person has signed in. Claimed at first sign-in.
create table if not exists public.invites (
  id         uuid primary key default gen_random_uuid(),
  email      text not null check (email = lower(email) and email like '%_@_%._%'),
  full_name  text not null default '',
  kind       text not null check (kind in ('student', 'faculty', 'ta')),
  batch_id   text references public.batches(id) on delete cascade,
  course_id  text references public.courses(id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((kind = 'student') = (batch_id is not null and course_id is null)),
  check ((kind <> 'student') = (course_id is not null and batch_id is null))
);
create unique index if not exists invites_once on public.invites (email, kind, coalesce(batch_id, ''), coalesce(course_id, ''));

-- ---------------- a course run: edits, hand-ins, grades ----------------
-- The teaching team's changes to one batch's run, in the same shape the app uses (RunEdits, without grades).
create table if not exists public.course_edits (
  course_id  text primary key references public.courses(id) on delete cascade,
  edits      jsonb not null default '{}'::jsonb check (jsonb_typeof(edits) = 'object' and octet_length(edits::text) < 500000),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

create table if not exists public.handins (
  course_id     text not null references public.courses(id) on delete cascade,
  assignment_id text not null check (char_length(assignment_id) between 1 and 80),
  student_id    uuid not null references auth.users(id) on delete cascade,
  file_path     text not null,          -- in the private 'handins' bucket: <course>/<assignment>/<student>/<file>
  file_name     text not null check (char_length(file_name) between 1 and 200),
  size          bigint not null check (size > 0 and size <= 20 * 1024 * 1024),
  handed_in_at  timestamptz not null default now(),
  primary key (course_id, assignment_id, student_id)
);

create table if not exists public.grades (
  course_id     text not null references public.courses(id) on delete cascade,
  assignment_id text not null check (char_length(assignment_id) between 1 and 80),
  student_id    uuid not null references auth.users(id) on delete cascade,
  score         int check (score between 0 and 100),
  complete      boolean,
  feedback      text check (char_length(feedback) <= 4000),
  graded_by     uuid references auth.users(id) on delete set null,
  grader_role   text not null default 'ta' check (grader_role in ('faculty', 'ta')),
  returned_at   timestamptz not null default now(),
  primary key (course_id, assignment_id, student_id),
  check (score is not null or complete is not null)
);

-- ---------------- who may ----------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from auth.users u join public.app_admins a on a.email = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null)
$$;

create or replace function public.is_course_staff(c text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (select 1 from public.course_staff where course_id = c and user_id = auth.uid())
$$;

create or replace function public.staff_role(c text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.course_staff where course_id = c and user_id = auth.uid()),
                  case when public.is_admin() then 'faculty' end)
$$;

create or replace function public.is_course_student(c text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.courses k join public.batch_students b on b.batch_id = k.batch_id
                 where k.id = c and b.user_id = auth.uid())
$$;

create or replace function public.can_see_course(c text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_course_staff(c) or public.is_course_student(c)
$$;

-- A teacher sees the students of the batches they teach; a student sees their own profile.
create or replace function public.can_see_person(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p = auth.uid() or public.is_admin() or exists (
    select 1 from public.course_staff s join public.courses k on k.id = s.course_id
    join public.batch_students b on b.batch_id = k.batch_id
    where s.user_id = auth.uid() and b.user_id = p)
$$;

-- ---------------- row-level security ----------------
alter table public.batches        enable row level security;
alter table public.courses        enable row level security;
alter table public.app_admins     enable row level security;  -- no policies: functions only
alter table public.profiles       enable row level security;
alter table public.batch_students enable row level security;
alter table public.course_staff   enable row level security;
alter table public.invites        enable row level security;  -- no policies: functions only
alter table public.course_edits   enable row level security;
alter table public.handins        enable row level security;
alter table public.grades         enable row level security;

drop policy if exists "batches: signed in" on public.batches;
create policy "batches: signed in" on public.batches for select to authenticated using (true);
drop policy if exists "courses: signed in" on public.courses;
create policy "courses: signed in" on public.courses for select to authenticated using (true);

drop policy if exists "profiles: read" on public.profiles;
create policy "profiles: read" on public.profiles for select to authenticated using (public.can_see_person(id));
drop policy if exists "profiles: own name" on public.profiles;
create policy "profiles: own name" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "batch_students: read" on public.batch_students;
create policy "batch_students: read" on public.batch_students for select to authenticated
  using (user_id = auth.uid() or public.can_see_person(user_id));
drop policy if exists "course_staff: read" on public.course_staff;
create policy "course_staff: read" on public.course_staff for select to authenticated
  using (user_id = auth.uid() or public.can_see_course(course_id));

drop policy if exists "course_edits: read" on public.course_edits;
create policy "course_edits: read" on public.course_edits for select to authenticated using (public.can_see_course(course_id));
drop policy if exists "course_edits: add" on public.course_edits;
create policy "course_edits: add" on public.course_edits for insert to authenticated
  with check (public.is_course_staff(course_id) and updated_by = auth.uid());
drop policy if exists "course_edits: change" on public.course_edits;
create policy "course_edits: change" on public.course_edits for update to authenticated
  using (public.is_course_staff(course_id)) with check (public.is_course_staff(course_id) and updated_by = auth.uid());
drop policy if exists "course_edits: undo all" on public.course_edits;
create policy "course_edits: undo all" on public.course_edits for delete to authenticated using (public.is_course_staff(course_id));

-- Hand-ins: a student hands in their own work, and can replace or remove it until it is graded.
create or replace function public.is_graded(c text, a text, s uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.grades where course_id = c and assignment_id = a and student_id = s)
$$;

drop policy if exists "handins: read" on public.handins;
create policy "handins: read" on public.handins for select to authenticated
  using (student_id = auth.uid() or public.is_course_staff(course_id));
drop policy if exists "handins: hand in" on public.handins;
create policy "handins: hand in" on public.handins for insert to authenticated
  with check (student_id = auth.uid() and public.is_course_student(course_id)
              and file_path like course_id || '/' || assignment_id || '/' || auth.uid()::text || '/%');
drop policy if exists "handins: replace" on public.handins;
create policy "handins: replace" on public.handins for update to authenticated
  using (student_id = auth.uid() and not public.is_graded(course_id, assignment_id, student_id))
  with check (student_id = auth.uid() and public.is_course_student(course_id)
              and file_path like course_id || '/' || assignment_id || '/' || auth.uid()::text || '/%');
drop policy if exists "handins: remove" on public.handins;
create policy "handins: remove" on public.handins for delete to authenticated
  using (student_id = auth.uid() and not public.is_graded(course_id, assignment_id, student_id));

-- Grades: the teaching team gives them; a student reads only their own.
drop policy if exists "grades: read" on public.grades;
create policy "grades: read" on public.grades for select to authenticated
  using (student_id = auth.uid() or public.is_course_staff(course_id));
drop policy if exists "grades: give" on public.grades;
create policy "grades: give" on public.grades for insert to authenticated
  with check (public.is_course_staff(course_id) and graded_by = auth.uid()
              and exists (select 1 from public.courses k join public.batch_students b on b.batch_id = k.batch_id
                          where k.id = course_id and b.user_id = student_id));
drop policy if exists "grades: change" on public.grades;
create policy "grades: change" on public.grades for update to authenticated
  using (public.is_course_staff(course_id)) with check (public.is_course_staff(course_id) and graded_by = auth.uid());
drop policy if exists "grades: remove" on public.grades;
create policy "grades: remove" on public.grades for delete to authenticated using (public.is_course_staff(course_id));

-- Supabase gives every new table to anon/authenticated by default: take that back, then grant only what is used.
revoke all on all tables in schema public from anon, authenticated;
grant select on public.batches, public.courses, public.profiles, public.batch_students, public.course_staff to authenticated;
grant update (full_name) on public.profiles to authenticated;
grant select, insert, update, delete on public.course_edits, public.handins, public.grades to authenticated;

-- ---------------- sign-in: claim invites, my access ----------------
-- Called after every sign-in: makes the profile and turns invites for this (confirmed) email into access.
create or replace function public.claim_invites() returns int
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  my_email text;
  n int := 0;
  i record;
begin
  if me is null then return 0; end if;
  select lower(email) into my_email from auth.users where id = me and email_confirmed_at is not null;
  if my_email is null then return 0; end if;
  insert into public.profiles (id, email) values (me, my_email)
    on conflict (id) do update set email = excluded.email;
  for i in select * from public.invites where email = my_email loop
    if i.kind = 'student' then
      insert into public.batch_students (batch_id, user_id) values (i.batch_id, me) on conflict do nothing;
    else
      insert into public.course_staff (course_id, user_id, role) values (i.course_id, me, i.kind)
        on conflict (course_id, user_id) do update set role = excluded.role;
    end if;
    update public.profiles set full_name = i.full_name where id = me and full_name = '' and i.full_name <> '';
    delete from public.invites where id = i.id;
    n := n + 1;
  end loop;
  return n;
end $$;

-- What the signed-in person can open: the app decides their home page from this.
create or replace function public.my_access() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'user_id', auth.uid(),
    'email', (select email from auth.users where id = auth.uid()),
    'name', (select full_name from public.profiles where id = auth.uid()),
    'admin', public.is_admin(),
    'batches', coalesce((select jsonb_agg(batch_id order by batch_id) from public.batch_students where user_id = auth.uid()), '[]'::jsonb),
    'teaches', coalesce((select jsonb_agg(jsonb_build_object('course_id', course_id, 'role', role) order by course_id)
                         from public.course_staff where user_id = auth.uid()), '[]'::jsonb))
$$;

-- A course's class list, for its teaching team: students who have signed in, then those still waiting.
drop function if exists public.course_roster(text);
create or replace function public.course_roster(c text)
returns table (user_id uuid, full_name text, email text, waiting boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_course_staff(c) then raise exception 'Only the teaching team of this course can see its class list.'; end if;
  return query
    select p.id, p.full_name, p.email, false
      from public.courses k join public.batch_students b on b.batch_id = k.batch_id join public.profiles p on p.id = b.user_id
     where k.id = c
    union all
    select null::uuid, i.full_name, i.email, true
      from public.courses k join public.invites i on i.batch_id = k.batch_id and i.kind = 'student'
     where k.id = c
    order by 4, 2, 3;
end $$;

-- ---------------- the office: add and remove people ----------------
create or replace function public.add_person(p_email text, p_name text, p_kind text, p_batch text, p_course text) returns text
language plpgsql security definer set search_path = public as $$
declare
  e text := lower(trim(p_email));
  uid uuid;
begin
  if not public.is_admin() then raise exception 'Only the Admin can add people.'; end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Please enter a valid email address.'; end if;
  if p_kind not in ('student', 'faculty', 'ta') then raise exception 'Choose student, faculty or TA.'; end if;
  if p_kind = 'student' and not exists (select 1 from public.batches where id = p_batch) then raise exception 'Choose a batch.'; end if;
  if p_kind <> 'student' and not exists (select 1 from public.courses where id = p_course) then raise exception 'Choose a course.'; end if;
  select id into uid from auth.users where lower(email) = e and email_confirmed_at is not null;
  if uid is null then
    insert into public.invites (email, full_name, kind, batch_id, course_id)
      values (e, coalesce(trim(p_name), ''), p_kind, case when p_kind = 'student' then p_batch end, case when p_kind <> 'student' then p_course end)
      on conflict do nothing;
    return 'invited';
  end if;
  insert into public.profiles (id, email, full_name) values (uid, e, coalesce(trim(p_name), ''))
    on conflict (id) do update set full_name = case when profiles.full_name = '' then excluded.full_name else profiles.full_name end;
  if p_kind = 'student' then
    insert into public.batch_students (batch_id, user_id) values (p_batch, uid) on conflict do nothing;
  else
    insert into public.course_staff (course_id, user_id, role) values (p_course, uid, p_kind)
      on conflict (course_id, user_id) do update set role = excluded.role;
  end if;
  return 'added';
end $$;

create or replace function public.remove_person(p_email text, p_kind text, p_batch text, p_course text) returns void
language plpgsql security definer set search_path = public as $$
declare e text := lower(trim(p_email)); uid uuid;
begin
  if not public.is_admin() then raise exception 'Only the programme office (an Admin) can remove people.'; end if;
  delete from public.invites where email = e and kind = p_kind
    and coalesce(batch_id, '') = coalesce(p_batch, '') and coalesce(course_id, '') = coalesce(p_course, '');
  select id into uid from auth.users where lower(email) = e;
  if uid is null then return; end if;
  if p_kind = 'student' then delete from public.batch_students where batch_id = p_batch and user_id = uid;
  else delete from public.course_staff where course_id = p_course and user_id = uid; end if;
end $$;

-- Everyone, for the office's People page.
create or replace function public.people_list()
returns table (email text, full_name text, kind text, batch_id text, course_id text, waiting boolean, last_sign_in timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only the Admin can see everyone.'; end if;
  return query
    select p.email, p.full_name, 'student'::text, b.batch_id, null::text, false, u.last_sign_in_at
      from public.batch_students b join public.profiles p on p.id = b.user_id join auth.users u on u.id = b.user_id
    union all
    select p.email, p.full_name, s.role, null::text, s.course_id, false, u.last_sign_in_at
      from public.course_staff s join public.profiles p on p.id = s.user_id join auth.users u on u.id = s.user_id
    union all
    select i.email, i.full_name, i.kind, i.batch_id, i.course_id, true, null::timestamptz from public.invites i
    order by 3, 4, 5, 2, 1;
end $$;

create or replace function public.admin_list() returns setof text
language sql stable security definer set search_path = public as $$
  select email from public.app_admins where public.is_admin() order by email
$$;

create or replace function public.add_admin(p_email text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only an Admin can add another Admin.'; end if;
  if lower(trim(p_email)) !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Please enter a valid email address.'; end if;
  insert into public.app_admins values (lower(trim(p_email))) on conflict do nothing;
end $$;

create or replace function public.remove_admin(p_email text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only an Admin can remove an Admin.'; end if;
  if lower(trim(p_email)) = (select lower(email) from auth.users where id = auth.uid()) then
    raise exception 'You can''t remove yourself, so there is always at least one Admin.';
  end if;
  delete from public.app_admins where email = lower(trim(p_email));
end $$;

-- ---------------- functions: only what the app needs ----------------
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_admin(), public.is_course_staff(text), public.staff_role(text), public.is_course_student(text),
  public.can_see_course(text), public.can_see_person(uuid), public.is_graded(text, text, uuid),
  public.claim_invites(), public.my_access(), public.course_roster(text),
  public.add_person(text, text, text, text, text), public.remove_person(text, text, text, text),
  public.people_list(), public.admin_list(), public.add_admin(text), public.remove_admin(text)
  to authenticated;

-- ---------------- storage (only on Supabase; the local test database has none) ----------------
do $$ begin
  if to_regclass('storage.buckets') is null then return; end if;
  insert into storage.buckets (id, name, public, file_size_limit)
    values ('handins', 'handins', false, 20971520), ('course-files', 'course-files', false, 52428800)
    on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

  -- Hand-ins: <course>/<assignment>/<student>/<file>
  drop policy if exists "handins: upload own" on storage.objects;
  create policy "handins: upload own" on storage.objects for insert to authenticated with check (
    bucket_id = 'handins' and (storage.foldername(name))[3] = auth.uid()::text
    and public.is_course_student((storage.foldername(name))[1]));
  drop policy if exists "handins: read" on storage.objects;
  create policy "handins: read" on storage.objects for select to authenticated using (
    bucket_id = 'handins' and ((storage.foldername(name))[3] = auth.uid()::text
                               or public.is_course_staff((storage.foldername(name))[1])));
  drop policy if exists "handins: remove own" on storage.objects;
  create policy "handins: remove own" on storage.objects for delete to authenticated using (
    bucket_id = 'handins' and (storage.foldername(name))[3] = auth.uid()::text);

  -- Course files (readings the teaching team uploads): <course>/<file>
  drop policy if exists "course files: upload" on storage.objects;
  create policy "course files: upload" on storage.objects for insert to authenticated with check (
    bucket_id = 'course-files' and public.is_course_staff((storage.foldername(name))[1]));
  drop policy if exists "course files: read" on storage.objects;
  create policy "course files: read" on storage.objects for select to authenticated using (
    bucket_id = 'course-files' and public.can_see_course((storage.foldername(name))[1]));
  drop policy if exists "course files: remove" on storage.objects;
  create policy "course files: remove" on storage.objects for delete to authenticated using (
    bucket_id = 'course-files' and public.is_course_staff((storage.foldername(name))[1]));
end $$;

-- ===== 0002_courses.sql =====
-- Every batch and course the app knows about (made by scripts/courses-sql.ts; don't edit by hand).
-- Safe to run again: it adds new ones and updates names; it never deletes.
insert into public.batches (id, name) values
  ('b1', 'Batch 1'),
  ('b2', 'Batch 2')
on conflict (id) do update set name = excluded.name;

insert into public.courses (id, batch_id, code, title) values
  ('mel-onboarding', 'b2', 'MEL Onboarding', 'MEL Onboarding 2027'),
  ('journal', 'b2', 'Journal', 'Reflection Journal & Portfolio'),
  ('course-1', 'b2', 'MEL 701', 'Education in Local, National and Global Perspectives'),
  ('course-2', 'b2', 'Term 2', 'School Leadership 1: Building a Leadership Team'),
  ('course-3', 'b2', 'Term 3', 'School Leadership 2: Schools and Families'),
  ('course-4', 'b2', 'Term 4', 'Instructional and School Leadership: Using Data to Improve Instruction and Learning'),
  ('course-5', 'b2', 'Term 5', 'Instructional Leadership: Mentoring'),
  ('course-6', 'b2', 'Term 6', 'MEL 702 or MEL 703 (to be decided)'),
  ('b1-endterm', 'b1', 'End Term', 'End Term: Reading & Reflection'),
  ('b1-journal', 'b1', 'Journal', 'Reflection Journal & Portfolio'),
  ('b1-jterm', 'b1', 'J Term', 'J Term: Reading, Reflection & Portfolio'),
  ('b1-course-6', 'b1', 'Term 1', 'Harvard Leadership for Learning · Introduction to the Leadership Project'),
  ('b1-course-7', 'b1', 'Term 2', 'School Leadership 1: Building a Leadership Team'),
  ('b1-course-8', 'b1', 'Term 3', 'School Leadership 2: Schools and Families'),
  ('b1-course-9', 'b1', 'Term 4', 'Instructional and School Leadership: Using Data to Improve Instruction and Learning'),
  ('b1-course-10', 'b1', 'Term 5', 'Instructional Leadership: Mentoring'),
  ('b1-course-11', 'b1', 'Term 5', 'Leadership in Higher Education'),
  ('b1-course-12', 'b1', 'Term 6', 'Leadership Project and Portfolio: Completion and Presentation'),
  ('b1-course-5', 'b1', 'Course 5', 'Year End Reflections & Portfolio'),
  ('b1-course-4', 'b1', 'Course 4', 'Integrated Learning'),
  ('b1-course-3', 'b1', 'MEL 703', 'How Children Learn'),
  ('b1-course-2', 'b1', 'Course 2', 'Progressive Pedagogies'),
  ('b1-course-1', 'b1', 'MEL 701', 'Education in Local, National and Global Perspectives'),
  ('b1-onboarding', 'b1', 'MEL Onboarding', 'MEL Onboarding 2026')
on conflict (id) do update set batch_id = excluded.batch_id, code = excluded.code, title = excluded.title;

-- ===== 0003_roles.sql =====
-- =====================================================================
-- Final roles (owner, 7 Dec 2026). Safe to run again.
--   Admin          one person who manages the whole space: every course, adds people (app_admins).
--   Instructor     their own courses only: content, timeline, announcements, grades.   course_staff 'instructor'
--   TA             the same, for each course they are assigned to (one or more).       course_staff 'ta'
--   Student        their batch's courses: reads, engages, hands in, is graded.          batch_students
--   Audit student  a course they enrol in: reads the content only; no hand-ins, no grades.  course_auditors
-- =====================================================================

-- 'faculty' is now called 'instructor'.
alter table public.course_staff drop constraint if exists course_staff_role_check;
update public.course_staff set role = 'instructor' where role = 'faculty';
alter table public.course_staff add constraint course_staff_role_check check (role in ('instructor', 'ta'));

alter table public.grades drop constraint if exists grades_grader_role_check;
update public.grades set grader_role = 'instructor' where grader_role = 'faculty';
alter table public.grades alter column grader_role set default 'ta';
alter table public.grades add constraint grades_grader_role_check check (grader_role in ('instructor', 'ta'));

alter table public.invites drop constraint if exists invites_kind_check;
alter table public.invites drop constraint if exists invites_check;
alter table public.invites drop constraint if exists invites_check1;
alter table public.invites drop constraint if exists invites_where_check;
update public.invites set kind = 'instructor' where kind = 'faculty';
alter table public.invites add constraint invites_kind_check check (kind in ('student', 'audit', 'instructor', 'ta'));
alter table public.invites add constraint invites_where_check check (
  (kind = 'student' and batch_id is not null and course_id is null) or
  (kind <> 'student' and course_id is not null and batch_id is null));

-- Audit students: one row per course they audit.
create table if not exists public.course_auditors (
  course_id text not null references public.courses(id) on delete cascade,
  user_id   uuid not null references auth.users(id) on delete cascade,
  added_at  timestamptz not null default now(),
  primary key (course_id, user_id)
);
alter table public.course_auditors enable row level security;

create or replace function public.is_course_auditor(c text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.course_auditors where course_id = c and user_id = auth.uid())
$$;

create or replace function public.staff_role(c text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.course_staff where course_id = c and user_id = auth.uid()),
                  case when public.is_admin() then 'instructor' end)
$$;

-- Auditors read a course's content (the teaching team's edits, course files) but nothing else:
-- hand-ins need is_course_student, and grades can only be given to a batch's students.
create or replace function public.can_see_course(c text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_course_staff(c) or public.is_course_student(c) or public.is_course_auditor(c)
$$;

create or replace function public.can_see_person(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p = auth.uid() or public.is_admin() or exists (
    select 1 from public.course_staff s join public.courses k on k.id = s.course_id
    join public.batch_students b on b.batch_id = k.batch_id
    where s.user_id = auth.uid() and b.user_id = p) or exists (
    select 1 from public.course_staff s join public.course_auditors a on a.course_id = s.course_id
    where s.user_id = auth.uid() and a.user_id = p)
$$;

drop policy if exists "course_auditors: read" on public.course_auditors;
create policy "course_auditors: read" on public.course_auditors for select to authenticated
  using (user_id = auth.uid() or public.is_course_staff(course_id));
revoke all on public.course_auditors from anon, authenticated;
grant select on public.course_auditors to authenticated;

create or replace function public.claim_invites() returns int
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  my_email text;
  n int := 0;
  i record;
begin
  if me is null then return 0; end if;
  select lower(email) into my_email from auth.users where id = me and email_confirmed_at is not null;
  if my_email is null then return 0; end if;
  insert into public.profiles (id, email) values (me, my_email)
    on conflict (id) do update set email = excluded.email;
  for i in select * from public.invites where email = my_email loop
    if i.kind = 'student' then
      insert into public.batch_students (batch_id, user_id) values (i.batch_id, me) on conflict do nothing;
    elsif i.kind = 'audit' then
      insert into public.course_auditors (course_id, user_id) values (i.course_id, me) on conflict do nothing;
    else
      insert into public.course_staff (course_id, user_id, role) values (i.course_id, me, i.kind)
        on conflict (course_id, user_id) do update set role = excluded.role;
    end if;
    update public.profiles set full_name = i.full_name where id = me and full_name = '' and i.full_name <> '';
    delete from public.invites where id = i.id;
    n := n + 1;
  end loop;
  return n;
end $$;

create or replace function public.my_access() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'user_id', auth.uid(),
    'email', (select email from auth.users where id = auth.uid()),
    'name', (select full_name from public.profiles where id = auth.uid()),
    'admin', public.is_admin(),
    'batches', coalesce((select jsonb_agg(batch_id order by batch_id) from public.batch_students where user_id = auth.uid()), '[]'::jsonb),
    'teaches', coalesce((select jsonb_agg(jsonb_build_object('course_id', course_id, 'role', role) order by course_id)
                         from public.course_staff where user_id = auth.uid()), '[]'::jsonb),
    'audits', coalesce((select jsonb_agg(course_id order by course_id) from public.course_auditors where user_id = auth.uid()), '[]'::jsonb))
$$;

-- The class list now says who is auditing (auditors are listed, but never graded).
drop function if exists public.course_roster(text);
create function public.course_roster(c text)
returns table (user_id uuid, full_name text, email text, waiting boolean, auditing boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_course_staff(c) then raise exception 'Only the teaching team of this course can see its class list.'; end if;
  return query
    select p.id, p.full_name, p.email, false, false
      from public.courses k join public.batch_students b on b.batch_id = k.batch_id join public.profiles p on p.id = b.user_id
     where k.id = c
    union all
    select null::uuid, i.full_name, i.email, true, false
      from public.courses k join public.invites i on i.batch_id = k.batch_id and i.kind = 'student'
     where k.id = c
    union all
    select p.id, p.full_name, p.email, false, true
      from public.course_auditors a join public.profiles p on p.id = a.user_id
     where a.course_id = c
    union all
    select null::uuid, i.full_name, i.email, true, true
      from public.invites i where i.course_id = c and i.kind = 'audit'
    order by 5, 4, 2, 3;
end $$;

create or replace function public.add_person(p_email text, p_name text, p_kind text, p_batch text, p_course text) returns text
language plpgsql security definer set search_path = public as $$
declare
  e text := lower(trim(p_email));
  uid uuid;
begin
  if not public.is_admin() then raise exception 'Only the Admin can add people.'; end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Please enter a valid email address.'; end if;
  if p_kind not in ('student', 'audit', 'instructor', 'ta') then raise exception 'Choose Student, Audit student, Instructor or TA.'; end if;
  if p_kind = 'student' and not exists (select 1 from public.batches where id = p_batch) then raise exception 'A student is added to a batch: choose the batch.'; end if;
  if p_kind <> 'student' and not exists (select 1 from public.courses where id = p_course) then raise exception 'Choose the course.'; end if;
  select id into uid from auth.users where lower(email) = e and email_confirmed_at is not null;
  if uid is null then
    insert into public.invites (email, full_name, kind, batch_id, course_id)
      values (e, coalesce(trim(p_name), ''), p_kind, case when p_kind = 'student' then p_batch end, case when p_kind <> 'student' then p_course end)
      on conflict do nothing;
    return 'invited';
  end if;
  insert into public.profiles (id, email, full_name) values (uid, e, coalesce(trim(p_name), ''))
    on conflict (id) do update set full_name = case when profiles.full_name = '' then excluded.full_name else profiles.full_name end;
  if p_kind = 'student' then
    insert into public.batch_students (batch_id, user_id) values (p_batch, uid) on conflict do nothing;
  elsif p_kind = 'audit' then
    insert into public.course_auditors (course_id, user_id) values (p_course, uid) on conflict do nothing;
  else
    insert into public.course_staff (course_id, user_id, role) values (p_course, uid, p_kind)
      on conflict (course_id, user_id) do update set role = excluded.role;
  end if;
  return 'added';
end $$;

create or replace function public.remove_person(p_email text, p_kind text, p_batch text, p_course text) returns void
language plpgsql security definer set search_path = public as $$
declare e text := lower(trim(p_email)); uid uuid;
begin
  if not public.is_admin() then raise exception 'Only the Admin can remove people.'; end if;
  delete from public.invites where email = e and kind = p_kind
    and coalesce(batch_id, '') = coalesce(p_batch, '') and coalesce(course_id, '') = coalesce(p_course, '');
  select id into uid from auth.users where lower(email) = e;
  if uid is null then return; end if;
  if p_kind = 'student' then delete from public.batch_students where batch_id = p_batch and user_id = uid;
  elsif p_kind = 'audit' then delete from public.course_auditors where course_id = p_course and user_id = uid;
  else delete from public.course_staff where course_id = p_course and user_id = uid; end if;
end $$;

create or replace function public.people_list()
returns table (email text, full_name text, kind text, batch_id text, course_id text, waiting boolean, last_sign_in timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only the Admin can see everyone.'; end if;
  return query
    select p.email, p.full_name, 'student'::text, b.batch_id, null::text, false, u.last_sign_in_at
      from public.batch_students b join public.profiles p on p.id = b.user_id join auth.users u on u.id = b.user_id
    union all
    select p.email, p.full_name, 'audit'::text, null::text, a.course_id, false, u.last_sign_in_at
      from public.course_auditors a join public.profiles p on p.id = a.user_id join auth.users u on u.id = a.user_id
    union all
    select p.email, p.full_name, s.role, null::text, s.course_id, false, u.last_sign_in_at
      from public.course_staff s join public.profiles p on p.id = s.user_id join auth.users u on u.id = s.user_id
    union all
    select i.email, i.full_name, i.kind, i.batch_id, i.course_id, true, null::timestamptz from public.invites i
    order by 3, 4, 5, 2, 1;
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_admin(), public.is_course_staff(text), public.staff_role(text), public.is_course_student(text),
  public.is_course_auditor(text), public.can_see_course(text), public.can_see_person(uuid), public.is_graded(text, text, uuid),
  public.claim_invites(), public.my_access(), public.course_roster(text),
  public.add_person(text, text, text, text, text), public.remove_person(text, text, text, text),
  public.people_list(), public.admin_list(), public.add_admin(text), public.remove_admin(text)
  to authenticated;

-- ===== 0004_messages.sql =====
-- =====================================================================
-- Messages from the teaching team (owner, 7 Dec 2026). Safe to run again.
-- An Instructor or TA writes to the whole class or to chosen people. "Whole class" includes the
-- course's audit students unless the sender leaves them out. Each person sees only messages sent to them.
-- The app also emails them once an email sender is set up (Vercel: RESEND_API_KEY + EMAIL_FROM).
-- =====================================================================

create table if not exists public.course_messages (
  id               uuid primary key default gen_random_uuid(),
  course_id        text not null references public.courses(id) on delete cascade,
  sender_id        uuid references auth.users(id) on delete set null,
  sender_name      text not null default '',
  sender_role      text not null check (sender_role in ('instructor', 'ta')),
  subject          text not null check (char_length(subject) between 1 and 200),
  body             text not null check (char_length(body) between 1 and 10000),
  to_whole_class   boolean not null,
  include_auditors boolean not null default true,
  sent_at          timestamptz not null default now(),
  emailed_at       timestamptz
);

create table if not exists public.message_recipients (
  message_id uuid not null references public.course_messages(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  read_at    timestamptz,
  primary key (message_id, user_id)
);

alter table public.course_messages enable row level security;
alter table public.message_recipients enable row level security;

create or replace function public.is_message_recipient(m uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.message_recipients where message_id = m and user_id = auth.uid())
$$;

drop policy if exists "course_messages: read" on public.course_messages;
create policy "course_messages: read" on public.course_messages for select to authenticated
  using (public.is_course_staff(course_id) or public.is_message_recipient(id));
drop policy if exists "message_recipients: read" on public.message_recipients;
create policy "message_recipients: read" on public.message_recipients for select to authenticated
  using (user_id = auth.uid() or exists (select 1 from public.course_messages m where m.id = message_id and public.is_course_staff(m.course_id)));

revoke all on public.course_messages, public.message_recipients from anon, authenticated;
grant select on public.course_messages, public.message_recipients to authenticated;

-- Send a message. p_to = null: the whole class (students of the batch, and audit students unless
-- p_include_auditors is false). Otherwise only those people, who must be in the course.
create or replace function public.send_course_message(c text, p_subject text, p_body text, p_to uuid[], p_include_auditors boolean)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  role text := public.staff_role(c);
  m uuid;
  everyone uuid[];
begin
  if role is null then raise exception 'Only the Instructor or a TA of this course can message its students.'; end if;
  if coalesce(trim(p_subject), '') = '' then raise exception 'Please add a subject.'; end if;
  if coalesce(trim(p_body), '') = '' then raise exception 'Please write a message.'; end if;
  if p_to is not null and cardinality(p_to) = 0 then raise exception 'Choose at least one person.'; end if;

  -- Everyone who can receive it: the batch's students, and audit students unless left out of a whole-class message.
  select array_agg(distinct u) into everyone from (
    select b.user_id as u from public.courses k join public.batch_students b on b.batch_id = k.batch_id where k.id = c
    union
    select a.user_id from public.course_auditors a where a.course_id = c and (p_to is not null or coalesce(p_include_auditors, true))) x;
  everyone := coalesce(everyone, '{}');
  if p_to is not null then
    if exists (select 1 from unnest(p_to) t(u) where not (u = any (everyone))) then
      raise exception 'Some of the people chosen are not in this course.';
    end if;
    everyone := array(select distinct u from unnest(p_to) t(u));
  end if;
  if cardinality(everyone) = 0 then raise exception 'There is no one to send this to yet: nobody in this course has signed in.'; end if;

  insert into public.course_messages (course_id, sender_id, sender_name, sender_role, subject, body, to_whole_class, include_auditors)
    values (c, auth.uid(), coalesce((select full_name from public.profiles where id = auth.uid()), ''), role,
            trim(p_subject), trim(p_body), p_to is null, coalesce(p_include_auditors, true))
    returning id into m;
  insert into public.message_recipients (message_id, user_id) select m, u from unnest(everyone) t(u);
  return m;
end $$;

-- Who a message went to, with emails: for the sender to send the emails, and for the teaching team.
create or replace function public.message_recipient_list(m uuid)
returns table (user_id uuid, full_name text, email text, read_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.course_messages x where x.id = m and public.is_course_staff(x.course_id)) then
    raise exception 'Only the teaching team of this course can see who a message went to.';
  end if;
  return query select r.user_id, p.full_name, p.email, r.read_at
    from public.message_recipients r join public.profiles p on p.id = r.user_id where r.message_id = m order by 2, 3;
end $$;

create or replace function public.mark_message_read(m uuid) returns void
language sql security definer set search_path = public as $$
  update public.message_recipients set read_at = coalesce(read_at, now()) where message_id = m and user_id = auth.uid()
$$;

create or replace function public.mark_message_emailed(m uuid) returns void
language sql security definer set search_path = public as $$
  update public.course_messages set emailed_at = now() where id = m and public.is_course_staff(course_id)
$$;

revoke execute on function public.is_message_recipient(uuid), public.send_course_message(text, text, text, uuid[], boolean),
  public.message_recipient_list(uuid), public.mark_message_read(uuid), public.mark_message_emailed(uuid) from public, anon;
grant execute on function public.is_message_recipient(uuid), public.send_course_message(text, text, text, uuid[], boolean),
  public.message_recipient_list(uuid), public.mark_message_read(uuid), public.mark_message_emailed(uuid) to authenticated;

-- ===== 0005_course_look.sql =====
-- 0005: course pictures and teaching-team profiles (7 Dec 2026).
-- The teaching team (Instructor, TA) can change a course's card picture and its landing-page banner (kept in
-- course_edits.edits.images), and the photo and short bio of the people who teach the course.
-- A photo and bio belong to the person: a TA on two courses has one profile, shown in both.
-- Who may change someone's profile: that person, anyone on the same course's teaching team, or the Admin.

alter table public.profiles add column if not exists photo_path text;
alter table public.profiles add column if not exists bio text not null default '';
alter table public.profiles drop constraint if exists profiles_photo_path_check;
alter table public.profiles add constraint profiles_photo_path_check check (photo_path is null or char_length(photo_path) <= 300);
alter table public.profiles drop constraint if exists profiles_bio_check;
alter table public.profiles add constraint profiles_bio_check check (char_length(bio) <= 700);

-- p is a user id as text (storage paths are text); a wrong value is simply "no".
create or replace function public.can_edit_profile(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (
    p = auth.uid()::text
    or public.is_admin()
    or exists (select 1 from public.course_staff a join public.course_staff b on b.course_id = a.course_id
               where a.user_id = auth.uid() and b.user_id::text = p))
$$;

-- The people who teach a course, for anyone who can see the course (students, audit students, staff, Admin).
drop function if exists public.course_team(text);
create function public.course_team(c text)
returns table (user_id uuid, full_name text, email text, role text, photo_path text, bio text, can_edit boolean)
language sql stable security definer set search_path = public as $$
  select s.user_id, coalesce(nullif(p.full_name, ''), split_part(p.email, '@', 1)),
         case when public.is_course_staff(c) then p.email else '' end,
         s.role, p.photo_path, coalesce(p.bio, ''), public.can_edit_profile(s.user_id::text)
  from public.course_staff s join public.profiles p on p.id = s.user_id
  where s.course_id = c and public.can_see_course(c)
  order by case s.role when 'instructor' then 0 else 1 end, p.full_name
$$;

-- Save a teaching-team member's name, bio and photo. Leave p_name null to keep the name.
create or replace function public.save_profile(p_user uuid, p_name text, p_bio text, p_photo text) returns void
language plpgsql security definer set search_path = public as $$
declare b text := trim(coalesce(p_bio, '')); n text := trim(coalesce(p_name, ''));
begin
  if not public.can_edit_profile(p_user::text) then
    raise exception 'Only this person, someone who teaches with them, or the Admin can change this profile.';
  end if;
  if char_length(b) > 700 then raise exception 'Please keep the bio to about 5 lines (700 characters at most).'; end if;
  if p_photo is not null and p_photo not like 'person/' || p_user::text || '/%' then
    raise exception 'That photo does not belong to this person.';
  end if;
  if p_name is not null and (n = '' or char_length(n) > 120) then raise exception 'Please enter a name (up to 120 characters).'; end if;
  update public.profiles set bio = b, photo_path = p_photo, full_name = case when p_name is null then full_name else n end
  where id = p_user;
end $$;

revoke all on function public.can_edit_profile(text), public.course_team(text), public.save_profile(uuid, text, text, text) from public;
grant execute on function public.can_edit_profile(text), public.course_team(text), public.save_profile(uuid, text, text, text) to authenticated;

-- Pictures: one public bucket, 5 MB per file, images only. Public because the site is sign-in only and these are
-- course pictures and staff photos meant to be seen; file names are random. Paths:
--   course/<course id>/<file>   (card picture, banner)          by the course's teaching team or the Admin
--   person/<user id>/<file>     (teaching-team photos)          by that person, co-teachers or the Admin
do $$ begin
  if to_regclass('storage.buckets') is null then return; end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('kbu-media', 'kbu-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
    on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

  drop policy if exists "kbu-media: add" on storage.objects;
  create policy "kbu-media: add" on storage.objects for insert to authenticated with check (
    bucket_id = 'kbu-media' and (
      ((storage.foldername(name))[1] = 'course' and public.is_course_staff((storage.foldername(name))[2]))
      or ((storage.foldername(name))[1] = 'person' and public.can_edit_profile((storage.foldername(name))[2]))));
  drop policy if exists "kbu-media: remove" on storage.objects;
  create policy "kbu-media: remove" on storage.objects for delete to authenticated using (
    bucket_id = 'kbu-media' and (
      ((storage.foldername(name))[1] = 'course' and public.is_course_staff((storage.foldername(name))[2]))
      or ((storage.foldername(name))[1] = 'person' and public.can_edit_profile((storage.foldername(name))[2]))));
  -- Deleting needs the row to be visible to the person deleting it.
  drop policy if exists "kbu-media: see own uploads" on storage.objects;
  create policy "kbu-media: see own uploads" on storage.objects for select to authenticated using (
    bucket_id = 'kbu-media' and (
      ((storage.foldername(name))[1] = 'course' and public.is_course_staff((storage.foldername(name))[2]))
      or ((storage.foldername(name))[1] = 'person' and public.can_edit_profile((storage.foldername(name))[2]))));
end $$;

-- ===== 0006_handin_time_materials.sql =====
-- 0006: hand-in times from the database's clock, and course materials the teaching team can keep hidden (7 Dec 2026).

-- 1. The time a piece of work was handed in is always the database's own clock, never the student's device:
--    a wrong or changed phone clock can't make late work look on time.
create or replace function public.handins_stamp_time() returns trigger
language plpgsql set search_path = public as $$
begin
  new.handed_in_at := now();
  return new;
end $$;
drop trigger if exists handins_stamp_time on public.handins;
create trigger handins_stamp_time before insert or update of file_path, file_name, size, handed_in_at on public.handins
  for each row execute function public.handins_stamp_time();

-- 2. Course materials: slides, handouts, links. The teaching team adds them and chooses who sees them:
--      hidden   (shown = false, show_from = null)   only the teaching team sees it
--      shown    (shown = true)                      students see it now
--      from     (shown = false, show_from = time)   students see it from that date and time
create table if not exists public.course_materials (
  id          uuid primary key default gen_random_uuid(),
  course_id   text not null references public.courses(id) on delete cascade,
  title       text not null check (char_length(trim(title)) between 1 and 200),
  note        text not null default '' check (char_length(note) <= 1000),
  file_path   text check (file_path is null or char_length(file_path) <= 300),  -- private bucket 'course-files': <course>/materials/<file>
  file_name   text check (file_name is null or char_length(file_name) <= 200),
  size        bigint,
  link        text check (link is null or (char_length(link) <= 500 and link ~* '^https?://')),
  shown       boolean not null default false,
  show_from   timestamptz,
  created_by  uuid default auth.uid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (file_path is not null or link is not null)
);
create index if not exists course_materials_course on public.course_materials (course_id);
alter table public.course_materials enable row level security;

-- Can students see this material now?
create or replace function public.material_open(shown boolean, show_from timestamptz) returns boolean
language sql stable set search_path = public as $$
  select shown or (show_from is not null and show_from <= now())
$$;

drop policy if exists "materials: read" on public.course_materials;
create policy "materials: read" on public.course_materials for select to authenticated using (
  public.is_course_staff(course_id) or (public.can_see_course(course_id) and public.material_open(shown, show_from)));
drop policy if exists "materials: add" on public.course_materials;
create policy "materials: add" on public.course_materials for insert to authenticated with check (public.is_course_staff(course_id));
drop policy if exists "materials: change" on public.course_materials;
create policy "materials: change" on public.course_materials for update to authenticated
  using (public.is_course_staff(course_id)) with check (public.is_course_staff(course_id));
drop policy if exists "materials: remove" on public.course_materials;
create policy "materials: remove" on public.course_materials for delete to authenticated using (public.is_course_staff(course_id));
grant select, insert, update, delete on public.course_materials to authenticated;
revoke all on function public.material_open(boolean, timestamptz) from public;
grant execute on function public.material_open(boolean, timestamptz) to authenticated;

create or replace function public.materials_touch() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists materials_touch on public.course_materials;
create trigger materials_touch before update on public.course_materials for each row execute function public.materials_touch();

-- 3. Files of hidden materials stay locked: in course-files, anything under <course>/materials/ opens for a student
--    only while its material is shown. (Readings, at <course>/<file>, work as before.)
do $$ begin
  if to_regclass('storage.buckets') is null then return; end if;
  drop policy if exists "course files: read" on storage.objects;
  create policy "course files: read" on storage.objects for select to authenticated using (
    bucket_id = 'course-files' and public.can_see_course((storage.foldername(name))[1]) and (
      (storage.foldername(name))[2] is distinct from 'materials'
      or public.is_course_staff((storage.foldername(name))[1])
      or exists (select 1 from public.course_materials m
                 where m.file_path = name and public.material_open(m.shown, m.show_from))));
end $$;

-- ===== 0007_course_order.sql =====
-- 0007: each person can arrange the course cards on their dashboard (7 Dec 2026).
-- The order is a list of course ids, kept with their profile so it is the same on their phone and computer.
-- Only the person changes their own (the "profiles: own name" policy allows updates to one's own row only).
alter table public.profiles add column if not exists course_order text[] not null default '{}';
alter table public.profiles drop constraint if exists profiles_course_order_check;
alter table public.profiles add constraint profiles_course_order_check
  check (cardinality(course_order) <= 200 and char_length(array_to_string(course_order, ',')) <= 8000);
grant update (course_order) on public.profiles to authenticated;

-- ===== 0008_reminder_courses.sql =====
-- 0008: deadline reminders are opt-in, per course (7 Dec 2026). A student turns them on for the courses they want;
-- the list of those course ids is kept with their profile (same on every device; only they can change it).
alter table public.profiles add column if not exists reminder_courses text[] not null default '{}';
alter table public.profiles drop constraint if exists profiles_reminder_courses_check;
alter table public.profiles add constraint profiles_reminder_courses_check
  check (cardinality(reminder_courses) <= 200 and char_length(array_to_string(reminder_courses, ',')) <= 8000);
grant update (reminder_courses) on public.profiles to authenticated;

-- ===== 0009_reminder_delivery.sql =====
-- 0009: deadline reminders by email and phone notification, also when KBU Canvas isn't open (7 Dec 2026).
-- Every few minutes a timer in Supabase (pg_cron, set up once by hand: docs/SETUP.md Part 7) calls the website's
-- /api/cron/reminders. The website works out which deadlines are about 30 minutes away (the dates live in the
-- app's code plus the teaching team's edits), then asks deadline_reminder_targets() who to remind. The database
-- answers only for students in that course's batch who turned reminders on for the course and haven't handed in,
-- and hands each person out once per deadline (reminder_log), so a second run never sends twice.

-- The student's choice of how to be reminded (the courses are in reminder_courses, 0008).
alter table public.profiles add column if not exists reminder_email boolean not null default true;
grant update (reminder_email) on public.profiles to authenticated;

-- A phone or computer that may receive notifications: one row per device the student turned them on for.
create table if not exists public.push_subscriptions (
  endpoint   text primary key check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  p256dh     text not null check (char_length(p256dh) between 20 and 200),
  auth       text not null check (char_length(auth) between 8 and 100),
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
drop policy if exists "own devices: read" on public.push_subscriptions;
create policy "own devices: read" on public.push_subscriptions for select to authenticated using (user_id = auth.uid());
drop policy if exists "own devices: add" on public.push_subscriptions;
create policy "own devices: add" on public.push_subscriptions for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "own devices: change" on public.push_subscriptions;
create policy "own devices: change" on public.push_subscriptions for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own devices: remove" on public.push_subscriptions;
create policy "own devices: remove" on public.push_subscriptions for delete to authenticated using (user_id = auth.uid());
grant select, insert, update, delete on public.push_subscriptions to authenticated;

-- Who has been reminded of which deadline. A moved deadline (new time) is a new reminder. No policies: functions only.
create table if not exists public.reminder_log (
  user_id       uuid not null references auth.users(id) on delete cascade,
  course_id     text not null references public.courses(id) on delete cascade,
  assignment_id text not null,
  due           timestamptz not null,
  sent_at       timestamptz not null default now(),
  primary key (user_id, course_id, assignment_id, due)
);
alter table public.reminder_log enable row level security;

-- p_items: [{"course": "course-1", "assignment": "essay", "due": "2026-12-07T23:59:00+05:30"}, ...]
-- Returns each person to remind once, with their email (if they want email) and their devices.
create or replace function public.deadline_reminder_targets(p_items jsonb)
returns table (user_id uuid, full_name text, email text, course_id text, assignment_id text, due timestamptz, devices jsonb)
language plpgsql security definer set search_path = public as $$
begin
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) > 500 then
    raise exception 'A list of deadlines is needed.';
  end if;
  return query
  with items as (
    select i->>'course' as c, i->>'assignment' as a, (i->>'due')::timestamptz as d
    from jsonb_array_elements(p_items) i
  ),
  wanted as (
    select bs.user_id as u, it.c, it.a, it.d
    from items it
    join public.courses co on co.id = it.c
    join public.batch_students bs on bs.batch_id = co.batch_id
    join public.profiles p on p.id = bs.user_id
    where it.c = any (p.reminder_courses)
      and not exists (select 1 from public.handins h where h.course_id = it.c and h.assignment_id = it.a and h.student_id = bs.user_id)
  ),
  logged as (
    insert into public.reminder_log as l (user_id, course_id, assignment_id, due)
    select w.u, w.c, w.a, w.d from wanted w
    on conflict do nothing
    returning l.user_id, l.course_id, l.assignment_id, l.due
  )
  select lg.user_id, p.full_name,
         case when p.reminder_email then nullif(coalesce(nullif(p.email, ''), u.email), '') end,
         lg.course_id, lg.assignment_id, lg.due,
         coalesce((select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth))
                   from public.push_subscriptions s where s.user_id = lg.user_id), '[]'::jsonb)
  from logged lg
  join public.profiles p on p.id = lg.user_id
  join auth.users u on u.id = lg.user_id;
end $$;
revoke execute on function public.deadline_reminder_targets(jsonb) from public, anon, authenticated;
grant execute on function public.deadline_reminder_targets(jsonb) to service_role;

-- A device the phone company says is gone (the student uninstalled or turned notifications off).
create or replace function public.forget_push_device(p_endpoint text) returns void
language sql security definer set search_path = public as $$
  delete from public.push_subscriptions where endpoint = p_endpoint;
$$;
revoke execute on function public.forget_push_device(text) from public, anon, authenticated;
grant execute on function public.forget_push_device(text) to service_role;

-- Old log rows are not needed once the deadline has long passed.
delete from public.reminder_log where due < now() - interval '60 days';

-- ===== 0010_tours_seen.sql =====
-- 0010: the first-time tour shows once per account, not once per device (7 Dec 2026).
-- profiles.tours_seen lists the tours this person has seen ('student', 'teaching').
alter table public.profiles add column if not exists tours_seen text[] not null default '{}';
alter table public.profiles drop constraint if exists profiles_tours_seen_check;
alter table public.profiles add constraint profiles_tours_seen_check check (cardinality(tours_seen) <= 20);

create or replace function public.mark_tour_seen(p_tour text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  if p_tour is null or p_tour !~ '^[a-z]{1,20}$' then raise exception 'Unknown tour.'; end if;
  update public.profiles set tours_seen = array_append(tours_seen, p_tour)
  where id = auth.uid() and not (p_tour = any (tours_seen));
end $$;
revoke execute on function public.mark_tour_seen(text) from public, anon;
grant execute on function public.mark_tour_seen(text) to authenticated;

-- ===== 0011_people_profiles.sql =====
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

-- ===== 0012_learning_interests.sql =====
-- 0012: "More learning at KBU" (7 Dec 2026). The Courses page lists workshops, professional development, integrated
-- learning programmes and independent courses (the list itself is in the code: lib/learning.ts). A signed-in person
-- can mark "I'm interested" on any of them; only they see their own marks, and the programme office (Admin) sees
-- how many people are interested in each, and who.

create table if not exists public.learning_interests (
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  offering_id text not null check (offering_id ~ '^[a-z0-9-]{1,60}$'),
  created_at  timestamptz not null default now(),
  primary key (user_id, offering_id)
);
alter table public.learning_interests enable row level security;
drop policy if exists "learning_interests: own" on public.learning_interests;
create policy "learning_interests: own" on public.learning_interests for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.learning_interests from anon, authenticated;
grant select, insert, delete on public.learning_interests to authenticated;

-- For the programme office: who is interested in what (name and email), newest first.
create or replace function public.learning_interest_list()
returns table (offering_id text, user_id uuid, full_name text, email text, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only the programme office can see who is interested.'; end if;
  return query
    select i.offering_id, i.user_id, coalesce(nullif(p.full_name, ''), split_part(p.email, '@', 1)), p.email, i.created_at
    from public.learning_interests i join public.profiles p on p.id = i.user_id
    order by i.offering_id, i.created_at desc;
end $$;
revoke all on function public.learning_interest_list() from public, anon;
grant execute on function public.learning_interest_list() to authenticated;

-- ===== 0013_learning_offerings.sql =====
-- 0013: the programme office keeps the "More learning" list itself (7 Dec 2026). Workshops, professional development,
-- integrated learning programmes and independent courses are rows here, added and changed on Courses → Manage.
--   status: 'draft' = only the programme office sees it; 'open' = everyone signed in sees it and can say they're
--   interested; 'closed' = still shown, but not taking names (full, or sign-up over).
--   placeholder = details still to confirm (shows the "To confirm" flag).
-- Created once with the 8 sample offerings; running setup.sql again never brings back ones the office deleted.

do $$ begin
  if to_regclass('public.learning_offerings') is null then
    create table public.learning_offerings (
      id          text primary key check (id ~ '^[a-z0-9-]{1,60}$'),
      kind        text not null check (kind in ('workshop', 'pd', 'integrated', 'independent')),
      title       text not null check (char_length(trim(title)) between 3 and 120),
      about       text not null default '' check (char_length(about) <= 400),
      when_text   text not null default '' check (char_length(when_text) <= 80),
      starts      date not null,
      ends        date check (ends is null or ends >= starts),
      place       text not null default '' check (char_length(place) <= 80),
      length_text text not null default '' check (char_length(length_text) <= 60),
      credits     numeric(3,1) not null default 0 check (credits between 0 and 20),
      who         text not null default '' check (char_length(who) <= 120),
      how_to_join text not null default '' check (char_length(how_to_join) <= 300),
      link        text not null default '' check (link = '' or (link ~* '^https?://[^ ]+$' and char_length(link) <= 300)),
      status      text not null default 'draft' check (status in ('draft', 'open', 'closed')),
      placeholder boolean not null default false,
      updated_at  timestamptz not null default now()
    );
    insert into public.learning_offerings (id, kind, title, about, when_text, starts, ends, place, length_text, credits, who, status, placeholder) values
      ('ws-reflective-writing', 'workshop', 'Writing to Reflect: Keeping a Practice Journal', 'Simple ways to write about your teaching each week, and turn those notes into evidence for your portfolio.', '16–17 January 2027', '2027-01-16', '2027-01-17', 'Online', '2 evenings', 1, 'MEL students and alumni', 'open', true),
      ('ws-ai-classroom', 'workshop', 'AI in the Classroom, Carefully', 'What AI tools can and can''t do for planning and feedback, with a clear school policy you can adapt.', '20 February 2027', '2027-02-20', '2027-02-20', 'In person at KBU', '1 day', 1, 'Teachers and school leaders', 'open', true),
      ('pd-coaching-circle', 'pd', 'Instructional Coaching Circle', 'Meet monthly with other school leaders to practise observing lessons and giving useful feedback.', 'Monthly, March – August 2027', '2027-03-06', '2027-08-31', 'Online', '6 sessions', 2, 'Heads of school, coordinators, senior teachers', 'open', true),
      ('pd-plc', 'pd', 'Leading a Professional Learning Community', 'Set up and run a group of teachers who study student work together and try new approaches.', '3 Saturdays in April 2027', '2027-04-03', '2027-04-24', 'In person at KBU', '3 Saturdays', 1, 'Teachers and school leaders', 'open', true),
      ('il-school-visits', 'integrated', 'Learning from Sikkim''s Schools: School Visit Programme', 'Visit schools across Sikkim with your cohort, observe, interview leaders, and write a short case.', 'Term 3 break, June 2027', '2027-06-28', '2027-07-04', 'In schools', '1 week', 2, 'MEL students', 'open', true),
      ('il-leadership-lab', 'integrated', 'Leadership Project Lab', 'A year-long space to plan, try and reflect on a change in your own school, with a mentor.', 'February – November 2027', '2027-02-13', '2027-11-30', 'Online and in person', 'Whole year', 3, 'MEL Batch 1 (Year 2)', 'open', true),
      ('ind-buddhist-education', 'independent', 'Buddhist Thought and Education', 'Mindfulness, compassion and the purpose of education, read alongside today''s schools.', 'Starts any time from January 2027', '2027-01-11', null, 'Self-paced online', 'About 8 weeks', 2, 'Anyone with a KBU account', 'open', true),
      ('ind-data-foundations', 'independent', 'Using Data in School: Foundations', 'Read simple school data, ask good questions about it, and plan one small change.', 'Starts any time from March 2027', '2027-03-01', null, 'Self-paced online', 'About 4 weeks', 0, 'Anyone with a KBU account', 'open', true);
  end if;
end $$;

alter table public.learning_offerings enable row level security;
drop policy if exists "learning_offerings: read" on public.learning_offerings;
create policy "learning_offerings: read" on public.learning_offerings for select to authenticated
  using (status <> 'draft' or public.is_admin());
drop policy if exists "learning_offerings: office" on public.learning_offerings;
create policy "learning_offerings: office" on public.learning_offerings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
revoke all on public.learning_offerings from anon, authenticated;
grant select, insert, update, delete on public.learning_offerings to authenticated;

-- Deleting an offering removes the interest marks with it; a mark must be for an offering that exists.
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'learning_interests_offering_fk') then
    alter table public.learning_interests add constraint learning_interests_offering_fk
      foreign key (offering_id) references public.learning_offerings(id) on delete cascade not valid;
  end if;
end $$;

-- Interest only in offerings that are open.
drop policy if exists "learning_interests: own" on public.learning_interests;
create policy "learning_interests: own" on public.learning_interests for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from public.learning_offerings o where o.id = offering_id and o.status = 'open'));

-- ===== 0014_feedback.sql =====
-- 0014: the Feedback button (9 Dec 2026). Anyone signed in can send a Problem, an Idea or a Question: a short message,
-- the page and device (added by the site), and an optional screenshot. People see only their own; the programme
-- office (Admin) reads everything on one page (/admin/feedback) and marks each one Seen or Done.

create table if not exists public.feedback (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind            text not null check (kind in ('problem', 'idea', 'question')),
  message         text not null check (length(btrim(message)) between 1 and 2000),
  page            text not null default '' check (length(page) <= 300),
  device          text not null default '' check (length(device) <= 300),
  screenshot_path text check (screenshot_path is null or (length(screenshot_path) <= 300 and screenshot_path like (user_id::text || '/%'))),
  status          text not null default 'new' check (status in ('new', 'seen', 'done')),
  created_at      timestamptz not null default now()
);
create index if not exists feedback_created_idx on public.feedback (created_at desc);
alter table public.feedback enable row level security;

drop policy if exists "feedback: send own" on public.feedback;
create policy "feedback: send own" on public.feedback for insert to authenticated
  with check (user_id = auth.uid() and status = 'new');
drop policy if exists "feedback: read own or office" on public.feedback;
create policy "feedback: read own or office" on public.feedback for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists "feedback: office marks" on public.feedback;
create policy "feedback: office marks" on public.feedback for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "feedback: office removes" on public.feedback;
create policy "feedback: office removes" on public.feedback for delete to authenticated using (public.is_admin());

revoke all on public.feedback from anon, authenticated;
grant select, insert, delete on public.feedback to authenticated;
grant update (status) on public.feedback to authenticated;

-- For the programme office: every message with the sender's name and email, newest first.
create or replace function public.feedback_list()
returns table (id uuid, kind text, message text, page text, device text, screenshot_path text, status text,
               created_at timestamptz, full_name text, email text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only the programme office can read all feedback.'; end if;
  return query
    select f.id, f.kind, f.message, f.page, f.device, f.screenshot_path, f.status, f.created_at,
           coalesce(nullif(p.full_name, ''), split_part(coalesce(p.email, ''), '@', 1)), coalesce(p.email, '')
    from public.feedback f left join public.profiles p on p.id = f.user_id
    order by f.created_at desc;
end $$;
revoke all on function public.feedback_list() from public, anon;
grant execute on function public.feedback_list() to authenticated;

-- Screenshots: a private folder, <user id>/<file>. The sender uploads their own; only they and the office can open them.
do $$ begin
  if to_regclass('storage.buckets') is null then return; end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('feedback', 'feedback', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
    on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

  drop policy if exists "feedback files: upload own" on storage.objects;
  create policy "feedback files: upload own" on storage.objects for insert to authenticated with check (
    bucket_id = 'feedback' and (storage.foldername(name))[1] = auth.uid()::text);
  drop policy if exists "feedback files: read" on storage.objects;
  create policy "feedback files: read" on storage.objects for select to authenticated using (
    bucket_id = 'feedback' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
  drop policy if exists "feedback files: office removes" on storage.objects;
  create policy "feedback files: office removes" on storage.objects for delete to authenticated using (
    bucket_id = 'feedback' and public.is_admin());
end $$;

-- ===== 0015_offering_batch.sql =====
-- 0015: "More learning" offerings only for one batch (9 Dec 2026). The programme office can set an offering to
-- "Only Batch 1" or "Only Batch 2" (only_batch); everyone still sees it, but only that batch can say they're
-- interested. Empty = everyone. The sample "Leadership Project Lab" (for Batch 1, Year 2) is set once, when the
-- column is first added; running setup.sql again never changes what the office chose.

do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'learning_offerings' and column_name = 'only_batch') then
    alter table public.learning_offerings add column only_batch text references public.batches(id) on delete set null;
    update public.learning_offerings set only_batch = 'b1' where id = 'il-leadership-lab' and exists (select 1 from public.batches where id = 'b1');
  end if;
end $$;

-- Interest only in open offerings, and, for a one-batch offering, only from students of that batch.
drop policy if exists "learning_interests: own" on public.learning_interests;
create policy "learning_interests: own" on public.learning_interests for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (
    select 1 from public.learning_offerings o
    where o.id = offering_id and o.status = 'open'
      and (o.only_batch is null or exists (select 1 from public.batch_students b where b.batch_id = o.only_batch and b.user_id = auth.uid()))));

-- ===== 0016_grade_releases.sql =====
-- 0016: "Release grades" (10 Dec 2026). Grades for an assignment stay hidden from students until the teaching team
-- releases them (all at once, after grading the batch). After that, new grades for that assignment show straight
-- away. A release is a row here; the teaching team can see and add releases, students can only see them.
-- When this table is first made, every assignment that already has grades counts as released, so nothing a student
-- could already see disappears. Running setup.sql again never releases anything.

do $$ begin
  if to_regclass('public.grade_releases') is null then
    create table public.grade_releases (
      course_id     text not null references public.courses(id) on delete cascade,
      assignment_id text not null check (char_length(assignment_id) between 1 and 80),
      released_at   timestamptz not null default now(),
      released_by   uuid default auth.uid() references auth.users(id) on delete set null,
      primary key (course_id, assignment_id)
    );
    insert into public.grade_releases (course_id, assignment_id, released_by)
      select distinct course_id, assignment_id, null::uuid from public.grades
      on conflict do nothing;
  end if;
end $$;

alter table public.grade_releases enable row level security;
drop policy if exists "grade_releases: read" on public.grade_releases;
create policy "grade_releases: read" on public.grade_releases for select to authenticated using (public.can_see_course(course_id));
drop policy if exists "grade_releases: release" on public.grade_releases;
create policy "grade_releases: release" on public.grade_releases for insert to authenticated
  with check (public.is_course_staff(course_id) and released_by = auth.uid());
revoke all on public.grade_releases from anon, authenticated;
grant select, insert on public.grade_releases to authenticated;

-- A student reads their own grade only once that assignment's grades are released; the teaching team reads all.
drop policy if exists "grades: read" on public.grades;
create policy "grades: read" on public.grades for select to authenticated
  using (public.is_course_staff(course_id)
         or (student_id = auth.uid()
             and exists (select 1 from public.grade_releases r where r.course_id = grades.course_id and r.assignment_id = grades.assignment_id)));

-- ===== 0017_task_ticks.sql =====
-- 0017: the onboarding checklist is saved per student (28 Dec 2026). Until now a student's ticks stayed on their
-- device and everyone saw the same sample ticks. One row = one tick. `office` says whose tick it is: a student adds
-- and removes only their own (office = false); the programme office ticks its tasks for a student (office = true).
-- The app counts an office task as done only from an office tick, so a student can never tick one themselves.
create table if not exists public.task_ticks (
  student_id uuid not null references auth.users(id) on delete cascade,
  task_id    text not null check (task_id ~ '^[a-z0-9-]{1,40}$'),
  office     boolean not null default false,
  ticked_at  timestamptz not null default now(),
  ticked_by  uuid default auth.uid() references auth.users(id) on delete set null,
  primary key (student_id, task_id, office)
);
alter table public.task_ticks enable row level security;

create or replace function public.is_batch_student(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select (p = auth.uid() or public.is_admin()) and exists (select 1 from public.batch_students where user_id = p)
$$;

drop policy if exists "task_ticks: read" on public.task_ticks;
create policy "task_ticks: read" on public.task_ticks for select to authenticated
  using (student_id = auth.uid() or public.is_admin());
drop policy if exists "task_ticks: tick" on public.task_ticks;
create policy "task_ticks: tick" on public.task_ticks for insert to authenticated
  with check (ticked_by = auth.uid() and public.is_batch_student(student_id)
              and ((office and public.is_admin()) or (not office and student_id = auth.uid())));
drop policy if exists "task_ticks: untick" on public.task_ticks;
create policy "task_ticks: untick" on public.task_ticks for delete to authenticated
  using ((office and public.is_admin()) or (not office and student_id = auth.uid()));
revoke all on public.task_ticks from anon, authenticated;
grant select, delete on public.task_ticks to authenticated;
grant insert (student_id, task_id, office) on public.task_ticks to authenticated;

-- The office's page: every student of a batch who has signed in, with their own ticks and the office's.
create or replace function public.office_checklist(p_batch text)
returns table (user_id uuid, full_name text, email text, mine text[], office text[])
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only the Admin can see everyone''s checklist.'; end if;
  return query
    select b.user_id, p.full_name, p.email,
      coalesce((select array_agg(t.task_id) from public.task_ticks t where t.student_id = b.user_id and not t.office), '{}'),
      coalesce((select array_agg(t.task_id) from public.task_ticks t where t.student_id = b.user_id and t.office), '{}')
    from public.batch_students b join public.profiles p on p.id = b.user_id
    where b.batch_id = p_batch
    order by lower(p.full_name), p.email;
end $$;
revoke execute on function public.is_batch_student(uuid), public.office_checklist(text) from public, anon;
grant execute on function public.is_batch_student(uuid), public.office_checklist(text) to authenticated;
