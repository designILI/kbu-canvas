# To confirm: placeholder KBU information

Made from `lib/toConfirm.ts` by `npm run to-confirm`; do not edit by hand.
In the app each item is flagged **To confirm** and listed at `/to-confirm`.

16 items.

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
