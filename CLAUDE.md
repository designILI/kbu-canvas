# CLAUDE.md — KBU Canvas

Read this first, then `docs/STEPS.md` (every step so far) and `docs/DECISIONS.md` before changing anything.

## What this is
**KBU Canvas**: the online learning platform for the MEL (Master of Arts in Educational Leadership) graduate students
at Khangchendzonga Buddhist University, Sikkim, in the spirit of Harvard's Canvas. Live at https://kbu-canvas.vercel.app
(Vercel, deploys on every push to `main`). Database: its own Supabase project **kbu-canvas**
(`xcpvyfpcnjrpfunnnmpa.supabase.co`, Mumbai).

## A separate project: never touch the tournament app
KBU Canvas has nothing to do with the Khelum Go tournament app (`designILI/sikkimgrassrootstournament`). Work here must
never change that project, its Supabase or its Vercel. If that repository is also in the session, don't edit it and
check after each commit that it has no changes. Never give the owner a bare file name like `docs/SETUP.md` or
`supabase/setup.sql`: both projects have files with those names. Give the full GitHub link
(`https://github.com/designILI/kbu-canvas/blob/main/...`) or attach the file. See `docs/PROJECTS.md`.

## Working with the owner
- Not a developer: plain language, no jargon without a one-line explanation, click-by-click steps.
- **Go step by step.** After each step: summarise, ask specific questions, wait for the answer.
- Database changes: the owner runs the code in Supabase. Give the GitHub link to `supabase/setup.sql`
  (https://github.com/designILI/kbu-canvas/blob/main/supabase/setup.sql) → **Copy raw file** → Supabase (check it says
  **kbu-canvas** at the top) → SQL Editor → + → paste → Run → "Success. No rows returned". `setup.sql` is safe to run
  again and refuses to run in the tournament database.
- Never commit passwords or keys. Secrets (Vercel keys, the timer's secret) go to the owner privately, never into GitHub.
- Commit and push straight to `main` (that's how this project works); the site redeploys by itself.

## Code
- Next.js 15 (App Router), React 19, TypeScript, Tailwind v4, lucide-react, Supabase (`@supabase/ssr`).
- **Prototype vs live:** `isLive` (`lib/supabase/config.ts`) is true when the Supabase URL + publishable key are set.
  Prototype: stores keep data in localStorage; the bar at the top switches view (cookie `kbu_view`: b2, b1, audit, ta).
  Live: the same stores read/write the database; they're started in `components/Session.tsx` (`startLive*`).
- Course outlines, sessions, assignments and dates are in code (`lib/mock/`); the teaching team's changes are in the
  `course_edits` table and applied with `applyEdits()`. Times are India time (`lib/format.ts`). "Today" is always `appToday()` (real date live, 7 Dec 2026 in the
  prototype), never `SAMPLE_TODAY` directly; course status follows the term dates (`statusOn()`).
- Database: numbered files in `supabase/migrations/` (0001–0017 so far). After adding one: `node scripts/setup-sql.mjs`
  rebuilds `supabase/setup.sql`; add checks to `tests/tests.sql`; `PGHOST=/tmp PGUSER=postgres npm run test:db`
  (172 PASS now; needs a local Postgres, see README). New functions: revoke from public/anon, grant explicitly.
- Before committing: `npx tsc --noEmit && npx eslint . && npm run build && npm run test:video && npm run test:dates`; trust the build's exit
  code. Try changes in the prototype with Playwright (`next start` without the Supabase variables) on phone and computer
  sizes. Never pass a component (e.g. a lucide icon) from a server page to a `"use client"` component.
- Colours and look: `app/globals.css` (aub = deep purple, rose, heather, cream, due = red). Calm, lots of white space,
  information split into pages, the same look everywhere.

## Where things stand (7 Dec 2026)
All of this is live and the database is up to date (owner ran setup.sql up to 0016, 10 Dec):
- Canvas-like course pages, first-time **tour** (once per account, `components/Tour.tsx`), Help page.
- Picture **cropping** for course pictures and photos (`components/ImageCropper.tsx`, shapes in `lib/pictureShapes.ts`).
- **Hand-in time** stamped by the database; late shown; uploads close at the deadline.
- **Course materials** the teaching team can hide, show, or show from a date and time.
- Students **arrange their courses** on the dashboard (saved with the account).
- **Deadline reminders, opt-in per course**: red bar on the site, calendar alarms, **phone notifications** (working:
  tested on an iPhone) and **email** (built, waits for Resend: `docs/SETUP.md` Part 6). Sent by
  `app/api/cron/reminders`, called every 5 minutes by pg_cron in Supabase. Set-up: `docs/SETUP.md` Part 7 (done).
- **Calmer dashboard**: light welcome card, To Do shows 3 with "Show all".
- **Profiles** (Step 21): Account → My profile with photo and "Who sees this" per detail; course **People** page;
  `/people/<id>`. Needs setup.sql with 0011.
- **Courses page** (Step 22): My courses + More learning (workshops, PD, integrated learning, independent courses,
  "I'm interested" (0012). The programme office keeps the list on `/courses/manage` (0013, Step 23).
- **Decided 7 Dec:** sign-in with Google; Feedback button inside KBU Canvas. Both still to build.

## Where we left off (7 Dec 2026, evening)
Owner paused for the day to gather feedback from people trying the site. Everything up to Step 25 is live, database
up to 0013. When coming back: ask what feedback came in (add it to `docs/feedback/` first), then:
- **Next to build (owner's order):** Google sign-in (decided; first ask which Google account should own the sign-in
  set-up, ideally a KBU one, then click-by-click Google Cloud steps), then the Feedback button inside KBU Canvas.
- **Waiting on the owner:** the real 2027 list for More learning (title, dates, place, length, credits, who, how to
  join; the office can now enter it on `/courses/manage`); whether those credits count towards the MEL's 72 or only
  the ABC; profiles: are the optional details right?
- **Decided 7 Dec (profiles):** students see each other's profiles in all shared courses (as built: keep).  The
  dashboard prompts people to add a photo (Step 25, done).

## Next: the pilot
The plan is `docs/PILOT-PLAN.md` (also in Drive, folder "KBU Canvas — Learning Platform", as Word + Google Doc).
Pilot feedback goes into `docs/feedback/BACKLOG.md` (one line per point) and `docs/feedback/sessions/` (one note per
test). Owner's rule: collect first, fix later, except anything that stops someone working. When coming back after the
pilot: read the backlog, ask which points to build, start with the "B. To build or fix" list in the plan if not done.

## On hold until the pilot launch (owner, 9 Dec 2026)
- Supabase email templates (Magic link + Confirm signup) with the 6-digit code `{{ .Token }}`: steps in
  `docs/STEPS.md` Step 32. Until then the email has only the link, and the site says "sign-in link" (the code box
  appears once Vercel has `NEXT_PUBLIC_SIGNIN_CODE` = `on`; set it after changing the templates).
- Resend (custom email sending, `docs/SETUP.md` Part 6): removes Supabase's few-emails-per-hour limit before a pilot
  room signs in together.

- **0017 (each student's own checklist): run `supabase/setup.sql` once more.** Until then the checklist works as before.
- **Batch 3** (owner, 10 Dec): add later, when its course plan is ready (plans live in `lib/mock/`).

## Open questions for the owner
1. Email reminders: who manages KBU's email domain (DNS records for Resend)? Is email **on by default** for the courses
   a student turns on all right?
2. On phones, To Do and Coming Up are below all the courses: move To Do up under the welcome card?
3. Earlier, still open: email sender address; change the test passwords; delete the test message with
   SQL; remove the test account (claudetest) from Batch 2 after testing. 32 placeholders "to confirm" (`docs/TO-CONFIRM.md`).
