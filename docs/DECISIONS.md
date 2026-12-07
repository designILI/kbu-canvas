# Decisions

## 7 Dec 2026 (after Step 1)
- **University:** Khangchendzonga Buddhist University (KBU). Logo: `public/brand/kbu-logo.png`.
- **First programme:** MEL, Master of Arts (M.A.) in Educational Leadership (see `docs/KBU-CONTEXT.md`).
- **Built for any programme:** the programme name, terms, grading and words are settings, not code.
  Adding a new KBU programme later should not need a rebuild.
- **Devices:** laptop first; tablet and phone must also work (responsive). Phone polish later.
- **Teaching assistants:** called **Teaching Assistant (TA)** (changed 7 Dec 2026 from Teaching Fellow).
- **Look:** KBU's own brand (colours below), with Harvard-style clarity. Reference site to come from the owner.

## Brand colours (sampled from the logo)
| Name | Hex | Use |
|---|---|---|
| Aubergine | `#1C032B` | Headers, side bar, main text on light |
| Heather | `#6E5B7B` | Wordmark colour, secondary buttons, links |
| Rose | `#C48397` | Highlights, active tab, progress |
| Cream | `#F3EBD4` | Page tint, cards on dark |

Typeface: as on kbu.edu.in, **Josefin Sans** for headings and **Nunito Sans** for text.
Page background warm white `#FFFDF5`; soft peach `#FEDAC2` as an extra tint.

## 7 Dec 2026 (after reading kbu.edu.in)
- **Indian context, not American:** no pronoun fields anywhere. Harvard is a reference for structure only.
- Indian formats: dates like 7 Dec 2026, India time, rupees, +91 mobile numbers.
- Calendar built on **6-week terms**, six a year, plus an optional January Term.

## 7 Dec 2026 (Step 3)
- Students only for now; first screens: Dashboard and Onboarding Home, then Your Checklist.
- Keep the sample onboarding tasks for now.
- Some tasks are ticked only by the **KBU office** (after checking); students tick the rest.
- Terms are called **Term 1–6** (can be renamed later; the word lives in the programme settings).
- A live link on Vercel is wanted.

## 7 Dec 2026 (KBU calendar and orientation plan received)
- Use KBU's real term structure: optional J Term (Jan), Terms 1–6 (Feb–Nov), optional End Term (Dec).
- Cohorts are called **Batches** (Batch 1 = 2026 pilot, Batch 2 = 2027 intake).
- No people's names in the app until confirmed.

## 7 Dec 2026 (Step 4)
- **TA = Teaching Assistant** on every screen (replaces Teaching Fellow; KBU's calendar also says TA).
- **Two sample students** in the prototype, switched from the bar at the top:
  Batch 2 (joining 2027, onboarding now) and Batch 1 (2026 intake, in End Term, five courses finished).
  Finished courses stay readable but cannot be changed.
- **Missing KBU information:** use a placeholder, mark it **TO CONFIRM** on screen, and list it in one place
  (`lib/toConfirm.ts` → page `/to-confirm` and `docs/TO-CONFIRM.md`, rebuilt with `npm run to-confirm`).
  Each item says what is assumed and who at KBU can confirm it. Replace and remove the flag once confirmed.

## 7 Dec 2026 (Step 5)
- Next screen: the course page. **Placeholder teaching-team names** (roles only) until the owner confirms real names.

## 7 Dec 2026 (Step 6)
- **Handing in:** students upload a file in Canvas (not a Drive link). Prototype keeps only the file name on the device.
- **Grading:** KBU's system isn't decided; percentages for now (flagged). Optional terms are marked Complete / Not yet.
- **Same course, different runs:** a course has a standard outline (the faculty's), and each batch's run is a copy the
  teaching team can change (sessions, readings, assignments, weights, dates). Students see "Changed for Batch N"
  where their run differs. Batch 2's Course 1 shows this.
- **Same format for every course:** all courses use the same pages and layout (Home, Sessions, Syllabus, Readings,
  Assignments, Grades, Teaching Team); only the content differs.
- **Teaching-team editing (to build):** the TA (and faculty) of a course must be able to add and edit its content from
  their own side of Canvas: sessions, readings and files, assignments, dates, announcements, and grades + feedback.
  This needs logins and a database (the next big step).
- The owner has a real syllabus to try in this format.

## 7 Dec 2026 (Step 7)
- Owner shared KBU's 2027 course plan for both batches, the MEL 703 "How Children Learn" syllabus and a draft
  case-method leadership syllabus. Course codes MEL 701 and MEL 703 are real. Instructor names in these documents
  are **not** shown until the owner confirms.
- **TA view first as a prototype** (saved on the device), before real logins and a database.

## 7 Dec 2026 (Step 8)
- **Real logins and a database** next (owner's choice over more screens): Supabase (Postgres, Auth, private
  Storage, Mumbai region), a project of its own. Sign-in by email link and Google, like the tournament app.
- **Show instructor names** as KBU's documents give them (Course Faculty only; TA names not given yet).
- The case-method syllabus is School Leadership 1 for **both batches**. When it runs (Term 2 or the syllabus's own
  dates) is still open. Batch 2's Terms 5 and 6: **not decided yet**.
- What goes in the database first: people, batches, who teaches what, the teaching team's edits per run,
  hand-ins (files in private storage) and grades. Course outlines, onboarding tasks and the calendar stay in the
  code for now. The student's own ticks stay on their device.
- Roles: **Admin** (programme office: every course, adds people), **Course Faculty** and **Teaching Assistant**
  (per course: edit the run, see the class list and hand-ins, grade), **Student** (per batch: own hand-ins and grades).
- Until the two Vercel variables are set, the live site stays the prototype (`isLive` in `lib/supabase/config.ts`).

## 7 Dec 2026 (roles, final)
- **Admin**: one person manages the whole digital space and sees everything (a second Admin only as a backup).
- **Instructor** (was "Course Faculty") and **Teaching Assistant**: only the courses they are assigned to; a TA can be
  on more than one course. Both upload content, edit the timeline, post announcements, grade. Still to build:
  emailing students, uploading videos.
- **Student**: their batch's courses; reads and engages, hands in work, is graded; cannot edit anything.
- **Audit student**: enrolled in individual courses; sees the content, cannot hand in, is not graded (an observer).
- Everyone signs in with their own **KBU email** (e.g. name@mel.kbu.edu). Domain and email system to confirm (`kbu-email`).

## 7 Dec 2026 (messages, videos)
- Students join a whole batch **for now**; enrolling course by course may come later (the database keeps students per
  batch in `batch_students`, so adding per-course enrolment later is a new table, not a rebuild).
- KBU email domain: owner to confirm.
- **Email students**: Instructor/TA writes to the whole class or chosen people. Whole class includes audit students by
  default, with a tick-box to leave them out. Students read messages in their Inbox; email copies once a sender is set up.
- **Videos**: uploaded to a cloud video service and linked; links from Panopto (Harvard's choice), YouTube, Vimeo and
  Google Drive play inside the page. Which service KBU uses is to confirm (`video-platform`).

## 7 Dec 2026 (videos, calendar, Get to Know KBU)
- **Videos: start with YouTube, uploaded as Unlisted** (only people with the link can watch). Panopto can come later
  if KBU takes a licence; those links already play.
- Build the Calendar and the Get to Know KBU page next; then set up Supabase (owner's steps in `docs/SETUP.md`).

## 7 Dec 2026: sign-in, feedback, the Courses page
- **Sign-in with Google** for the pilot (owner's choice). Needs a Google Cloud sign-in set-up and Supabase's Google
  provider; to build next.
- **Feedback button inside KBU Canvas** (owner's choice), not a Google Form. To build next.
- **Courses page** lists all of a person's courses and **More learning at KBU**: workshops, professional development,
  integrated learning and independent courses people can join for credit. "I'm interested" goes to the programme
  office (0012). The list is in code for now (`lib/learning.ts`, placeholders flagged "To confirm").
- **The programme office keeps the More learning list itself** on a screen (owner, 7 Dec), not by asking for code
  changes: Draft / Open / Closed, and it disappears after its last day.
- **Profiles (owner, 7 Dec):** students see each other's profiles in every course they share (kept as built), and the
  dashboard prompts people to add a photo (to build next time).
