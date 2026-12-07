-- 0008: deadline reminders are opt-in, per course (7 Dec 2026). A student turns them on for the courses they want;
-- the list of those course ids is kept with their profile (same on every device; only they can change it).
alter table public.profiles add column if not exists reminder_courses text[] not null default '{}';
alter table public.profiles drop constraint if exists profiles_reminder_courses_check;
alter table public.profiles add constraint profiles_reminder_courses_check
  check (cardinality(reminder_courses) <= 200 and char_length(array_to_string(reminder_courses, ',')) <= 8000);
grant update (reminder_courses) on public.profiles to authenticated;
