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
