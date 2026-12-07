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
