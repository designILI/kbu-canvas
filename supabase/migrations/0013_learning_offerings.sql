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
