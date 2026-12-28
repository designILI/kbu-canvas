# Step log

## Step 1: Discovery, programme shape and architecture blueprint (done)
- Decisions recorded in `docs/DECISIONS.md` (KBU, MEL first, any programme, laptop first, TF (now TA), brand colours).
- HGSE Canvas walkthrough studied (6 recordings): `docs/REFERENCE-HGSE.md`.
- KBU website read: `docs/KBU-CONTEXT.md` (MEL = M.A. in Educational Leadership, 6-week terms, WIL, strands). No pronouns.
- Started fresh in its own private repository, separate from any other project.
- Blueprint written: `docs/BLUEPRINT.md`.
- Waiting on answers before Step 2 (see "Open questions" in the blueprint).

## Step 2: Page frame, Dashboard, MEL Onboarding Home (done, students only)
- Next.js + TypeScript + Tailwind, KBU colours and fonts (Josefin Sans, Nunito Sans) in `app/globals.css`.
- Page frame: dark left rail (`components/GlobalRail.tsx`; a top bar on phones), prototype notice,
  course menu + breadcrumb (`components/CourseShell.tsx`, menus in `lib/courseMenu.ts`).
- **Dashboard** (`app/dashboard`): welcome with days until Term 1, onboarding progress,
  course cards (Open now / Starting 4 Jan 2027) with a mountain band from the logo
  (`components/MountainBand.tsx`), To Do, Coming Up, Recent Feedback, View grades.
- **MEL Onboarding Home** (`components/OnboardingHome.tsx`): banner, Your Checklist + upcoming deadlines,
  welcome, Find your way (Onboarding / Get to Know KBU / Support & Contacts), welcome video
  placeholder, important messages; side column with progress ring, next to do, coming up.
- Everything else opens a "comes in a later step" page. All content is SAMPLE (`lib/mock/data.ts`),
  with "today" fixed at 7 Dec 2026 so screens stay the same.

## Step 3: Your Checklist (done)
- `/courses/mel-onboarding/checklist` (`components/Checklist.tsx`): one list, three views as tabs
  (By time · Deadlines · Task details), reachable by link (`#by-time`, `#deadlines`, `#task-<id>`).
- **By time**: Overdue, This week, Later in December, January 2027…, and a folded Done group.
- **Deadlines**: a table of date, task, who ticks it, status.
- **Task details**: numbered steps for each task, Mark as done, Back to By time / Deadlines.
- **Who ticks:** each task says `by: "student"` or `"office"`. Students tick their own; office tasks
  (offer, documents, ABC ID, scholarship agreement, fees) show "KBU office ticks this" and have no checkbox.
- Prototype only: a student's ticks are kept on their own device (`lib/ticks.ts`, localStorage).
  Dashboard, Onboarding Home and the Checklist all count the same 10 sample tasks and update together.

## Step 3b: Real calendar and orientation (done)
- From KBU's MEL calendar and the 2026 orientation plan (`docs/KBU-CONTEXT.md`):
  2027 term dates (J Term, Terms 1–6, End Term), the sample student is **Batch 2 (2027 intake)**,
  courses are the real Batch 2 sequence (Course 1 Context of Education, Course 2 School Leadership,
  Course 3 Progressive Pedagogies) plus the **Reflection Journal & Portfolio** for the whole programme.
- Dashboard counts down to **Orientation** (27 Jan 2027, sample day) and shows Term 1 (8 Feb 2027).
- Coming Up lists the six orientation days (online evenings / in-person mornings, sample 2027 days).
- Onboarding tasks follow the plan: KBU Google account, online-class readiness (Zoom, backup data),
  KBU Drive folder for the journal, telling family your class times. 12 tasks in all.

## Live link (7 Dec 2026)
- Owner deployed the repository on Vercel: **https://kbu-canvas.vercel.app**. No settings or keys needed.
  Every push to `main` updates it. Checked: every page loads on laptop and phone sizes, no browser errors,
  ticking a task updates the Checklist, Onboarding Home and Dashboard.

## Step 4: Onboarding toolkit, Batch 1 student, placeholders to confirm (done)
- **Onboarding** page (`/courses/mel-onboarding/onboarding`, `components/OnboardingToolkit.tsx`): eight topics as tabs
  (Orientation · Online classes · Journal & portfolio · KBU Google account · Documents & ABC ID · Fees & scholarships ·
  Your KBU year · Getting to KBU), each with its checklist tasks and Previous/Next. Fees and address are from kbu.edu.in.
- **Two sample students** (bar at the top, kept in a cookie): Batch 2 (onboarding now) and Batch 1 (in End Term,
  5 courses finished and read-only, J Term and Courses 6–7 coming next, onboarding complete with the real 2026 orientation days).
  A course that isn't the student's own gives "not found".
- **TA** (Teaching Assistant) replaces Teaching Fellow everywhere.
- **TO CONFIRM flags:** every placeholder for missing KBU information carries a flag linking to `/to-confirm`
  (16 items, also in `docs/TO-CONFIRM.md`); the top bar shows how many are left.

## Step 5: Course page (done)
- A regular course now has four working pages (`components/CoursePages.tsx`), in the HGSE order:
  - **Home**: banner with status (Preview / In progress / Finished · read-only), course information
    (programme, term dates, credits, meeting times, teaching team), preview video frame, the course's arc
    (Local → National → Global), syllabus card, teaching team, Need help?, Accessibility; side column with
    the next (or first/last) session, sessions done, and assessed work with weights and due dates.
  - **Sessions**: grouped by week; each session opens to Before class (readings with type and time, tasks),
    In class, and After class (journal prompt). The next session is open; Open all / Close all.
  - **Syllabus**: description, outcomes, schedule table, how you are assessed (weights add up to 100%), policies.
  - **Teaching Team**: Course Faculty, TA and Visiting Resource Person (roles only, "Name to be confirmed"),
    office hours, what each helps with, and a "Who to ask" table.
- One outline per course, shared by every batch that takes it (`lib/mock/courseContent.ts`); dates come
  from the course's `starts`. Only Course 1 (Context of Education) has a sample outline; other courses
  show "not added yet". Batch 2 sees it as a preview (opens 8 Feb 2027); Batch 1 sees it finished (May–Jun 2026).
- 7 new TO CONFIRM items (outline, schedule, Batch 1 2026 dates, assessment, teaching team, policies, video): 23 in all.
- Readings, Assignments and Grades still show "comes in a later step"; Book office hours / Message / PDF are greyed out.

## Step 6: Readings, Assignments, Grades; one course, different runs (done)
- **Readings** (`/readings`): every reading by session, with source, type, time and "read before" date; Open is greyed
  until the TA adds files.
- **Assignments** (`/assignments`, `/assignments/<id>`): list with status (due in n days, handed in, graded, missing,
  opens with the course); each assignment has what to do, what the team looks for, and **Your work**: upload a file
  (PDF, Word, PowerPoint, image, up to 20 MB; drag or choose), replace or remove until the due date, closed after.
  Prototype: only the file name is kept on the device (`lib/submissions.ts`, `components/HandIn.tsx`).
- **Grades** (`/grades`): course grade so far (weighted), graded count, table, and feedback from Faculty / TA.
  Dashboard "Recent Feedback" shows the latest two; "View grades" opens them.
- **Runs:** `lib/mock/courseContent.ts` keeps a standard outline per course and, per batch's run, `changes`
  (note, sessions, assignments) and `results` (hand-ins, grades, feedback). Batch 2's Course 1 has changes
  (marked "Changed for Batch 2"); Batch 1's Course 1 has full grades (83%).
- **Batch 1 End Term** is now a live course in the same format (4 Thursday sessions, two Complete / Not yet hand-ins),
  so uploading can be tried today.
- New TO CONFIRM item: handing in (file types, size, late work). 24 in all.

## Step 7: Real syllabi, 2027 plan, and the Teaching Assistant view (done)
- **2027 plan** (from "Batch 1 year 2 courses and Batch 2 year 1 courses 2027"): both batches' course lists updated;
  MEL 701 = Education in Local, National and Global Perspectives (Batch 2 Term 1; Batch 1 took it in 2026);
  MEL 703 = How Children Learn. Open questions flagged (`year-plan-2027`).
- **How Children Learn (MEL 703)**, Batch 1, 2026 Term 5: from the real syllabus: description, nine themes, weekly
  topics (18 Aug – 24 Sep, Tue/Thu), 33 readings and videos, five assignments with real weights. Class times and due
  dates aren't in the syllabus, so they are flagged (`hcl-details`). Reading links are left for the TA to add.
- **Case-method leadership course** (draft v1.0): shown as School Leadership 1 (Term 2 2027) for both batches:
  Week 0 onboarding, then each week an in-person subgroup session and an online case discussion; key questions as
  given; cases, assessment and AI note "to be decided" (`case-course` asks which course this really is).
- Same format for every course: real syllabi fit the same pages; parts a syllabus doesn't have are simply not shown
  (e.g. no journal prompts, no policies).
- **Teaching Assistant view** (prototype; third switch at the top, `/ta`): the TA's courses (running now / coming next
  / finished) with next session, hand-ins to grade and changes made. Each course has five tabs:
  Overview (note to students about this run, preview as student, undo all), Sessions & readings (edit date, time,
  place, question, readings with link or file, tasks, in-class plan, journal prompt; add, hide, undo),
  Assignments (title, instructions, due date, % or Complete, weight, upload or not, criteria; warns if weights
  don't add to 100%), Announcements (shown on the course Home), Grading (class list, hand-ins, grade + feedback).
- Edits are saved on the device (`lib/edits.ts`) and applied on top of the run's outline (`applyEdits`,
  `applyGrades` in `lib/mock/courseContent.ts`); the student pages became client components to show them.
  Only "Sample Student" is a real prototype student; the class list is numbered placeholders.
- 26 TO CONFIRM items.

## Step 8: Real logins and the database (built; waiting for the Supabase project)
- **Names:** Course Faculty from the 2027 plan and syllabi (`faculty` on each course in `lib/mock/data.ts`,
  `teamFor()`): Diane Anderson (MEL 703), Rohan Raj Pradhan (School Leadership 1), Lisa (MEL 701, Higher Education),
  Lisa and Ms. Thapa (School Leadership 2), Ms. Yolmo, Ms. Thapa and Lisa (Mentoring), Sam (Harvard Leadership for
  Learning), Harvard Data Wise course (Using Data). TA names still "to be confirmed".
- **Database** (`supabase/migrations/0001_canvas.sql`, courses in `0002_courses.sql` made by `npm run courses-sql`,
  joined into `supabase/setup.sql`; safe to run again): batches, courses, profiles, batch_students, course_staff,
  invites, app_admins, course_edits, handins, grades; row-level security; private buckets `handins` and
  `course-files`. Functions: `claim_invites()` (at sign-in), `my_access()`, `course_roster()`, `add_person()`,
  `remove_person()`, `people_list()`, admin list/add/remove. 53 checks in `tests/tests.sql` (`npm run test:db`).
- **App:** sign-in page (email link, Google, password for testers), `middleware.ts` sends anyone not signed in to
  `/login`; `lib/access.ts` + `lib/currentStudent.ts` choose the view from the person's access (student → own batch;
  teacher → Teaching, with previews of their batches; Admin → any view); `/welcome` for someone not added yet;
  `/admin/people` for the programme office. `lib/edits.ts` and `lib/submissions.ts` save to the database when it is
  on (files really uploaded; teachers open them with short-lived links), and to the device when it isn't.
- Setup for the owner: `docs/SETUP.md`.

## Step 9: Final roles (done; database still waiting for the Supabase project)
- `supabase/migrations/0003_roles.sql`: 'faculty' renamed 'instructor'; **audit students** (`course_auditors`,
  invite kind 'audit'): read the course's content only (`can_see_course`), no hand-ins (need `is_course_student`),
  never graded (grades only for batch students); `my_access().audits`; `course_roster()` lists them as auditing.
  65 checks (`npm run test:db`), including a TA on two courses and everything an auditor can't do.
- Screens: "Course Faculty" → "Instructor" everywhere. New view "audit" (also in the prototype switch, sample audit
  student with MEL 701 and MEL 703): dashboard with only the audited courses, no To Do / grades; assignments say
  "Auditing: no hand-in"; hand-in box and Grades page explain auditing. TA grading lists auditors separately, not graded.
  People page: Student (batch), Audit student / Instructor / TA (one course each).

## Step 10: Email students, Inbox, videos (done)
- `supabase/migrations/0004_messages.sql`: `course_messages`, `message_recipients`; `send_course_message()` (staff of
  the course; whole class = batch students + audit students unless left out; or chosen people, who must be in the
  course), `message_recipient_list()`, `mark_message_read()`, `mark_message_emailed()`. 76 checks.
- `lib/messages.ts` (device in the prototype, database when on) and `app/messageActions.ts` (server: saves, then emails
  through Resend when `RESEND_API_KEY` + `EMAIL_FROM` are set). TA tab **Email students**; `/inbox` (rail link) with
  unread marks. The prototype class list now has a Sample Audit Student.
- `lib/video.ts` (`npm run test:video`) turns Panopto / YouTube / Vimeo / Google Drive links into players:
  `components/VideoPlayer.tsx`. Welcome video on the course Home (TA Overview → Welcome video); video links in
  readings get a **Watch** button that plays over the page.

## Step 11: Calendar, Get to Know KBU, YouTube Unlisted (done)
- `/calendar` (`components/Calendar.tsx`, rail link and the dashboard's "View calendar"): month grid on wider screens,
  a day-by-day list on phones, "Coming up", a filter per course, and **Add to my calendar** (a .ics file for Google,
  Outlook or Apple). Sessions and due dates include the TA's edits; the Teaching view shows the courses taught.
- Onboarding → **Get to Know KBU** (`components/GetToKnowKbu.tsx`): the university, its values, MEL in numbers, how you
  learn, the 2027 year, who is who in KBU Canvas, this year's instructors, how KBU is run, the campus with directions.
  Photos and the names of university leaders and offices are to confirm (`get-to-know`).
- Videos: YouTube, uploaded as Unlisted, is the default (the Welcome video hint says so). Other links still play.
- Get to Know KBU now also uses kbu.edu.in's About, Governance, Campus and Contact pages: vision and mission, the
  Chancellor and Vice Chancellor, the founding team, the first Board of Governors, the campus and KBU's contacts.
  Photos are still to come (the site's image server can't be reached from the build sandbox).

## Step 12: Live with logins (7 Dec 2026)
- Supabase project kbu-canvas cleared of the leftover tournament tables and built from `setup.sql`; Vercel has the
  URL and publishable key (type **Config**, not Secret: `NEXT_PUBLIC_` values are public by design). Redeployed.
- Checked live as the Admin: sign-in, every page on computer and phone, course edits saved and undone, a course file
  uploaded, opened by a short-lived link and deleted, a person invited and removed. All test data removed.
- Not yet tested: a student's hand-in and its grade (needs a second login), emails to people outside the Supabase
  team (needs an email sender), Google sign-in (not switched on in Supabase).
- Student test (7 Dec): test login `claudetest@` added on People as a Batch 2 student; signed in to Batch 2's
  dashboard; hand-in stored privately; the Admin opened it, graded 85% with feedback; the student saw grade and
  feedback; a class message reached the student's Inbox. Refused as they should be: a student editing a course,
  grading themselves, or opening the People list. Test grade and hand-in removed; the test message stays (messages
  can't be deleted from the site).
- Found: a real student's onboarding checklist and To Do still show the prototype's sample ticks ("2 of 12 done",
  "overdue"); they need saving per person.

## Step 13: Pictures & team (7 Dec 2026)
- Teaching view → new tab **Pictures & team** (`components/ta/CourseLook.tsx`): the course's **card picture** (dashboards,
  Teaching home) and **landing banner** (course Home; above the title on phones), saved with the course's edits
  (`edits.images`, kept when "Start again" undoes the content); and each teaching-team member's **photo, name and bio**
  (up to 700 characters, about 5 lines). Pictures are shrunk on the device first (`lib/media.ts`; photos cut square).
- `supabase/migrations/0005_course_look.sql`: `profiles.photo_path`, `profiles.bio`; `course_team(course)` (who teaches
  it, for anyone who can see the course; emails only for staff); `save_profile()`; `can_edit_profile()`: the person,
  anyone teaching a course with them, or the Admin. Public bucket `kbu-media` (5 MB, images only):
  `course/<id>/…` by that course's teaching team, `person/<user>/…` by whoever may edit that profile. 91 checks.
- Course Home and Teaching Team pages show the real team (photo, name, role, bio) once people are assigned; until then
  the sample team. Courses without an outline now appear in Teaching ("Outline not added yet") with Pictures & team.
- Live test (7 Dec, after setup.sql was re-run): the Admin and a TA set pictures, photos and bios; a student saw the
  instructor's photo and bio and the course pictures (dashboard card, Home banner, phone) and was refused when trying
  to change the instructor's profile. All test pictures, bios and roles removed afterwards.

## Step 14: Calmer pages and a first-time tour (7 Dec 2026)
- Asked for a clean, Canvas-like look with lots of white space, easy for first-time users. Done in slices.
- **Course Home** (`components/CoursePages.tsx`): plain title, the course picture across the full width (no more
  squeezed picture on the right), **Start here** tiles (Sessions, Readings, Assignments, Teaching Team), the latest
  announcement only (older ones fold away), Course information as a simple table, syllabus link, one help line.
  Week-by-week, syllabus card and team cards now live only on their own pages. "Next session" and "Coming up" sit in the
  right column on a computer and just under Start here on a phone. Dashboard card pictures are taller.
- **First-time tour** (`components/Tour.tsx`): 7 picture screens for students (opens by itself on the Dashboard the
  first time) and 6 for the teaching team (on Teaching). Back / Next / Skip, arrow keys, Esc. Remembered per device.
- **Help** page (`app/help`, the Help button in the dark bar): take the tour again, six quick answers, programme office.
- **Crop when adding a picture** (`components/ImageCropper.tsx`, shapes in `lib/pictureShapes.ts`): after choosing a
  picture, a window shows it in a frame of exactly the shape it will have on the page: card 5:2, banner 3:1, photo
  square (shown round). *Fill the space*: drag to move, slider to zoom. *Show the whole picture*: nothing cut off, the
  sides filled with a soft blurred copy; portrait pictures start this way. Made into a JPEG on the device (card
  1250×500, banner 2100×700, photo 600×600). Every place showing a picture now uses these same shapes.

## Step 15: Deadline reminders, recorded hand-in times, hidden materials (7 Dec 2026)
- **Due time:** the teaching team sets a date *and* a time for each assignment (default 11:59 pm India time,
  `Assignment.dueTime`). Pages show the time with the date.
- **Reminder 30 minutes before a deadline** (`components/DeadlineReminder.tsx`, in the layout): a red bar on every
  page for work not yet handed in, with "Hand it in". Only while KBU Canvas is open. The Calendar download now has an
  alarm 30 minutes before each deadline. Phone notifications when the site is closed: not built yet (needs a decision).
- **Hand-in time captured:** `0006_handin_time_materials.sql` makes the database stamp `handed_in_at` with its own clock
  (a wrong or changed device clock can't make late work look on time). Students see "Handed in 7 Dec 2026, 12:31 pm
  (India time)" and "Handed in 5 min late"; Grading shows the full time and LATE. On the live site the upload closes
  at the exact deadline by the real clock.
- **Course materials** (`lib/materials.ts`, `components/Materials.tsx`): teaching view tab **Materials** (file up to
  50 MB, or a link; note) with **Hidden / Show now / Show from a date and time**; Show now / Hide in one tap. Students:
  course menu **Materials**. Table `course_materials`; students only receive shown ones; files under
  `<course>/materials/` in `course-files` open for students only while shown. 103 database checks.

## Step 16: Students arrange their dashboard (7 Dec 2026)
- Dashboard → **Arrange courses**: arrows under each card (up/down on phones, left/right on computers) or drag a card
  on a computer; cards move within their section (Open now, Coming next, Finished). Saved as they go; **Usual order**
  puts it back; **Done** ends arranging. `components/CourseGrid.tsx`, `lib/courseOrder.ts`.
- Saved with the person's profile (`0007_course_order.sql`: `profiles.course_order`, only their own), so the order is
  the same on every device. Prototype: on this device. 106 database checks.

## Step 17: Deadline reminders are opt-in, per course (7 Dec 2026)
- Reminders are **off** until a student turns them on for a course: a switch on the course Home (Coming up card),
  on the Assignments page, and a **Deadline reminders** card on the Calendar with one switch per course
  (`components/ReminderToggle.tsx`, `lib/reminders.ts`).
- Only turned-on courses get the red "due in 30 minutes" bar and the 30-minute alarm in the Calendar download.
- Saved with the person's profile (`0008_reminder_courses.sql`: `profiles.reminder_courses`, only their own), so the
  choice is the same on every device. Prototype: on this device. 109 database checks.

## Step 18: Deadline reminders by email and phone (7 Dec 2026)
- Students who turned a course on (Step 17) also get an **email** (on by default, switch on the Calendar) and a
  **notification on each phone** they turn on (Calendar → How you're reminded → Notifications on this device), about
  30 minutes before each deadline, even when KBU Canvas is closed. A sample notification shows when they turn it on.
- `0009_reminder_delivery.sql`: `profiles.reminder_email`, `push_subscriptions` (own devices only), `reminder_log`,
  `deadline_reminder_targets()` (server only: batch students who turned the course on and haven't handed in, once per
  deadline; a moved deadline is reminded again) and `forget_push_device()`. 120 database checks.
- Sending: `app/api/cron/reminders` (deadlines from `lib/reminderPlan.ts` with the teaching team's edits; email through
  Resend, phones through `web-push`), called every 5 minutes by pg_cron in Supabase with `CRON_SECRET`.
  `public/sw.js` shows the notification; `app/manifest.ts` + icons let iPhones Add to Home Screen.
  Set-up: `docs/SETUP.md` Part 7. Until then nothing new shows on the live site.
- Tested with a stand-in database and phone: one encrypted notification sent, a gone phone forgotten, wrong secret refused.
- **Live (7 Dec 2026):** setup.sql run (0006–0009), Vercel keys added, pg_cron timer running (answers 200), and a
  sample notification arrived on an iPhone (home-screen app, test student account). Email waits for Part 6 (Resend).

## Step 19: The tour shows once per account (7 Dec 2026)
- The first-time tour opens by itself once per **account**, not per device: seeing it on a laptop means it won't open
  again on the phone. Help → the tour buttons still open it any time. `0010_tours_seen.sql`: `profiles.tours_seen`,
  `mark_tour_seen()` (own account only). Someone who already saw it on a device before this keeps it closed.
  Prototype: once per device. 125 database checks.

## Step 20: A calmer dashboard (7 Dec 2026)
- Welcome is a light card: greeting, name, "MEL · Batch 2 · Year 1", and the one key date in a soft box (no dark
  block or mountains). To Do shows the next 3 with date and course on one line; **Show all N** opens the rest in place.
  Coming Up shows 3. Recent Feedback and View grades appear only once there are grades.

## Step 21: Profiles for everyone (7 Dec 2026)
- **Account → My profile** (`/account`): anyone signed in adds a photo (cropped to a circle), name, pronouns, About me,
  and optional details: role, school or organisation, where, years in education, subjects and interests, languages,
  hopes for MEL, phone/WhatsApp, a link, email. Each optional detail has **Who sees this**: People in my courses /
  Teaching team only / Only me. Contact details start as Only me; the rest as People in my courses. Name, photo and
  About me are always seen by the people in your courses. **As a classmate / As a teacher** previews the card.
- Nobody outside a person's courses sees anything (the site is sign-in only). The programme office (Admin) counts as
  teaching team.
- Each course has a **People** page (course menu): teaching team, students, audit students, each linking to their
  profile (`/people/<id>`).
- `0011_people_profiles.sql`: `profile_details` (own row only), `person_card()` (gives each viewer only what they may
  see), `course_people()`, `shares_course()`, `teaches_person()`. Code: `components/Profile.tsx`, `lib/profile.ts`.
  138 database checks. Prototype: saved on the device; the People page shows only "you".

## Step 22: The Courses page (7 Dec 2026)
- Rail → **Courses** (`/courses`, was "coming later"): **My courses** (Now / Coming up / Finished, with term, teachers
  and when it opens; the Teaching view lists the courses they teach) and **More learning**: workshops, professional
  development, integrated learning and independent courses, each with dates, place, length, credits and who can join.
  Filter chips by kind, plus **My interests**.
- **I'm interested** saves a mark; the programme office (Admin) sees under each one how many and who, with their email.
  `0012_learning_interests.sql`: `learning_interests` (own marks only), `learning_interest_list()` (Admin only).
  143 database checks. Prototype: marks on this device.
- The 8 offerings are placeholders (`lib/learning.ts`, "To confirm": learning-catalogue).
- Decided: sign-in with **Google**, and a **Feedback button** inside KBU Canvas (both to build next).

## Step 23: The programme office keeps the More learning list (7 Dec 2026)
- Courses → More learning → **Manage this list** (`/courses/manage`, Admins only; prototype: anyone, on this device):
  **Add one**, **Edit**, **Delete**. Fields: type, title, what it's about, first and last day, when in words, where,
  how long, credits (0 = certificate), who can join, how to join, sign-up form link, **Who sees it** (Draft = only the
  office · Open = everyone, can say they're interested · Closed = shown, not taking names) and "Details still to
  confirm" (the To confirm flag). Under each one: how many are interested, their names and emails, **Copy all emails**.
- Finished ones (last day passed) are hidden from everyone else and listed under Finished for the office.
- `0013_learning_offerings.sql`: `learning_offerings` (everyone signed in reads open/closed ones; only Admins change),
  created once with the 8 sample offerings (running setup.sql again never brings back deleted ones); deleting one
  removes its interest marks; interest only in open ones. 151 database checks.
- Code: `components/OfferingsManager.tsx`, `lib/learning.ts` (store, checks), `todayFor()` in `lib/format.ts` (real
  date on the live site).

## Step 24: The live site uses the real date (7 Dec 2026)
- Every screen now asks `appToday()` (`lib/mock/data.ts`) for "today": the real date and time in India on the live
  site, the prototype's fixed 7 Dec 2026 otherwise. Before, the live site was stuck on 7 Dec 2026.
- Courses move by themselves: **Coming up** → **Now** on the day they open (or their term starts) → **Finished** after
  their term ends (`statusOn()`). Onboarding and the journal keep their status, except they open on their opening day.
- The welcome card's big number follows the date: days until Orientation (Batch 2), "Now · Orientation" during it,
  "Now · <term>" during a term, otherwise days until the next term.
- `npm run test:dates` (13 checks): the sample day gives exactly the old statuses, and later days move as expected.

## Step 25: Dashboard asks for a profile photo (7 Dec 2026)
- Under the welcome card: "Add a photo so your classmates and teachers know you" with **Add a photo** (→ My profile)
  and **Not now**. It goes once they have a photo; Not now is remembered with the account (`tours_seen` gets
  `photo`, no database change), so it stays away on every device. Not shown when previewing a batch.
  `components/PhotoPrompt.tsx`.
- Owner decided: students see each other's profiles in every course they share (as built).

## Step 26: Calmer, phone-first dashboard (9 Dec 2026)
After a design review of the home page (Impeccable's checklist), four changes, all on `app/dashboard/page.tsx`:
- **Phones:** To Do and Coming Up now come straight after the welcome card, before the courses (they were at the very
  bottom). Computers keep them in the right-hand column (a two-column grid).
- **Welcome card:** one line when something is overdue or due within a week ("1 task overdue · 1 due this week"),
  linking to the most urgent task. Nothing shows when all is calm. `DueNotice` in `components/Progress.tsx`.
- **One box less at the top:** while onboarding is open, the photo reminder is a slim line inside the onboarding box
  (`PhotoPrompt inline`); otherwise it stays as before.
- **Coming next and Finished** are slim lines with small pictures (`CourseRow` in `components/CourseCard.tsx`,
  `CourseGrid compact`). Open now keeps the big cards. Arrange courses still works (up/down arrows).

## Step 27: Course page, phones first (9 Dec 2026)
After an Impeccable review of the course page (23/40; saved in `.impeccable/critique/`), the owner chose phones
first, the top 5 problems and a thinner picture:
- **Course menu on phones** wraps onto a few rows, so every part of the course shows (it used to scroll sideways and
  hide Materials, Assignments, Grades, Teaching Team and People). Bigger to tap. All course pages (`CourseShell.tsx`).
- **Phones:** the session box and Coming up (or the result) come straight under the title, before "Start here".
- **Next / First session box** lists what to do before the session (readings with minutes, tasks) and links to the
  session plan. The progress bar is hidden before the course opens.
- **Coming up:** "Due in 3 days" / "Due tomorrow" for the next week, red within 2 days, "Handed in" once handed in.
- **Finished course:** a "Your result" box with the grade and the number of comments, linking to Grades
  (`courseResult()` in `CourseWork.tsx`, shared with the Grades page).
- **Course picture** is about half as tall (6:1 on phones, 5:1 on computers).
- Not done yet (no place to store it): a **Join on Zoom** button; needs the Zoom link per course or session.

## Step 28: Join on Zoom (9 Dec 2026)
- Teaching team: **Teaching Assistant view → the course → Zoom link** (under Welcome video): paste the course's Zoom
  invite link and, if any, the passcode → **Save Zoom link**. One link for all the online sessions. A bad link gets a
  plain warning; leaving it empty and saving removes it.
- Students: a **Join on Zoom** button (with the passcode) in the course Home's Next / First session box, for online
  sessions with a fixed time. Opens Zoom in a new tab.
- Stored with the other course changes (`course_edits.edits.zoom`, `RunEdits.zoom`): **no database change**. Only
  people who can see the course read it; only its teaching team can change it (existing rules, 0001).

## Step 29: The Feedback button (9 Dec 2026)
- On every page once signed in, bottom right: **Feedback** → Problem, Idea or Question, a short message (up to 2,000
  characters) and an optional screenshot (JPG, PNG or WebP, up to 5 MB). The page and device ("iPhone · Safari ·
  390×844") are added automatically. "Thank you" afterwards. `components/FeedbackButton.tsx`, `lib/feedback.ts`.
- The programme office: **Feedback** in the bar at the top (Admins only) → `/admin/feedback`: every message, newest
  first, with name, email, page, device and screenshot; tabs New / Seen / Done / All; **Mark as seen**, **Mark as
  done**, **Back to new**. `components/FeedbackInbox.tsx`. Prototype: messages sent on this device.
- `0014_feedback.sql`: `feedback` table (people send and read only their own; only Admins read all, through
  `feedback_list()`, and only Admins change the status, nothing else); private storage folder `feedback`
  (`<user id>/<file>`: the sender uploads, only they and the office open). 164 database checks (13 new).
- Needs setup.sql with 0014 on the live database.

## Step 30: Group 1 review: Sessions, Assignments and handing in, Grades (9 Dec 2026)
Impeccable review (Sessions 26/40, Assignments 25/40, Grades 25/40; saved in `.impeccable/critique/`). The owner chose
all 10 main problems, "ask first" before removing, and "How this is worked out". Owner ran setup.sql with 0014 (the
Feedback button works live).
- **Grades** (`GradesTable`, `CourseWork.tsx`): one result box like Home's, with **How this is worked out** (each mark ×
  its weight). Each piece of work is a card with its mark on the right and the teaching team's comment right under it,
  so marks show on phones (the old table hid the grade column). Courses without marks: one calm line ("done or not
  yet", how many done).
- **Handing in** (`HandIn.tsx`): **Remove** and **Replace** ask first; after handing in, "Nothing else to do. Your
  teaching team can see it now. You can replace it until …", and Replace is a quiet button; while uploading, the file
  name, size, a moving bar and the seconds so far ("Keep this page open"; no exact percentage is available); in the
  last hour, a warning to start big uploads now; after the deadline, a link to the TA's contact details; a file error
  says the earlier file is still handed in.
- **Assignment page:** on phones the hand-in (and the grade) come first, before the brief; "Due in 3 days" at the top
  (red within 2 days); "Need more time?" hidden on finished courses.
- **Colours match Home everywhere:** red within 2 days, rose within a week; "Handed in" green with a tick.
  "Complete / Not yet" now reads "No marks: done or not yet".
- **Sessions:** **Join on Zoom** on the next session (same button as Home, `JoinZoom`); each deadline appears in its
  week ("Due: School context map · Due in 3 days", Handed in tag); clearer Next circle and Session labels.
- **Feedback button:** on computers it is now in the left-hand menu (bottom), so nothing floats over the page; on
  phones a small round button.

## Step 31: Group 2 review: Courses page, Calendar, Inbox (9 Dec 2026)
Impeccable review (Courses 25/40, Inbox 20/40, Calendar 19/40; saved in `.impeccable/critique/`). The owner chose
all 12 main problems, a "Contact your TA" link (no replies inside KBU Canvas for now) and all six menu items
fitting on phones.
- **Phone menu** (`GlobalRail.tsx`): Account, Dashboard, Courses, Calendar, Inbox and Help all fit (no sideways
  scrolling); **a number on Inbox** for unread messages, on phones and computers (`useUnreadCount()` in
  `lib/messages.ts`).
- **Inbox:** one-line previews (the old `block` broke line-clamp, so whole messages showed); a "New" tag and tint on
  unread; web links in messages can be tapped; **Go to the course** and **Question? Contact your TA** (Teaching
  Team page) under each opened message; "Lisa (Instructor)"; a failed load says so with **Try again** (it used to
  say "No messages yet"); a clearer empty state.
- **Calendar:** deadlines follow the house rule everywhere (Due in 3 days, red within 2 days, green Handed in, own
  outlined chip in the grid, no course code eating the chip); **Join on Zoom** on the next online session; on phones
  one month list (past items dimmed, a "Today and after" line), Coming up only on computers, "Show courses" and
  "Deadline reminders" fold away, "Add to my calendar" near the top; **Today** on phones goes to today in the list;
  a note when it opens on a later month; **Add to my calendar** has only what's still to come (with the course link
  and Zoom link in each event, no alarm once handed in) and short Android / iPhone steps. Phone page ~1,700 px
  instead of ~6,400.
- **Courses page:** on phones each course row has its small picture and "Opens 8 Feb · in 63 days"; More learning:
  offerings can be **for one batch only** (`only_batch`, set by the office on Manage: Everyone / Only Batch 1 / Only
  Batch 2); others see "Only for Batch 1" instead of the button; "I'm interested" is a quieter button.
- `0015_offering_batch.sql`: `learning_offerings.only_batch` (Leadership Project Lab set to Batch 1 once); the
  interest rule also checks the batch. 168 database checks (4 new). **Needs setup.sql with 0015 on the live
  database** (until then the office can't save changes to the More learning list).

## Step 32: Group 3 review: My profile, People, Help, sign-in (9 Dec 2026)
Impeccable review (People 25/40, Help 24/40, Sign-in 24/40, My profile 21/40; saved in `.impeccable/critique/`). The
owner chose all 11 main problems, a 6-digit sign-in code, and the office number already on Help (+91 74783 19561,
`lib/contact.ts`).
- **Sign-in** (`app/login/`): one main way in: **Email me a sign-in code**. The email carries a link *and* a code; the
  page asks for the code, which works whichever app or browser opened the email (`verifyCode`, `verifyOtp`). **Send
  the email again** and **Use a different email**; buttons say "Sending…" and can't be pressed twice
  (`SubmitButton.tsx`); the typed email is kept after a mistake; errors are short codes with fixed messages (nobody can
  put their own text on the page); "Trouble signing in? Call the programme office" on the page; KBU mark on phones;
  no app menu on the sign-in page. **Continue with Google** only shows once Google is set up (Vercel variable
  `NEXT_PUBLIC_GOOGLE_SIGNIN` = `on`); it then asks which Google account. The tester password box only shows with
  `/login?test=1`.
- **Needs once in Supabase** (owner): Authentication → Emails → **Magic link** template must include `{{ .Token }}`
  (the code). Steps in the chat of 9 Dec; until then the email has only the link and the code box can't be used.
- **Not added yet** (`/welcome`): "The programme office hasn't added … yet", the office's number (tap to call), one
  button "Sign out and use another email".
- **Help** opens without signing in (middleware `OPEN`), grouped: Getting in (no email, link didn't work, not added),
  Your courses, Your profile and privacy, Reminders and your phone; links to the right pages when signed in;
  tap-to-call number; answers for the teaching team in the Teaching view.
- **My profile** (`Profile.tsx`): warns before leaving with changes not saved (closing the tab or tapping a link);
  the Save bar only appears when something changed ("You have changes that aren't saved yet"), with room for the
  phone's Feedback button; a mistake is shown in red under its field and the page goes there; "Saved. Each detail is
  seen only by the people you chose." with "See what a classmate sees"; the photo saves on its own ("Photo saved.",
  "Uploading your photo…"), so a half-typed field elsewhere can't block it (and a failed save no longer leaves a
  broken picture); **Remove photo** asks first; 16px text in fields on phones (no iPhone zoom).
- **People:** if the list doesn't load, "Couldn't load the list of people" with **Try again** (it used to say
  "Opening…" for ever); cards that can't be opened no longer look clickable.

- **Switch for the code (9 Dec, owner: keep the link until the pilot):** the code box, "Email me a sign-in code" and
  the code wording in Help only show with the Vercel variable `NEXT_PUBLIC_SIGNIN_CODE` = `on`
  (`SIGNIN_CODE` in `lib/contact.ts`). Until then the pages say "Email me a sign-in link" and explain the link. At the
  pilot: change the two Supabase email templates (above), then add the variable in Vercel and redeploy.

## Step 33: Group 4 review: Teaching view and office pages (10 Dec 2026)
Impeccable review of the staff side (Teaching home 27/40, a course in the Teaching view 22/40, office pages 20/40).
The owner chose all 12 main problems, a **Release grades** step (database file 0016) and adding many students from a
**CSV file**.
- **Release grades** (`0016_grade_releases.sql`, table `grade_releases`): grades stay hidden from students until the
  teaching team presses **Release grades to students** for that assignment (it asks first: "Release N grades…").
  Students can only read a grade once it is released (database rule, tested). Grades given before 0016 count as
  released. Until the owner runs setup.sql with 0016, the site behaves as before.
- **Grading** (`TaCourse.tsx`): opens on the assignment due most recently; each assignment shows "N to grade";
  "X of Y graded · N to grade"; Everyone / To grade; the assignment's "What you look for" shown above; **Save** and
  **Save and next**; a wrong grade is explained at the field; if saving fails, the grade and feedback stay in the box.
- **Changes not saved** (`lib/unsaved.ts`): every form in the Teaching view warns before leaving a part of the course,
  tapping a link or closing the tab ("Stay and save / Leave without saving").
- **No browser pop-ups**: removing things (announcements, materials, Undo all, course picture, offerings, people,
  admins) asks on the page (`ConfirmButton` in `components/ta/bits.tsx`); a failed reading upload says so under it.
- **Phones**: the course parts are a "Part of the course" menu; buttons are at least 44px; the saved message shows at
  the top; Teaching home no longer squeezes text one word per line, and "Outline not added yet" folds away.
- "Email students" is now **Message students** (it sends a message in KBU Canvas).
- **Office: People** (`/admin/people`, `components/admin/PeopleManager.tsx`): the second menu follows "Add as"
  (batch or course); **Add from a CSV file** (name and email per line, header row allowed, checks each line, shows
  who is ready or already in the batch, up to 300 at a time, then a summary); search; removing a person or admin
  explains what happens and asks first. Creating a new batch (Batch 3) is not built: its course plans live in code.
- Feedback button on phones tucks away while scrolling down.

## Step 34: Each student's own onboarding checklist (28 Dec 2026)
- **Before:** ticks stayed on the student's device, and everyone started from the sample ticks.
- **Now** (`0017_task_ticks.sql`, table `task_ticks`): ticks are saved with the account, on every device. Students tick
  their own tasks; an office task is done only from an office tick (database rule, tested). Dashboard, To Do and the
  toolkit follow the same ticks. A tick that doesn't save is taken back and the page says so.
- **Office: Onboarding** (`/admin/checklist`): every Batch 2 student who has signed in, the office's tasks to tick, and
  how many of their own tasks they have done.
- Batch 1's onboarding stays finished. "Submit your Year 1 portfolio" for Batch 1 still comes from the data.
- **To switch on:** run `supabase/setup.sql` again. Until then the site behaves as before.

## Step 34: Easy sign-in with a password for the pilot (28 Dec 2026)
Owner: "make the login easy" for the pilot. The sign-in page now shows **email + password** first, with "No password?
Get a sign-in email instead" folded underneath (the old `?test=1` box is gone). Passwords are set by the office in
Supabase (never in GitHub): SQL Editor, `update auth.users set encrypted_password = extensions.crypt('<password>',
extensions.gen_salt('bf')) where email = '<email>';`, or Authentication → Users → Add user (Auto Confirm). After the
pilot: change simple passwords, or go back to email-only sign-in.
