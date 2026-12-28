-- Checks for the KBU Canvas database. Run with: PGHOST=/tmp PGUSER=postgres npm run test:db
-- Every check prints PASS; the first failure stops the run.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = warning;

create schema tests;
grant usage on schema tests to anon, authenticated, service_role;
create table tests.ids (k text primary key, v text);
grant all on tests.ids to anon, authenticated, service_role;
create function tests.ok(cond boolean, label text) returns void language plpgsql as $$
begin
  if cond is not true then raise exception 'FAIL: %', label; end if;
  raise notice 'PASS: %', label;
end $$;
create function tests.expect_error(stmt text, fragment text, label text) returns void language plpgsql as $$
declare n int;
begin
  begin
    execute stmt;
    get diagnostics n = row_count;
  exception when others then
    if position(lower(fragment) in lower(sqlerrm)) > 0 then raise notice 'PASS: % (blocked: "%")', label, sqlerrm; return; end if;
    raise exception 'FAIL: % — wrong error: %', label, sqlerrm;
  end;
  if fragment = '0 rows' and n = 0 then raise notice 'PASS: % (no rows changed)', label; return; end if;
  raise exception 'FAIL: % — expected it to be blocked but it succeeded (% rows)', label, n;
end $$;
create function tests.id(key text) returns uuid language sql stable as $$ select v::uuid from tests.ids where k = key $$;
create function tests.login(key text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', coalesce((select v from tests.ids where k = key), ''), false)
$$;
grant execute on all functions in schema tests to anon, authenticated, service_role;
set client_min_messages = notice;

-- People (placeholders only)
insert into auth.users (email) values ('office@example.org'), ('stranger@example.org');
insert into auth.users (email, email_confirmed_at) values ('unconfirmed@example.org', null);
insert into tests.ids select split_part(email, '@', 1), id::text from auth.users;
insert into public.app_admins values ('office@example.org');

-- ---------------- the office adds people ----------------
select tests.login('stranger'); set role authenticated;
select tests.expect_error($$select public.add_person('x@example.org', 'X', 'student', 'b2', null)$$, 'Only the Admin', 'someone who is not an Admin cannot add people');
select tests.expect_error($$select public.people_list()$$, 'Only the Admin', 'and cannot list everyone');
reset role;

select tests.login('office'); set role authenticated;
select tests.ok(public.is_admin(), 'the office email is an Admin');
select tests.ok(public.add_person('TA@Example.org', 'Sample TA', 'ta', null, 'course-1') = 'invited', 'a TA who has not signed in yet waits as an invite');
select tests.ok(public.add_person('faculty@example.org', 'Sample Instructor', 'instructor', null, 'b1-course-3') = 'invited', 'instructor invited');
select tests.ok(public.add_person('student.b2@example.org', 'Student Two', 'student', 'b2', null) = 'invited', 'student invited to Batch 2');
select tests.ok(public.add_person('other.b2@example.org', 'Other Two', 'student', 'b2', null) = 'invited', 'second Batch 2 student invited');
select tests.ok(public.add_person('student.b1@example.org', 'Student One', 'student', 'b1', null) = 'invited', 'Batch 1 student invited');
select tests.ok(public.add_person('auditor@example.org', 'Observer', 'audit', null, 'course-1') = 'invited', 'an audit student is invited to one course');
select tests.expect_error($$select public.add_person('x@example.org', '', 'audit', 'b2', null)$$, 'Choose the course', 'an audit student needs a course, not a batch');
select tests.ok(public.add_person('unconfirmed@example.org', '', 'student', 'b2', null) = 'invited', 'unconfirmed email waits too');
select public.add_person('student.b2@example.org', 'Student Two', 'student', 'b2', null);
select tests.ok((select count(*) from public.people_list() where email = 'student.b2@example.org') = 1, 'adding the same person twice keeps one invite');
select tests.expect_error($$select public.add_person('not-an-email', '', 'student', 'b2', null)$$, 'valid email', 'a wrong email is refused');
select tests.expect_error($$select public.add_person('a@example.org', '', 'student', 'b9', null)$$, 'choose the batch', 'an unknown batch is refused');
select tests.expect_error($$select public.add_person('a@example.org', '', 'ta', null, 'nope')$$, 'Choose the course', 'an unknown course is refused');
select tests.expect_error($$select public.remove_admin('office@example.org')$$, 'remove yourself', 'an Admin cannot remove themselves');
reset role;

-- They sign in for the first time (Supabase makes the account then).
insert into auth.users (email) values ('ta@example.org'), ('faculty@example.org'), ('auditor@example.org'), ('student.b2@example.org'), ('other.b2@example.org'), ('student.b1@example.org');
insert into tests.ids select split_part(email, '@', 1), id::text from auth.users on conflict do nothing;

-- ---------------- first sign-in claims the invite ----------------
select tests.login('ta'); set role authenticated;
select tests.ok(public.claim_invites() = 1, 'the TA''s first sign-in claims one invite');
select tests.ok((public.my_access()->'teaches'->0->>'course_id') = 'course-1' and (public.my_access()->'teaches'->0->>'role') = 'ta', 'my_access: TA of course-1');
select tests.ok((select full_name from public.profiles where id = auth.uid()) = 'Sample TA', 'the name typed by the office fills the profile');
reset role;
select tests.login('faculty'); set role authenticated; select public.claim_invites(); reset role;
select tests.login('student.b2'); set role authenticated;
select tests.ok(public.claim_invites() = 1, 'a student''s first sign-in claims the batch invite');
select tests.ok(public.my_access()->'batches' = '["b2"]'::jsonb and not (public.my_access()->>'admin')::boolean, 'my_access: Batch 2 student, not an Admin');
reset role;
select tests.login('other.b2'); set role authenticated; select public.claim_invites(); reset role;
select tests.login('auditor'); set role authenticated;
select tests.ok(public.claim_invites() = 1, 'the audit student''s first sign-in claims the invite');
select tests.ok(public.my_access()->'audits' = '["course-1"]'::jsonb and public.my_access()->'batches' = '[]'::jsonb,
  'it gives them that one course, and no batch');
reset role;
select tests.login('student.b1'); set role authenticated; select public.claim_invites(); reset role;
select tests.login('unconfirmed'); set role authenticated;
select tests.ok(public.claim_invites() = 0, 'an unconfirmed email claims nothing');
reset role;
select tests.ok((select count(*) from public.invites) = 1, 'only the unconfirmed invite is still waiting');

-- ---------------- class list ----------------
select tests.login('ta'); set role authenticated;
select tests.ok((select string_agg(coalesce(full_name, '') || ':' || waiting || ':' || auditing, ',') from public.course_roster('course-1'))
  = 'Other Two:false:false,Student Two:false:false,:true:false,Observer:false:true',
  'the TA sees Batch 2''s class list (one student still waiting) and the audit student, marked as auditing');
select tests.expect_error($$select * from public.course_roster('b1-course-3')$$, 'Only the teaching team', 'but not the class list of a course they don''t teach');
select tests.ok((select count(*) from public.profiles) = 4, 'the TA can read their own profile, their two students'' and the auditor''s');
reset role;
select tests.login('student.b2'); set role authenticated;
select tests.ok((select count(*) from public.profiles) = 1, 'a student sees only their own profile');
select tests.expect_error($$select * from public.course_roster('course-1')$$, 'Only the teaching team', 'a student cannot see the class list');
reset role;

-- ---------------- the teaching team's edits ----------------
select tests.login('ta'); set role authenticated;
insert into public.course_edits (course_id, edits, updated_by) values ('course-1', '{"note":"Welcome"}', auth.uid());
select tests.ok((select edits->>'note' from public.course_edits where course_id = 'course-1') = 'Welcome', 'the TA saves edits for their course');
select tests.expect_error($$insert into public.course_edits (course_id, edits, updated_by) values ('b1-course-3', '{}', auth.uid())$$, 'row-level security', 'but not for another course');
reset role;
select tests.login('student.b2'); set role authenticated;
select tests.ok((select edits->>'note' from public.course_edits where course_id = 'course-1') = 'Welcome', 'a Batch 2 student reads the edits');
select tests.expect_error($$update public.course_edits set edits = '{}' where course_id = 'course-1'$$, '0 rows', 'but cannot change them');
reset role;
select tests.login('student.b1'); set role authenticated;
select tests.ok((select count(*) from public.course_edits where course_id = 'course-1') = 0, 'a Batch 1 student does not see Batch 2''s course');
reset role;
select tests.login('stranger'); set role authenticated;
select tests.ok((select count(*) from public.course_edits) = 0, 'someone with no role sees no edits');
reset role;

select tests.login('auditor'); set role authenticated;
select tests.ok((select edits->>'note' from public.course_edits where course_id = 'course-1') = 'Welcome', 'an audit student reads the course content');
select tests.ok((select count(*) from public.course_edits where course_id <> 'course-1') = 0, 'but only of the course they audit');
select tests.expect_error($$insert into public.handins (course_id, assignment_id, student_id, file_path, file_name, size)
  values ('course-1', 'context-map', auth.uid(), 'course-1/context-map/' || auth.uid() || '/a.pdf', 'a.pdf', 10)$$, 'row-level security', 'an audit student cannot hand in');
select tests.expect_error($$update public.course_edits set edits = '{}' where course_id = 'course-1'$$, '0 rows', 'and cannot edit anything');
select tests.expect_error($$select * from public.course_roster('course-1')$$, 'Only the teaching team', 'and cannot see the class list');
reset role;
select tests.login('ta'); set role authenticated;
select tests.expect_error($$insert into public.grades (course_id, assignment_id, student_id, score, graded_by) values ('course-1', 'context-map', tests.id('auditor'), 70, auth.uid())$$,
  'row-level security', 'an audit student cannot be graded');
reset role;

-- ---------------- hand-ins ----------------
select tests.login('student.b2'); set role authenticated;
insert into public.handins (course_id, assignment_id, student_id, file_path, file_name, size)
  values ('course-1', 'context-map', auth.uid(), 'course-1/context-map/' || auth.uid() || '/map.pdf', 'map.pdf', 1000);
select tests.ok((select count(*) from public.handins) = 1, 'a student hands in their own work');
select tests.expect_error($$insert into public.handins (course_id, assignment_id, student_id, file_path, file_name, size)
  values ('course-1', 'context-paper', tests.id('other.b2'), 'course-1/context-paper/' || tests.id('other.b2') || '/x.pdf', 'x.pdf', 10)$$, 'row-level security', 'but not for someone else');
select tests.expect_error($$insert into public.handins (course_id, assignment_id, student_id, file_path, file_name, size)
  values ('course-1', 'context-paper', auth.uid(), 'elsewhere/x.pdf', 'x.pdf', 10)$$, 'row-level security', 'and not into another folder');
select tests.expect_error($$insert into public.handins (course_id, assignment_id, student_id, file_path, file_name, size)
  values ('b1-course-3', 'reflection', auth.uid(), 'b1-course-3/reflection/' || auth.uid() || '/x.pdf', 'x.pdf', 10)$$, 'row-level security', 'and not in another batch''s course');
select tests.expect_error($$insert into public.handins (course_id, assignment_id, student_id, file_path, file_name, size)
  values ('course-1', 'big', auth.uid(), 'course-1/big/' || auth.uid() || '/x.pdf', 'x.pdf', 30000000)$$, 'check constraint', 'files over 20 MB are refused');
update public.handins set file_name = 'map-v2.pdf', file_path = 'course-1/context-map/' || auth.uid() || '/map-v2.pdf' where assignment_id = 'context-map';
select tests.ok((select file_name from public.handins) = 'map-v2.pdf', 'a student can replace the file before it is graded');
reset role;
select tests.login('other.b2'); set role authenticated;
select tests.ok((select count(*) from public.handins) = 0, 'another student cannot see it');
reset role;

-- ---------------- grades ----------------
select tests.login('ta'); set role authenticated;
select tests.ok((select count(*) from public.handins where course_id = 'course-1') = 1, 'the TA sees the hand-in');
insert into public.grades (course_id, assignment_id, student_id, score, feedback, graded_by)
  values ('course-1', 'context-map', tests.id('student.b2'), 84, 'Clear map.', auth.uid());
select tests.expect_error($$insert into public.grades (course_id, assignment_id, student_id, score, graded_by) values ('course-1', 'x', tests.id('student.b1'), 50, auth.uid())$$,
  'row-level security', 'the TA cannot grade a student who is not in the batch');
select tests.expect_error($$insert into public.grades (course_id, assignment_id, student_id, score, graded_by) values ('course-1', 'y', tests.id('other.b2'), 150, auth.uid())$$,
  'check constraint', 'a grade over 100 is refused');
select tests.expect_error($$insert into public.grades (course_id, assignment_id, student_id, graded_by) values ('course-1', 'y', tests.id('other.b2'), auth.uid())$$,
  'check constraint', 'a grade needs a score or Complete');
reset role;
select tests.login('student.b2'); set role authenticated;
select tests.ok((select count(*) from public.grades) = 0, 'a grade stays hidden until the teaching team releases the assignment (0016)');
select tests.expect_error($$insert into public.grade_releases (course_id, assignment_id) values ('course-1', 'context-map')$$, 'row-level security', 'a student cannot release grades');
reset role;
select tests.login('ta'); set role authenticated;
insert into public.grade_releases (course_id, assignment_id) values ('course-1', 'context-map');
select tests.ok(exists (select 1 from public.grade_releases where assignment_id = 'context-map'), 'the TA releases the grades for that assignment');
reset role;
select tests.login('student.b2'); set role authenticated;
select tests.ok((select count(*) from public.grade_releases where course_id = 'course-1') = 1, 'students see which assignments are released');
select tests.ok((select score from public.grades) = 84, 'the student reads their grade');
select tests.expect_error($$update public.grades set score = 100$$, '0 rows', 'but cannot change it');
select tests.expect_error($$delete from public.handins$$, '0 rows', 'and cannot remove a graded hand-in');
reset role;
select tests.login('other.b2'); set role authenticated;
select tests.ok((select count(*) from public.grades) = 0, 'another student cannot see someone else''s grade');
reset role;
select tests.login('faculty'); set role authenticated;
select tests.ok((select count(*) from public.grades) = 0 and (select count(*) from public.handins) = 0, 'faculty of another course see none of it');
reset role;

-- ---------------- messages ----------------
select tests.login('ta'); set role authenticated;
select set_config('tests.m1', public.send_course_message('course-1', 'Welcome', 'Read Session 1.', null, true)::text, false);
select tests.ok((select count(*) from public.message_recipient_list(current_setting('tests.m1')::uuid)) = 3,
  'a whole-class message goes to both students and the audit student');
select set_config('tests.m2', public.send_course_message('course-1', 'Students only', 'Hand-in tips.', null, false)::text, false);
select tests.ok((select count(*) from public.message_recipient_list(current_setting('tests.m2')::uuid)) = 2, 'the TA can leave audit students out');
select set_config('tests.m3', public.send_course_message('course-1', 'Just you', 'See me.', array[tests.id('other.b2')], true)::text, false);
select tests.ok((select string_agg(full_name, ',') from public.message_recipient_list(current_setting('tests.m3')::uuid)) = 'Other Two', 'or write to chosen people');
select tests.expect_error($$select public.send_course_message('course-1', 'x', 'y', array[tests.id('student.b1')], true)$$, 'not in this course', 'but only people in the course');
select tests.expect_error($$select public.send_course_message('b1-course-3', 'x', 'y', null, true)$$, 'Only the Instructor or a TA', 'and only in a course they teach');
select tests.expect_error($$select public.send_course_message('course-1', ' ', 'y', null, true)$$, 'subject', 'a message needs a subject');
select tests.ok((select count(*) from public.course_messages) = 3, 'the TA sees every message sent in their course');
reset role;
select tests.login('student.b2'); set role authenticated;
select tests.ok((select string_agg(subject, ',' order by subject) from public.course_messages) = 'Students only,Welcome', 'a student sees only the messages sent to them');
select tests.expect_error($$select public.send_course_message('course-1', 'x', 'y', null, true)$$, 'Only the Instructor or a TA', 'a student cannot send to the class');
select public.mark_message_read(current_setting('tests.m1')::uuid);
select tests.ok((select read_at is not null from public.message_recipients where message_id = current_setting('tests.m1')::uuid and user_id = auth.uid()), 'and can mark one read');
reset role;
select tests.login('auditor'); set role authenticated;
select tests.ok((select string_agg(subject, ',') from public.course_messages) = 'Welcome', 'the audit student got the whole-class message only');
reset role;

-- ---------------- course pictures and teaching-team profiles (0005) ----------------
select tests.login('office'); set role authenticated;
select tests.ok(public.add_person('stranger@example.org', 'Second TA', 'ta', null, 'course-1') = 'added', 'a second TA joins course-1');
reset role;
select tests.login('stranger'); set role authenticated;
select public.save_profile(tests.id('ta'), null, 'Teaches in Gangtok. Loves maps.', 'person/' || tests.id('ta')::text || '/a.jpg');
select tests.ok((select bio from public.course_team('course-1') where user_id = tests.id('ta')) = 'Teaches in Gangtok. Loves maps.', 'a co-teacher can set a TA''s bio and photo');
select tests.ok(public.can_edit_profile(tests.id('ta')::text) and public.can_edit_profile(auth.uid()::text), 'and may upload their photo (and their own)');
select tests.expect_error($$select public.save_profile(tests.id('ta'), null, 'x', 'person/someone-else/a.jpg')$$, 'does not belong', 'a photo must be in that person''s folder');
select tests.expect_error($$select public.save_profile(tests.id('ta'), null, repeat('a', 701), null)$$, 'about 5 lines', 'a bio is at most 700 characters');
select tests.expect_error($$select public.save_profile(tests.id('faculty'), null, 'x', null)$$, 'Only this person', 'but not of someone who teaches a different course');
reset role;
select tests.login('ta'); set role authenticated;
select public.save_profile(auth.uid(), 'Sample TA', 'Teaches in Gangtok. Loves maps and tea.', null);
select tests.ok((select bio from public.profiles where id = auth.uid()) = 'Teaches in Gangtok. Loves maps and tea.', 'a TA edits their own bio');
select tests.ok((select count(*) from public.course_team('course-1')) = 2 and (select email from public.course_team('course-1') limit 1) <> '', 'staff see the team with emails');
reset role;
select tests.login('student.b2'); set role authenticated;
select tests.ok((select count(*) from public.course_team('course-1')) = 2, 'a student sees who teaches their course');
select tests.ok((select bool_and(email = '' and not can_edit) from public.course_team('course-1')), 'without emails, and cannot edit them');
select tests.expect_error($$select public.save_profile(tests.id('ta'), null, 'hacked', null)$$, 'Only this person', 'a student cannot change a TA''s profile');
select public.save_profile(auth.uid(), null, 'Student bio', null);
select tests.ok((select bio from public.profiles where id = auth.uid()) = 'Student bio', 'anyone may write their own bio');
reset role;
select tests.login('student.b1'); set role authenticated;
select tests.ok((select count(*) from public.course_team('course-1')) = 0, 'a student of another batch sees no team for a course they are not in');
reset role;
select tests.login('auditor'); set role authenticated;
select tests.ok((select count(*) from public.course_team('course-1')) = 2, 'an audit student sees the team of the course they audit');
reset role;
select tests.login('office'); set role authenticated;
select public.save_profile(tests.id('faculty'), 'Sample Instructor', 'Thirty years in classrooms.', null);
select tests.ok((select bio from public.profiles where id = tests.id('faculty')) = 'Thirty years in classrooms.', 'the Admin can edit anyone''s profile');
select public.remove_person('stranger@example.org', 'ta', null, 'course-1');
reset role;

-- ---------------- hand-in time and hidden course materials (0006) ----------------
select tests.login('other.b2'); set role authenticated;
insert into public.handins (course_id, assignment_id, student_id, file_path, file_name, size, handed_in_at)
  values ('course-1', 'context-paper', auth.uid(), 'course-1/context-paper/' || auth.uid() || '/paper.pdf', 'paper.pdf', 10, '2020-01-01');
select tests.ok((select handed_in_at from public.handins where assignment_id = 'context-paper' and student_id = auth.uid()) > now() - interval '1 minute',
  'the hand-in time is the database''s clock, not the time the device sends');
update public.handins set handed_in_at = '2020-01-01' where assignment_id = 'context-paper' and student_id = auth.uid();
select tests.ok((select handed_in_at from public.handins where assignment_id = 'context-paper' and student_id = auth.uid()) > now() - interval '1 minute',
  'and it cannot be changed to an earlier time');
delete from public.handins where assignment_id = 'context-paper' and student_id = auth.uid();
reset role;

select tests.login('ta'); set role authenticated;
insert into public.course_materials (course_id, title, link) values ('course-1', 'Hidden answers', 'https://example.org/a');
insert into public.course_materials (course_id, title, link, shown) values ('course-1', 'Week 1 slides', 'https://example.org/s', true);
insert into public.course_materials (course_id, title, link, show_from) values ('course-1', 'Later handout', 'https://example.org/l', now() + interval '2 days');
insert into public.course_materials (course_id, title, file_path, file_name, show_from) values ('course-1', 'Opened handout', 'course-1/materials/h.pdf', 'h.pdf', now() - interval '1 hour');
select tests.ok((select count(*) from public.course_materials) = 4, 'the teaching team sees all their materials, hidden ones too');
select tests.expect_error($$insert into public.course_materials (course_id, title, link) values ('course-1', 'Bad', 'javascript:alert(1)')$$, 'check', 'only web links are allowed');
select tests.expect_error($$insert into public.course_materials (course_id, title) values ('course-1', 'Empty')$$, 'check', 'a material needs a file or a link');
select tests.expect_error($$insert into public.course_materials (course_id, title, link) values ('course-3', 'Not mine', 'https://example.org')$$, 'row-level security', 'a TA cannot add materials to a course they do not teach');
reset role;
select tests.login('student.b2'); set role authenticated;
select tests.ok((select string_agg(title, ', ' order by title) from public.course_materials) = 'Opened handout, Week 1 slides',
  'a student sees only shown materials, and scheduled ones once their time has come');
select tests.expect_error($$update public.course_materials set shown = true where title = 'Week 1 slides'$$, '0 rows', 'a student cannot change a material');
select tests.expect_error($$insert into public.course_materials (course_id, title, link) values ('course-1', 'Mine', 'https://example.org')$$, 'row-level security', 'or add one');
reset role;
select tests.login('student.b1'); set role authenticated;
select tests.ok((select count(*) from public.course_materials) = 0, 'a student of another batch sees none');
reset role;
select tests.login('auditor'); set role authenticated;
select tests.ok((select count(*) from public.course_materials) = 2, 'an audit student sees the shown ones');
reset role;
select tests.login('ta'); set role authenticated;
update public.course_materials set shown = true where title = 'Hidden answers';
reset role;
select tests.login('student.b2'); set role authenticated;
select tests.ok((select count(*) from public.course_materials) = 3, 'when the TA shows a hidden material, students see it at once');
reset role;
select tests.login('ta'); set role authenticated;
delete from public.course_materials;
reset role;

-- ---------------- dashboard course order (0007) ----------------
select tests.login('student.b2'); set role authenticated;
update public.profiles set course_order = array['course-3', 'course-1'] where id = auth.uid();
select tests.ok((select course_order from public.profiles where id = auth.uid()) = array['course-3', 'course-1'], 'a student saves their own course order');
select tests.expect_error($$update public.profiles set course_order = array['x'] where id = tests.id('other.b2')$$, '0 rows', 'but cannot change someone else''s');
select tests.expect_error($$update public.profiles set course_order = array_fill('course-1'::text, array[300]) where id = auth.uid()$$, 'check', 'and the list has a sensible size');
reset role;

-- ---------------- opt-in deadline reminders (0008) ----------------
select tests.login('student.b2'); set role authenticated;
select tests.ok((select reminder_courses from public.profiles where id = auth.uid()) = '{}', 'reminders are off until a student turns them on');
update public.profiles set reminder_courses = array['course-1'] where id = auth.uid();
select tests.ok((select reminder_courses from public.profiles where id = auth.uid()) = array['course-1'], 'a student turns on reminders for a course');
select tests.expect_error($$update public.profiles set reminder_courses = array['course-1'] where id = tests.id('other.b2')$$, '0 rows', 'but not for someone else');
reset role;

-- ---------------- reminders by email and phone (0009) ----------------
select tests.login('student.b2'); set role authenticated;
select tests.ok((select reminder_email from public.profiles where id = auth.uid()), 'email reminders are on by default (for the courses turned on)');
insert into public.push_subscriptions (endpoint, p256dh, auth) values ('https://push.example.org/device-1', repeat('k', 40), repeat('a', 16));
select tests.ok((select count(*) from public.push_subscriptions) = 1, 'a student adds their phone for notifications');
select tests.expect_error($$insert into public.push_subscriptions (endpoint, user_id, p256dh, auth) values ('https://push.example.org/x', tests.id('other.b2'), repeat('k', 40), repeat('a', 16))$$,
  'row-level security', 'but not someone else''s');
select tests.expect_error($$select * from public.deadline_reminder_targets('[]')$$, 'permission denied', 'students cannot ask who to remind');
reset role;
select tests.login('other.b2'); set role authenticated;
select tests.ok((select count(*) from public.push_subscriptions) = 0, 'and nobody else sees their devices');
reset role;
set role service_role;
create temp table r1 as select * from public.deadline_reminder_targets(
  '[{"course":"course-1","assignment":"context-map","due":"2026-12-07T23:59:00+05:30"},
    {"course":"course-1","assignment":"context-paper","due":"2026-12-07T23:59:00+05:30"}]');
select tests.ok((select count(*) from r1) = 1 and (select user_id from r1) = tests.id('student.b2') and (select assignment_id from r1) = 'context-paper',
  'reminders go only to students who turned the course on and have not handed in');
select tests.ok((select email from r1) = 'student.b2@example.org' and jsonb_array_length((select devices from r1)) = 1, 'with their email and their phone');
select tests.ok((select count(*) from public.deadline_reminder_targets('[{"course":"course-1","assignment":"context-paper","due":"2026-12-07T23:59:00+05:30"}]')) = 0,
  'each deadline is reminded once');
reset role;
select tests.login('student.b2'); set role authenticated;
update public.profiles set reminder_email = false where id = auth.uid();
reset role;
set role service_role;
create temp table r2 as select * from public.deadline_reminder_targets('[{"course":"course-1","assignment":"context-paper","due":"2026-12-08T23:59:00+05:30"}]');
select tests.ok((select count(*) from r2) = 1 and (select email from r2) is null, 'a moved deadline is reminded again; no email when the student turned email off');
select tests.ok((select count(*) from public.deadline_reminder_targets('[{"course":"b1-course-3","assignment":"reflection","due":"2026-12-08T23:59:00+05:30"}]')) = 0,
  'nobody is reminded for a course they did not turn on');
select public.forget_push_device('https://push.example.org/device-1');
reset role;
select tests.ok((select count(*) from public.push_subscriptions) = 0, 'a phone that is gone is forgotten');

-- ---------------- the tour, once per account (0010) ----------------
select tests.login('student.b2'); set role authenticated;
select tests.ok((select tours_seen from public.profiles where id = auth.uid()) = '{}', 'nobody has seen the tour at first');
select public.mark_tour_seen('student'); select public.mark_tour_seen('student');
select tests.ok((select tours_seen from public.profiles where id = auth.uid()) = array['student'], 'seeing the tour is remembered once, with the account');
select tests.expect_error($$select public.mark_tour_seen('Not a tour!')$$, 'Unknown tour', 'odd names are refused');
reset role;
select tests.login('other.b2'); set role authenticated;
select tests.ok((select tours_seen from public.profiles where id = auth.uid()) = '{}', 'another student still sees it');
reset role;
select tests.login(''); set role anon;
select tests.expect_error($$select public.mark_tour_seen('student')$$, 'permission denied', 'visitors cannot mark it');
reset role;

-- ---------------- profiles for everyone (0011) ----------------
select tests.login('student.b2'); set role authenticated;
insert into public.profile_details (role_title, workplace, phone, visibility)
  values ('Teacher, Grade 6', 'Sample School', '98000 00000', '{"phone": "teachers", "workplace": "me"}');
update public.profiles set bio = 'I teach Grade 6.' where id = auth.uid();
select tests.ok((public.person_card(auth.uid()))->>'workplace' = 'Sample School' and (public.person_card(auth.uid())) ? 'visibility',
  'a student sees all of their own profile, with who sees what');
select tests.expect_error($$insert into public.profile_details (user_id) values (tests.id('other.b2'))$$, 'row-level security', 'but cannot write someone else''s');
select tests.expect_error($$update public.profile_details set visibility = '{"phone": "the world"}'$$, 'check constraint', 'only the three choices are allowed');
select tests.expect_error($$update public.profile_details set link = 'not a link'$$, 'check constraint', 'a link must be a web address');
reset role;
select tests.login('other.b2'); set role authenticated;
select tests.ok((public.person_card(tests.id('student.b2')))->>'role_title' = 'Teacher, Grade 6'
  and (public.person_card(tests.id('student.b2')))->>'bio' = 'I teach Grade 6.', 'a classmate sees what is shown to people in their courses');
select tests.ok(not (public.person_card(tests.id('student.b2'))) ? 'phone' and not (public.person_card(tests.id('student.b2'))) ? 'workplace'
  and not (public.person_card(tests.id('student.b2'))) ? 'email' and not (public.person_card(tests.id('student.b2'))) ? 'visibility',
  'but not what is for teachers or only for them, nor their email (hidden unless they choose)');
select tests.ok((select count(*) from public.profile_details) = 0, 'and cannot read the profile table directly');
select tests.ok(exists (select 1 from public.course_people('course-1') where user_id = tests.id('student.b2') and role = 'Student')
  and exists (select 1 from public.course_people('course-1') where role = 'Teaching Assistant'), 'the course''s People page lists classmates and the teaching team');
reset role;
select tests.login('ta'); set role authenticated;
select tests.ok((public.person_card(tests.id('student.b2')))->>'phone' = '98000 00000' and not (public.person_card(tests.id('student.b2'))) ? 'workplace',
  'the teaching team sees what is shown to teachers, not what is only for the student');
select tests.ok((public.person_card(tests.id('student.b2')))->'roles' ? 'Batch 2 student', 'with their batch');
reset role;
select tests.login('student.b1'); set role authenticated;
select tests.ok(public.person_card(tests.id('student.b2')) is null, 'someone who shares no course sees nothing');
select tests.ok((select count(*) from public.course_people('course-1')) = 0, 'nor another batch''s class list');
reset role;
select tests.login(''); set role anon;
select tests.expect_error($$select public.person_card(gen_random_uuid())$$, 'permission denied', 'visitors see no profiles');
reset role;

-- ---------------- "I'm interested" in more learning (0012) ----------------
select tests.login('student.b2'); set role authenticated;
insert into public.learning_interests (offering_id) values ('ws-reflective-writing');
select tests.ok((select count(*) from public.learning_interests) = 1, 'a student marks a workshop they are interested in');
select tests.expect_error($$insert into public.learning_interests (user_id, offering_id) values (tests.id('student.b1'), 'x')$$,
  'row-level security', 'but not for someone else');
select tests.expect_error($$select * from public.learning_interest_list()$$, 'programme office', 'and cannot see who else is interested');
reset role;
select tests.login('student.b1'); set role authenticated;
select tests.ok((select count(*) from public.learning_interests) = 0, 'others do not see their mark');
reset role;
select tests.login('office'); set role authenticated;
select tests.ok((select count(*) from public.learning_interest_list() where offering_id = 'ws-reflective-writing' and user_id = tests.id('student.b2')) = 1,
  'the programme office sees who is interested');
reset role;

-- ---------------- the programme office keeps the More learning list (0013) ----------------
select tests.login('office'); set role authenticated;
select tests.ok((select count(*) from public.learning_offerings) = 8, 'the list starts with the 8 sample offerings');
insert into public.learning_offerings (id, kind, title, starts, status) values ('ws-draft-test', 'workshop', 'A draft workshop', '2027-03-01', 'draft');
insert into public.learning_offerings (id, kind, title, starts, status) values ('ws-closed-test', 'workshop', 'A full workshop', '2027-03-01', 'closed');
select tests.ok((select count(*) from public.learning_offerings) = 10, 'the office adds new ones');
select tests.expect_error($$insert into public.learning_offerings (id, kind, title, starts, link) values ('ws-bad', 'workshop', 'Bad link', '2027-03-01', 'not a link')$$,
  'check constraint', 'a sign-up link must start with https://');
reset role;
select tests.login('student.b1'); set role authenticated;
select tests.ok((select count(*) from public.learning_offerings) = 9 and not exists (select 1 from public.learning_offerings where id = 'ws-draft-test'),
  'students see open and closed offerings, not drafts');
select tests.expect_error($$insert into public.learning_offerings (id, kind, title, starts) values ('ws-mine', 'workshop', 'My own workshop', '2027-03-01')$$,
  'row-level security', 'and cannot add any');
update public.learning_offerings set title = 'Changed' where id = 'ws-ai-classroom';
select tests.ok((select title from public.learning_offerings where id = 'ws-ai-classroom') <> 'Changed', 'or change any');
select tests.expect_error($$insert into public.learning_interests (offering_id) values ('ws-closed-test')$$, 'row-level security', 'interest only in open offerings');
select tests.ok((select only_batch from public.learning_offerings where id = 'il-leadership-lab') = 'b1', 'the Leadership Project Lab is for Batch 1 only (0015)');
insert into public.learning_interests (offering_id) values ('il-leadership-lab');
select tests.ok(exists (select 1 from public.learning_interests where offering_id = 'il-leadership-lab'), 'a Batch 1 student can say they''re interested in it');
reset role;
select tests.login('student.b2'); set role authenticated;
select tests.expect_error($$insert into public.learning_interests (offering_id) values ('il-leadership-lab')$$, 'row-level security', 'a Batch 2 student cannot');
insert into public.learning_interests (offering_id) values ('ws-ai-classroom');
select tests.ok(exists (select 1 from public.learning_interests where offering_id = 'ws-ai-classroom'), 'but can for offerings open to everyone');
reset role;
select tests.login('student.b1'); set role authenticated;
insert into public.learning_interests (offering_id) values ('pd-plc');
reset role;
select tests.login('office'); set role authenticated;
delete from public.learning_offerings where id in ('pd-plc', 'ws-draft-test', 'ws-closed-test');
reset role;
select tests.ok(not exists (select 1 from public.learning_interests where offering_id = 'pd-plc'), 'deleting an offering removes its interest marks');

-- ---------------- the Feedback button (0014) ----------------
select tests.login('stranger'); set role authenticated;
insert into public.feedback (kind, message, page, device) values ('problem', 'The hand-in button does nothing', '/courses/course-1', 'iPhone · Safari');
select tests.ok((select count(*) from public.feedback) = 1, 'anyone signed in sends feedback and sees their own');
select tests.expect_error($$insert into public.feedback (kind, message) values ('complaint', 'x')$$, 'check constraint', 'only Problem, Idea or Question');
select tests.expect_error($$insert into public.feedback (kind, message) values ('idea', '   ')$$, 'check constraint', 'an empty message is refused');
select tests.expect_error($$insert into public.feedback (kind, message, status) values ('idea', 'Mark my own as done', 'done')$$, 'row-level security', 'a sender cannot mark their own as done');
select tests.expect_error($$insert into public.feedback (user_id, kind, message) values ((select v::uuid from tests.ids where k = 'office'), 'idea', 'Pretend to be someone else')$$,
  'row-level security', 'or send in someone else''s name');
select tests.expect_error($$insert into public.feedback (kind, message, screenshot_path) values ('idea', 'x', 'someone-else/shot.png')$$, 'check constraint', 'a screenshot must be in the sender''s own folder');
update public.feedback set status = 'done';
select tests.ok((select status from public.feedback limit 1) = 'new', 'and cannot change the status afterwards');
select tests.expect_error($$select * from public.feedback_list()$$, 'Only the programme office', 'only the office reads everyone''s feedback');
reset role;
select tests.login('office'); set role authenticated;
insert into public.feedback (kind, message) values ('idea', 'A dark mode, please');
select tests.ok((select count(*) from public.feedback_list()) = 2, 'the office reads all feedback');
select tests.ok((select email from public.feedback_list() where kind = 'problem') = 'stranger@example.org', 'with the sender''s email');
update public.feedback set status = 'seen' where kind = 'problem';
select tests.ok((select status from public.feedback where kind = 'problem') = 'seen', 'and marks it Seen or Done');
select tests.expect_error($$update public.feedback set message = 'changed'$$, 'permission denied', 'but cannot change what was written');
reset role;
select tests.login('stranger'); set role authenticated;
select tests.ok((select count(*) from public.feedback) = 1, 'a sender still sees only their own');
reset role;

-- ---------------- each student's own checklist (0017) ----------------
select tests.login('student.b2'); set role authenticated;
insert into public.task_ticks (student_id, task_id) values (auth.uid(), 't3');
select tests.ok((select count(*) from public.task_ticks) = 1, 'a student ticks a task of their own');
select tests.expect_error($$insert into public.task_ticks (student_id, task_id, office) values (auth.uid(), 't1', true)$$, 'row-level security', 'but cannot give an office tick');
select tests.expect_error($$insert into public.task_ticks (student_id, task_id) values (tests.id('other.b2'), 't3')$$, 'row-level security', 'and cannot tick for someone else');
select tests.expect_error($$select * from public.office_checklist('b2')$$, 'Only the Admin', 'and cannot see everyone''s checklist');
reset role;
select tests.login('other.b2'); set role authenticated;
select tests.ok((select count(*) from public.task_ticks) = 0, 'another student sees none of it');
delete from public.task_ticks;
reset role;
select tests.ok((select count(*) from public.task_ticks) = 1, 'and cannot remove it');
select tests.login('stranger'); set role authenticated;
select tests.expect_error($$insert into public.task_ticks (student_id, task_id) values (auth.uid(), 't3')$$, 'row-level security', 'someone in no batch has no checklist');
reset role;
select tests.login('office'); set role authenticated;
insert into public.task_ticks (student_id, task_id, office) values (tests.id('student.b2'), 't1', true);
select tests.ok((select mine = '{t3}' and office = '{t1}' from public.office_checklist('b2') where user_id = tests.id('student.b2')), 'the office ticks its task and sees both kinds of tick');
select tests.expect_error($$insert into public.task_ticks (student_id, task_id) values (tests.id('student.b2'), 't6')$$, 'row-level security', 'the office cannot tick a student''s own task');
reset role;
select tests.login('student.b2'); set role authenticated;
delete from public.task_ticks;
select tests.ok((select array_agg(task_id) from public.task_ticks) = '{t1}', 'a student unticks their own task, never the office''s');
reset role;
select tests.login('office'); set role authenticated;
delete from public.task_ticks where student_id = tests.id('student.b2') and task_id = 't1' and office;
select tests.ok((select count(*) from public.task_ticks) = 0, 'the office can take its tick back');
reset role;
select tests.login(''); set role anon;
select tests.expect_error($$select * from public.task_ticks$$, 'permission denied', 'visitors read nothing');
reset role;

-- ---------------- the office sees and removes ----------------
select tests.login('office'); set role authenticated;
select tests.ok((select count(*) from public.grades) = 1 and public.is_course_staff('b1-course-3'), 'an Admin sees every course');
select tests.ok(public.add_person('stranger@example.org', 'Guest Reader', 'ta', null, 'b1-course-3') = 'added', 'someone who has signed in is added at once');
select tests.ok(public.add_person('stranger@example.org', 'Guest Reader', 'ta', null, 'course-3') = 'added', 'a TA can be assigned to more than one course');
select tests.ok((select count(*) from public.people_list() where email = 'stranger@example.org') = 2, 'and is listed once per course');
select public.remove_person('stranger@example.org', 'ta', null, 'course-3');
select public.remove_person('stranger@example.org', 'ta', null, 'b1-course-3');
select public.remove_person('ta@example.org', 'ta', null, 'course-1');
reset role;
select tests.login('ta'); set role authenticated;
select tests.ok(not public.is_course_staff('course-1') and (select count(*) from public.course_edits) = 0, 'a removed TA loses the course');
reset role;
select tests.login(''); set role anon;
select tests.expect_error($$select public.my_access()$$, 'permission denied', 'visitors who are not signed in can call nothing');
select tests.expect_error($$select * from public.courses$$, 'permission denied', 'and read nothing');
reset role;
\echo
