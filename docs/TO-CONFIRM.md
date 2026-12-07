# To confirm: placeholder KBU information

Made from `lib/toConfirm.ts` by `npm run to-confirm`; do not edit by hand.
In the app each item is flagged **To confirm** and listed at `/to-confirm`.

24 items.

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

## Batch 1 Term 1 2027 course (`batch1-course6`)
- **Now shows:** Called "Online Leadership Course" (the calendar names an external online leadership course).
- **Need from KBU:** The course's name as students should see it.
- **Change in:** lib/mock/data.ts (batch1 courses)

## Course codes (`course-codes`)
- **Now shows:** Courses are shown as "Course 1", "Course 2"… in the order of the calendar.
- **Need from KBU:** Does KBU use course codes (e.g. MEL 501)?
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
- **Now shows:** Roles only: Course Faculty, Teaching Assistant (TA), Visiting Resource Person. Office hours on Saturdays online. No names, photos or emails.
- **Need from KBU:** Names, short bios, photos (with consent), contact and office hours for each course's teaching team.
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
