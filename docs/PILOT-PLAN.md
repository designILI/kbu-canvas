---
title: "KBU Canvas — Where It Stands and the Pilot Plan"
subtitle: "The MEL learning platform: everything built so far, and what it takes to pilot it with 10–12 students and 5–8 faculty"
date: "v1 · 7 December 2026 · Working draft"
---

# In one page

**KBU Canvas** is the online learning platform for the MEL (Master of Arts in Educational Leadership) programme at
Khangchendzonga Buddhist University. It works like the course sites at Harvard and similar universities: students see
their courses, sessions, readings and deadlines, hand in work and get grades and feedback. Faculty and TAs set up
and run their courses. The programme office adds people.

It is **live** at **https://kbu-canvas.vercel.app**. Everyone signs in, and work is saved in KBU Canvas's own
database. It runs at no cost on free plans.

**Before a pilot, five things matter most:**

1. **Email sender (most urgent).** Sign-in links, reminder emails and copies of class messages all need KBU's own
   email sender. Supabase's built-in one sends only a few emails an hour, which is not enough for 20 people signing in.
2. **Pick the pilot course and dates.** We recommend J Term (4–31 January 2027) with Batch 1, before Batch 2 arrives.
3. **Two fixes and one addition.** Fix the onboarding checklist, which still shows sample ticks to real students. Add a
   **Feedback** button so problems and ideas are collected in one place. Move To Do up on phones.
4. **Real content.** Load the pilot course's real sessions, readings, assignments and due times, and settle the
   "to confirm" items that the pilot course shows.
5. **People and kick-off.** Add the students and faculty, do a short dry run with two people, then hold a 30-minute
   kick-off for students and a 45-minute one for faculty.

# What KBU Canvas does today

## For students

- **Dashboard:** a short welcome with the next key date and their courses ("Open now", "Coming next", "Finished"),
  which they can **arrange in their own order**. To Do shows the next three tasks, Coming Up the next three events,
  and recent feedback and grades once there are grades.
- **Course pages:** Home (announcements, video, course information), Sessions, Readings (with links and
  videos that play on the page), Assignments, Materials, Grades and Teaching Team (photos and short bios).
- **Hand-in:** upload a file before the deadline. The **database records the exact time**, so a wrong phone clock
  cannot change it. Late work is marked, and on the live site uploads close at the deadline.
- **Deadline reminders, which students turn on per course:**
  - a red bar on the site 30 minutes before the deadline;
  - an alarm in their own calendar;
  - a **phone notification even when KBU Canvas is closed** (tested on an iPhone);
  - **email**, once the email sender is set up.
- **Calendar:** month view on computers and a list on phones, filter by course, **Add to my calendar** (Google,
  Outlook or Apple).
- **Inbox:** messages from the teaching team.
- **Onboarding (Batch 2):** a checklist, an onboarding toolkit and **Get to Know KBU**.
- **First-time tour,** shown once per account, and a **Help** page.
- **Phone-friendly** throughout, and can be added to the home screen like an app.

## For faculty and TAs (the Teaching view)

- **Their courses:** running now, coming next and finished, with the next session, hand-ins to grade and their own
  changes.
- **Per course:**
  - a note to students for this run;
  - sessions and readings: dates, times, places, questions, links or files, in-class plan;
  - assignments: due date **and time**, weight, % or Complete, criteria;
  - **materials** (hidden, shown now, or shown from a date and time);
  - announcements;
  - **email the class** (copies by email once the sender is set up);
  - **pictures and team** (course picture and banner with a **crop tool**, team photos and bios);
  - **grading**: class list, hand-ins with their recorded times, LATE shown, grade and feedback.
- **Preview as a student,** and undo all changes.

## For the programme office (Admin)

- **People:** add students to a batch, an audit student to one course, and instructors and TAs to a course, all by
  email. People who haven't signed in yet wait and join automatically at their first sign-in.
- **Any view:** Teaching, or any batch as a preview.
- **To confirm:** a list of the 31 placeholders still waiting for KBU's real information.

## Rules the database enforces (not just the screens)

- Students see only their own work and grades. Audit students read, but don't hand in and aren't graded.
- Faculty and TAs see and change only their own courses.
- Files are private. Hand-ins open only for the student and their course's teaching team, through short-lived links.
- Hidden materials can't be opened, even with the file's address.
- 125 automatic checks test these rules after every database change.

# How it is set up, and where everything is stored

| What | Where | Notes |
|---|---|---|
| Live site | https://kbu-canvas.vercel.app | Vercel (free plan). Updates by itself after every change. |
| Code and all documents | GitHub: **designILI/kbu-canvas** | Private. Full history of every change. |
| Database and files | Supabase project **kbu-canvas** (Mumbai) | Free plan: 500 MB data, 1 GB files. |
| Reminder timer | Supabase (pg_cron) | Runs every 5 minutes. |
| Keys | Vercel → Settings → Environment Variables | Never in GitHub. |
| This document | Drive: "KBU Canvas — Learning Platform" | Word file and Google Doc. |
| The build history | `docs/STEPS.md` in GitHub | Steps 1–20, what and why. |
| Decisions | `docs/DECISIONS.md` | |
| Placeholders to confirm | `docs/TO-CONFIRM.md`, and `/to-confirm` in the app | 31 items. |
| Setup guide | `docs/SETUP.md` | Parts 1–7, click by click. |
| Notes for Claude | `CLAUDE.md` | A new chat reads this first. |
| Pilot feedback | `docs/feedback/` | See "Collecting feedback". |

KBU Canvas is **completely separate** from the Khelum Go tournament app: its own code, website, database and keys.

# The pilot

## What we want to learn

1. Can students sign in, find what they need, and hand in work on time without help?
2. Can faculty and TAs set up and run a course themselves: sessions, readings, assignments, materials and grading?
3. Do reminders, the calendar and phone notifications actually help?
4. What is confusing, missing or not needed?

## Who and when (to decide)

| | Option A (recommended) | Option B |
|---|---|---|
| Course | J Term: Reading, Reflection and Portfolio | Batch 2 onboarding + MEL 701 (Term 1) |
| Dates | 4–31 January 2027 | 27 January – early March 2027 |
| Students | 10–12 Batch 1 volunteers | 10–12 Batch 2 students |
| Faculty | 5–8: J Term team, plus Term 1 instructors and TAs setting up their own courses | MEL 701 team plus onboarding staff |
| Why | Low stakes and optional. Faculty practise on their real Term 1 courses, and there's time to fix things before Term 1 (8 Feb). | Real first-year use, but problems would land on new students in their first weeks. |

## Before the pilot

### A. Decisions (programme office)

1. Option A or B, the exact dates and the course or courses.
2. The 10–12 students and 5–8 faculty or TAs: names, emails, and who is Instructor or TA on which course.
3. **How people sign in:** ~~an email link or~~ **Google sign-in** (decided 7 Dec 2026).
4. **Feedback:** **a Feedback button in KBU Canvas** (decided 7 Dec 2026).
5. Is email reminders **on by default** for the courses a student turns on all right?
6. Who answers questions during the pilot (a WhatsApp group?), and who decides what gets fixed.

### B. To build or fix (Claude, about 1–2 working sessions)

1. **Onboarding checklist and To Do saved per person.** Real students still see the sample ticks ("2 of 12 done",
   "overdue"). The fix: save each student's ticks with their account, and let the office mark office tasks. For
   Option A this can be hidden instead.
2. **Feedback button:** Problem, Idea or Question, a short message and an optional screenshot. The page and device are
   added automatically. The office reads everything on one page and marks it Seen or Done.
3. **To Do higher on phones,** right under the welcome card.
4. **The pilot course in place:** if the pilot course has no outline in KBU Canvas yet (J Term has a placeholder),
   add it so the teaching team can fill it in from the Teaching view.
5. A last check of every page as a student, an audit student, a TA and the Admin, on a phone and a computer.

### C. Set up (programme office, with Claude's click-by-click steps)

1. **Email sender** (`docs/SETUP.md` Part 6):
   - create a free Resend account;
   - verify KBU's email domain: whoever manages KBU's domain adds a few records;
   - add the keys in Vercel;
   - connect the same sender to Supabase sign-in emails (Authentication → Emails → SMTP).
2. **Or Google sign-in,** if chosen (needs a Google Cloud setup).
3. **Add everyone:** Admin → People. Students go to their batch; faculty and TAs are added per course.
4. **Clean up the test data:**
   - remove the test account (claudetest) from Batch 2;
   - change the test passwords;
   - delete the test message (one line of SQL, which Claude will provide).

### D. Content (faculty and the programme office)

1. The pilot course's **real** sessions (dates, times, Zoom links or rooms), readings with links, assignments with due
   date and time and weights, materials, a welcome video (YouTube, Unlisted) and a course picture.
2. Teaching team photos and short bios (Teaching view → Pictures and team).
3. The **"to confirm" items** the pilot students will see. Most urgent:
   - course codes and dates;
   - assignments and grading;
   - teaching team names and office hours;
   - course policies;
   - how to hand in;
   - the email sender and sign-in emails.

   All 31 are listed in `docs/TO-CONFIRM.md`.

### E. Dry run (two days before kick-off)

One student and one TA do the full loop on their own phones:
1. sign in;
2. add KBU Canvas to the home screen;
3. turn on reminders;
4. the student hands in;
5. the TA grades;
6. the student sees the grade.

Fix anything that stops them.

## Running the pilot

| When | What |
|---|---|
| Day 1 | **Kick-off.** Students, 30 min: sign in, add to home screen, the tour, turn on reminders, find the course, hand in a practice file. Faculty, 45 min: the Teaching view, edit a session, add an assignment with due time, add a hidden material, grade a practice hand-in, email the class. |
| Each week | A 15-minute check-in with the office. Feedback is read and sorted twice a week (fix now, later, or not needed). Urgent problems are fixed straight away. |
| Mid-point | A 5-question pulse survey (2 minutes). |
| Last week | A final survey (students 10 questions, faculty 10 questions) and two short group conversations. |
| After | A review meeting: what to keep, change, drop and add before Term 1. |

**If something breaks during the pilot:** students email their file to the TA, and the TA uploads it or grades it
by hand. Nobody loses marks because of the platform.

## Collecting feedback

- Every point goes into `docs/feedback/BACKLOG.md`, one line each, marked Done, Partly, To do, Decide or Parked. Each
  test or meeting gets one note in `docs/feedback/sessions/`.
- **Rule:** collect first and fix later, apart from anything that stops someone working. After the pilot, the office
  picks what to build.

## What to measure

| Measure | Good sign |
|---|---|
| People who signed in within the first week | All 17–20 |
| Hand-ins made through KBU Canvas, not by email | 90% or more |
| Hand-ins on time | Better than before the pilot |
| Students who turned on reminders for at least one course | More than half |
| Faculty who set up a session or assignment themselves | All |
| Grades and feedback returned through KBU Canvas | All |
| Problems that stopped someone working | Fewer than 3, each fixed within a day |
| "I'd like to keep using it" (final survey) | 8 of 10 or more |

## Risks and what we do

| Risk | What we do |
|---|---|
| Sign-in emails don't arrive, or land in spam | Set up KBU's own email sender first. Tell people to check spam. Keep a password-login fallback for the office. |
| iPhone notifications don't appear | They only work after **Add to Home Screen**. Cover it in the kick-off, and the app explains it on the page. |
| The free database pauses after a week with no use | Pilot use keeps it awake. Over long breaks the office opens the site once a week. |
| A bug blocks hand-in near a deadline | The email fallback above. Claude fixes it the same day. |
| Placeholders confuse people | Settle the "to confirm" items the pilot shows. The rest stay marked **To confirm**. |
| Privacy of students' work | Work and grades are private by design, and the database holds them in Mumbai. Tell students what is stored and why at kick-off. |
| Free-plan limits | 1 GB of files is about 50 hand-ins of 20 MB each. Typical files are much smaller, so this is enough for the pilot. Upgrade before full use if needed. |

# After the pilot

1. Sort every piece of feedback in `docs/feedback/BACKLOG.md`.
2. The review meeting picks what to fix before Term 1 (8 February 2027) and what waits.
3. Before all students join, decide:
   - Google sign-in;
   - paid plans if the limits are close (Supabase Pro about US$25 a month, Vercel Pro about US$20 a month);
   - backups;
   - who looks after KBU Canvas day to day.
4. Ideas already on the list:
   - office tools: mark office tasks done, export grades;
   - a reminder for sessions as well as deadlines;
   - bringing next year's courses in from the syllabi.

# Open questions

1. Pilot: Option A or B, the dates, and the people.
2. Who manages KBU's email domain (for the email sender)?
3. ~~Sign-in by email link or by Google?~~ Decided: Google (7 Dec).
4. ~~Feedback button or Google Form?~~ Decided: Feedback button in KBU Canvas (7 Dec).
5. Email reminders on by default?
6. To Do higher on phones?
7. The 31 "to confirm" items, starting with those the pilot course shows.

*Working draft prepared with Claude from the KBU Canvas project records (GitHub: designILI/kbu-canvas, docs/STEPS.md).
Free-plan limits and prices are as published by Supabase, Vercel and Resend in December 2026 and may change.*
