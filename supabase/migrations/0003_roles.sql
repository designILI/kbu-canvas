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
