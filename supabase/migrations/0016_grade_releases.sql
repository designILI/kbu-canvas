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
