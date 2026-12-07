-- 0007: each person can arrange the course cards on their dashboard (7 Dec 2026).
-- The order is a list of course ids, kept with their profile so it is the same on their phone and computer.
-- Only the person changes their own (the "profiles: own name" policy allows updates to one's own row only).
alter table public.profiles add column if not exists course_order text[] not null default '{}';
alter table public.profiles drop constraint if exists profiles_course_order_check;
alter table public.profiles add constraint profiles_course_order_check
  check (cardinality(course_order) <= 200 and char_length(array_to_string(course_order, ',')) <= 8000);
grant update (course_order) on public.profiles to authenticated;
