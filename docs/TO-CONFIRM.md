# To confirm: placeholder KBU information

Made from `lib/toConfirm.ts` by `npm run to-confirm`; do not edit by hand.
In the app each item is flagged **To confirm** and listed at `/to-confirm`.

32 items.

## Batch 2 orientation dates (`orientation-2027`)
- **Now shows:** Six days, 27 Jan – 5 Feb 2027, following the 2026 pattern (online evenings 6 pm, in-person mornings 10:30 am). 26 Jan skipped (Republic Day).
- **Need from KBU:** The real 2027 orientation days, times and places.
- **Change in:** lib/mock/data.ts (batch2 events, orientation)

## Onboarding tasks and deadlines (`onboarding-tasks`)
- **Now shows:** 12 tasks (offer, KBU Google account, pre-arrival survey, documents, ABC ID, ID photo, online-class readiness, scholarship agreement, handbook, school and role, fees, Drive folder, class times) with made-up deadlines.
- **Need from KBU:** KBU's real pre-joining steps, their deadlines, and which ones the office ticks.
- **Change in:** lib/mock/data.ts (batch2 tasks)

## KBU Google account (`google-workspace`)
- **Now shows:** Each student gets a KBU email and Google Drive (the orientation plan uses Google Docs and a "KBU personal folder").
- **Need from KBU:** Does KBU give students a Google Workspace account? What is the address format and how is it activated?
- **Change in:** lib/mock/data.ts (task t2), components/OnboardingToolkit.tsx (Google tab)

## Documents to upload (`documents`)
- **Now shows:** Bachelor's degree certificate, Class 10 and Class 12 marksheets as PDF, checked against originals at orientation.
- **Need from KBU:** The exact list of documents, the format, and how they are verified.
- **Change in:** lib/mock/data.ts (task t4), components/OnboardingToolkit.tsx (Documents tab)

## ABC ID process (`abc-id`)
- **Now shows:** Students create an ABC ID (Academic Bank of Credits) through DigiLocker and share it; the office links it to KBU.
- **Need from KBU:** Is KBU registered on ABC? Who links the IDs, and by when?
- **Change in:** lib/mock/data.ts (task t5), components/OnboardingToolkit.tsx (Documents tab)

## Fee instalments and deadlines (`fees-schedule`)
- **Now shows:** Fee amounts are from kbu.edu.in; the "first instalment by 31 Dec" and paying through the Accounts office are made up.
- **Need from KBU:** How and when fees are paid (instalments, dates, method, receipts).
- **Change in:** lib/mock/data.ts (task t11), components/OnboardingToolkit.tsx (Fees tab)

## Scholarship agreement (`scholarship-agreement`)
- **Now shows:** Scholarship holders sign an agreement by 22 Dec.
- **Need from KBU:** Is there a scholarship agreement, and what does a scholarship holder need to do?
- **Change in:** lib/mock/data.ts (task t8)

## Student Handbook (`handbook`)
- **Now shows:** A Student Handbook covering academic integrity, attendance, assessment and support.
- **Need from KBU:** Does a handbook exist (or will it)? Its name and link.
- **Change in:** lib/mock/data.ts (task t9)

## Pre-arrival survey (`pre-arrival-survey`)
- **Now shows:** A ten-minute survey about the student's work, goals and schedule.
- **Need from KBU:** Is there one? If so, its link and deadline.
- **Change in:** lib/mock/data.ts (task t3)

## Getting to KBU (`travel`)
- **Now shows:** General travel notes: Pakyong airport or Bagdogra airport, New Jalpaiguri (NJP) railway station, then road to Gangtok and Pangthang.
- **Need from KBU:** KBU's own directions, transport help for in-person days, and where students stay if they travel.
- **Change in:** components/OnboardingToolkit.tsx (Getting to KBU tab)

## Portfolio and journal details (`portfolio`)
- **Now shows:** The journal is a Google Doc in the student's KBU folder; it records Work-Integrated Learning and feeds a portfolio reviewed at year end.
- **Need from KBU:** The portfolio's structure, how it is assessed, and how WIL credit is recorded.
- **Change in:** components/OnboardingToolkit.tsx (Journal tab), lib/mock/data.ts (journal course)

## Batch 1 End Term and J Term (`batch1-endterm`)
- **Now shows:** End Term 2026 = reading, reflection and optional courses; J Term 2027 = reading, reflection and portfolio; tasks and sessions for both are made up.
- **Need from KBU:** What Batch 1 actually does in End Term and J Term, and any deadlines.
- **Change in:** lib/mock/data.ts (batch1 courses, tasks, events)

## 2027 courses for both batches (`year-plan-2027`)
- **Now shows:** From "Batch 1 year 2 courses and Batch 2 year 1 courses 2027": Batch 1: Harvard Leadership for Learning + Introduction to the Leadership Project (T1), School Leadership 1 (T2), School Leadership 2 (T3), Data Wise (T4), Mentoring (T5, 4 weeks) + Leadership in Higher Education (T5, 2 weeks), Leadership Project and Portfolio (T6, double credit). Batch 2: MEL 701 (T1), then the same T2–T5 courses; Term 6 shown as "MEL 702 or MEL 703".
- **Need from KBU:** Batch 2's Term 5 second course ("??" in the plan) and Term 6 course (not decided yet, 7 Dec 2026); faculty marked with "?" in the plan (Mentoring); whether the two Harvard courses run inside KBU Canvas or on Harvard's platform; course codes for the new courses.
- **Change in:** lib/mock/data.ts (courses for both batches)

## Case-method leadership syllabus: which course? (`case-course`)
- **Now shows:** The draft case-method syllabus (v1.0, Oct 2026) is School Leadership 1: Building a Leadership Team for both batches (confirmed 7 Dec 2026), shown in Term 2 2027 as in the year plan. Its own dates (5 Jul – 15 Aug) match Term 4. Cases 1–5, assessment and the note on AI are still "TBD" in the draft, and so shown as to be decided.
- **Need from KBU:** When it runs (Term 2 as in the year plan, or the syllabus's own dates); the cases; assessment and weights; the AI note.
- **Change in:** lib/mock/data.ts (course-2, b1-course-7), lib/mock/courseContent.ts (leading-through-cases)

## How Children Learn (MEL 703): missing details (`hcl-details`)
- **Now shows:** From the real syllabus (Summer/Fall 2026, weeks of 18 Aug – 24 Sep, Tuesdays and Thursdays). Not in the syllabus, so assumed: class time 6:00 – 7:30 pm online, and due dates for the reflection (end of Week 2), the descriptive review (Week 4) and the curriculum (Week 6). Reading links are not copied in: the TA adds them.
- **Need from KBU:** Class times, assignment due dates, and the reading files or links KBU is allowed to share.
- **Change in:** lib/mock/courseContent.ts (how-children-learn)

## Course codes (`course-codes`)
- **Now shows:** MEL 701 (Education in Local, National and Global Perspectives) and MEL 703 (How Children Learn) come from KBU documents. Batch 1's other 2026 courses still show "Course 2", "Course 4"…; new 2027 courses show their term ("Term 2").
- **Need from KBU:** The codes for the other courses (is MEL 702 Progressive Pedagogies?).
- **Change in:** lib/mock/data.ts (courses)

## Student details (`students`)
- **Now shows:** "Sample Student" in Batch 1 and Batch 2.
- **Need from KBU:** Nothing yet: real students come with sign-in and the database.
- **Change in:** lib/mock/data.ts (students)

## Welcome video (`welcome-video`)
- **Now shows:** An empty video box on the Onboarding Home page.
- **Need from KBU:** Will there be a welcome video? Who records it?
- **Change in:** components/OnboardingHome.tsx

## Course 1 outline and readings (`course-outline`)
- **Now shows:** Context of Education: 12 sessions over 6 weeks (Local → National → Global), with topics, readings from public documents (NEP 2020, RTE Act, UDISE+, ASER, SDG 4, UNESCO 2021, Tagore) and journal prompts written for the prototype.
- **Need from KBU:** The faculty's real outline: session topics, readings, in-class activities and journal prompts.
- **Change in:** lib/mock/courseContent.ts (context-of-education)

## When courses meet (`course-schedule`)
- **Now shows:** Online on Mondays and Thursdays, 6:00–7:30 pm, plus one in-person studio day at KBU (Saturday of week 3, 10:30 am). 6 KBU credits per 6-week course (about 6.8 UGC credits).
- **Need from KBU:** The weekly meeting days and times, how many in-person days a course has, and the credits per course.
- **Change in:** lib/mock/courseContent.ts (meets, sessions, credits)

## Batch 1's 2026 course dates (`batch1-dates-2026`)
- **Now shows:** Batch 1's Course 1 ran 18 May – 28 Jun 2026 (2026 Term 3, guessed from the 2027 pattern).
- **Need from KBU:** The real 2026 term dates for Batch 1's courses.
- **Change in:** lib/mock/data.ts (batch1 courses, starts)

## Assignments, weights and grading (`assessment`)
- **Now shows:** Reflection journal 20%, participation 15%, school context map 25% (30% for Batch 2), final context paper 40% (35% for Batch 2). KBU's grading system is not decided yet, so grades are shown as percentages; End Term work is marked Complete / Not yet. Sample grades and feedback for Batch 1.
- **Need from KBU:** Each course's assessed work, weights and due dates, and KBU's grading scale (letters, percentages or grade points).
- **Change in:** lib/mock/courseContent.ts (assignments)

## Teaching team names and office hours (`teaching-team`)
- **Now shows:** Instructor names are shown as KBU's 2027 plan and the syllabi give them (owner agreed 7 Dec 2026), some with first name or title only (Lisa, Sam, Ms. Thapa, Ms. Yolmo). TA and Visiting Resource Person names, bios and office hours are placeholders.
- **Need from KBU:** Full names and titles as they should appear; TA names; short bios, photos (with consent), contact and office hours for each course's teaching team.
- **Change in:** lib/mock/courseContent.ts (team)

## Course policies (`course-policies`)
- **Now shows:** Attendance, late work, use of AI, and academic integrity, written in general terms.
- **Need from KBU:** KBU's actual policies (and where the official versions live, e.g. the student handbook).
- **Change in:** lib/mock/courseContent.ts (policies)

## Handing in work (`hand-in`)
- **Now shows:** Students upload a file in Canvas: PDF, Word, PowerPoint or images, up to 20 MB, and can replace it until the due date (in the prototype only the file's name is kept, on the student's own device).
- **Need from KBU:** Which file types and sizes to allow, whether late work can be uploaded, and whether TAs return marked-up files.
- **Change in:** components/HandIn.tsx

## Course preview video (`course-video`)
- **Now shows:** An empty video frame on each course page.
- **Need from KBU:** A short welcome video from the faculty for each course (with captions).
- **Change in:** components/CourseHome.tsx

## KBU email addresses for signing in (`kbu-email`)
- **Now shows:** Everyone signs in with their KBU email (example given: rohanpradhan@mel.kbu.edu), by an emailed link. Any address the Admin adds can sign in; the app doesn't yet refuse other addresses.
- **Need from KBU:** The exact KBU email domain(s); whether KBU email runs on Google Workspace or Microsoft 365 (for a "Sign in with KBU" button); whether only KBU addresses should be allowed.
- **Change in:** app/login, supabase/migrations/0003_roles.sql (add_person)

## Where course videos live (`video-platform`)
- **Now shows:** Decided (7 Dec 2026): start with YouTube, uploaded as Unlisted, and paste the link. Panopto, Vimeo and Google Drive links also play, if KBU changes later.
- **Need from KBU:** Which YouTube account (a KBU channel) holds course videos, and who manages it.
- **Change in:** lib/video.ts

## Emails from KBU Canvas (`email-sender`)
- **Now shows:** Messages to students reach their KBU Canvas Inbox. Email copies are off until an email sender (Resend) is connected with a KBU address to send from.
- **Need from KBU:** The KBU address messages should come from (e.g. canvas@mel.kbu.edu), and who can add the email-sending records to KBU's domain.
- **Change in:** app/messageActions.ts, docs/SETUP.md Part 6

## Get to Know KBU: people, offices and campus (`get-to-know`)
- **Now shows:** From kbu.edu.in (7 Dec 2026): values, vision and mission, Chancellor, Vice Chancellor, founding team, first Board of Governors, campus and KBU's general contacts. No photos yet, and no MEL programme office contact or hours.
- **Need from KBU:** Photos to use (campus, leaders), who students contact in the MEL programme office and when, and anything KBU wants new students to know first.
- **Change in:** components/GetToKnowKbu.tsx

## Student data: where it is kept and for how long (`student-data`)
- **Now shows:** With the database switched on, names, emails, hand-ins and grades are kept in Supabase (Mumbai region), visible only to the student, their course's teaching team and the programme office. Nothing is deleted automatically yet.
- **Need from KBU:** KBU's rules for student records: who may see grades, how long hand-ins and grades are kept, and whether the university needs its own copy.
- **Change in:** supabase/migrations/0001_canvas.sql

## More learning at KBU (workshops, PD, integrated learning, independent courses) (`learning-catalogue`)
- **Now shows:** 8 made-up offerings on the Courses page (More learning), with dates, places, credits and who can join. Each carries the flag until the programme office unticks "Details still to confirm" on Courses → Manage.
- **Need from KBU:** The real workshops, professional development, integrated learning programmes and independent courses for 2027: dates, place, length, credits (and how they count towards the MEL or the ABC), who can join, and how people sign up.
- **Change in:** Live: Courses → More learning → Manage this list (programme office). Prototype sample: lib/learning.ts (SAMPLE_OFFERINGS)
