// EVERY piece of placeholder ("pseudo") KBU information in the prototype is listed here.
// On screen it carries a "To confirm" flag that links to /to-confirm#<id>.
// When the real answer arrives: change the data where `where` says, then delete the entry here.
// docs/TO-CONFIRM.md is made from this list: `npm run to-confirm`.

export type ToConfirmItem = {
  id: string;
  topic: string; // short name, shown on the flag's page
  placeholder: string; // what the prototype shows now
  ask: string; // what we need from KBU
  where: string; // file(s) to change
};

export const TO_CONFIRM: ToConfirmItem[] = [
  {
    id: "orientation-2027",
    topic: "Batch 2 orientation dates",
    placeholder: "Six days, 27 Jan – 5 Feb 2027, following the 2026 pattern (online evenings 6 pm, in-person mornings 10:30 am). 26 Jan skipped (Republic Day).",
    ask: "The real 2027 orientation days, times and places.",
    where: "lib/mock/data.ts (batch2 events, orientation)",
  },
  {
    id: "onboarding-tasks",
    topic: "Onboarding tasks and deadlines",
    placeholder: "12 tasks (offer, KBU Google account, pre-arrival survey, documents, ABC ID, ID photo, online-class readiness, scholarship agreement, handbook, school and role, fees, Drive folder, class times) with made-up deadlines.",
    ask: "KBU's real pre-joining steps, their deadlines, and which ones the office ticks.",
    where: "lib/mock/data.ts (batch2 tasks)",
  },
  {
    id: "google-workspace",
    topic: "KBU Google account",
    placeholder: "Each student gets a KBU email and Google Drive (the orientation plan uses Google Docs and a \"KBU personal folder\").",
    ask: "Does KBU give students a Google Workspace account? What is the address format and how is it activated?",
    where: "lib/mock/data.ts (task t2), components/OnboardingToolkit.tsx (Google tab)",
  },
  {
    id: "documents",
    topic: "Documents to upload",
    placeholder: "Bachelor's degree certificate, Class 10 and Class 12 marksheets as PDF, checked against originals at orientation.",
    ask: "The exact list of documents, the format, and how they are verified.",
    where: "lib/mock/data.ts (task t4), components/OnboardingToolkit.tsx (Documents tab)",
  },
  {
    id: "abc-id",
    topic: "ABC ID process",
    placeholder: "Students create an ABC ID (Academic Bank of Credits) through DigiLocker and share it; the office links it to KBU.",
    ask: "Is KBU registered on ABC? Who links the IDs, and by when?",
    where: "lib/mock/data.ts (task t5), components/OnboardingToolkit.tsx (Documents tab)",
  },
  {
    id: "fees-schedule",
    topic: "Fee instalments and deadlines",
    placeholder: "Fee amounts are from kbu.edu.in; the \"first instalment by 31 Dec\" and paying through the Accounts office are made up.",
    ask: "How and when fees are paid (instalments, dates, method, receipts).",
    where: "lib/mock/data.ts (task t11), components/OnboardingToolkit.tsx (Fees tab)",
  },
  {
    id: "scholarship-agreement",
    topic: "Scholarship agreement",
    placeholder: "Scholarship holders sign an agreement by 22 Dec.",
    ask: "Is there a scholarship agreement, and what does a scholarship holder need to do?",
    where: "lib/mock/data.ts (task t8)",
  },
  {
    id: "handbook",
    topic: "Student Handbook",
    placeholder: "A Student Handbook covering academic integrity, attendance, assessment and support.",
    ask: "Does a handbook exist (or will it)? Its name and link.",
    where: "lib/mock/data.ts (task t9)",
  },
  {
    id: "pre-arrival-survey",
    topic: "Pre-arrival survey",
    placeholder: "A ten-minute survey about the student's work, goals and schedule.",
    ask: "Is there one? If so, its link and deadline.",
    where: "lib/mock/data.ts (task t3)",
  },
  {
    id: "travel",
    topic: "Getting to KBU",
    placeholder: "General travel notes: Pakyong airport or Bagdogra airport, New Jalpaiguri (NJP) railway station, then road to Gangtok and Pangthang.",
    ask: "KBU's own directions, transport help for in-person days, and where students stay if they travel.",
    where: "components/OnboardingToolkit.tsx (Getting to KBU tab)",
  },
  {
    id: "portfolio",
    topic: "Portfolio and journal details",
    placeholder: "The journal is a Google Doc in the student's KBU folder; it records Work-Integrated Learning and feeds a portfolio reviewed at year end.",
    ask: "The portfolio's structure, how it is assessed, and how WIL credit is recorded.",
    where: "components/OnboardingToolkit.tsx (Journal tab), lib/mock/data.ts (journal course)",
  },
  {
    id: "batch1-endterm",
    topic: "Batch 1 End Term and J Term",
    placeholder: "End Term 2026 = reading, reflection and optional courses; J Term 2027 = reading, reflection and portfolio; tasks and sessions for both are made up.",
    ask: "What Batch 1 actually does in End Term and J Term, and any deadlines.",
    where: "lib/mock/data.ts (batch1 courses, tasks, events)",
  },
  {
    id: "year-plan-2027",
    topic: "2027 courses for both batches",
    placeholder: "From \"Batch 1 year 2 courses and Batch 2 year 1 courses 2027\": Batch 1: Harvard Leadership for Learning + Introduction to the Leadership Project (T1), School Leadership 1 (T2), School Leadership 2 (T3), Data Wise (T4), Mentoring (T5, 4 weeks) + Leadership in Higher Education (T5, 2 weeks), Leadership Project and Portfolio (T6, double credit). Batch 2: MEL 701 (T1), then the same T2–T5 courses; Term 6 shown as \"MEL 702 or MEL 703\".",
    ask: "Batch 2's Term 5 second course (\"??\" in the plan) and Term 6 course (not decided yet, 7 Dec 2026); faculty marked with \"?\" in the plan (Mentoring); whether the two Harvard courses run inside KBU Canvas or on Harvard's platform; course codes for the new courses.",
    where: "lib/mock/data.ts (courses for both batches)",
  },
  {
    id: "case-course",
    topic: "Case-method leadership syllabus: which course?",
    placeholder: "The draft case-method syllabus (v1.0, Oct 2026) is School Leadership 1: Building a Leadership Team for both batches (confirmed 7 Dec 2026), shown in Term 2 2027 as in the year plan. Its own dates (5 Jul – 15 Aug) match Term 4. Cases 1–5, assessment and the note on AI are still \"TBD\" in the draft, and so shown as to be decided.",
    ask: "When it runs (Term 2 as in the year plan, or the syllabus's own dates); the cases; assessment and weights; the AI note.",
    where: "lib/mock/data.ts (course-2, b1-course-7), lib/mock/courseContent.ts (leading-through-cases)",
  },
  {
    id: "hcl-details",
    topic: "How Children Learn (MEL 703): missing details",
    placeholder: "From the real syllabus (Summer/Fall 2026, weeks of 18 Aug – 24 Sep, Tuesdays and Thursdays). Not in the syllabus, so assumed: class time 6:00 – 7:30 pm online, and due dates for the reflection (end of Week 2), the descriptive review (Week 4) and the curriculum (Week 6). Reading links are not copied in: the TA adds them.",
    ask: "Class times, assignment due dates, and the reading files or links KBU is allowed to share.",
    where: "lib/mock/courseContent.ts (how-children-learn)",
  },

  {
    id: "course-codes",
    topic: "Course codes",
    placeholder: "MEL 701 (Education in Local, National and Global Perspectives) and MEL 703 (How Children Learn) come from KBU documents. Batch 1's other 2026 courses still show \"Course 2\", \"Course 4\"…; new 2027 courses show their term (\"Term 2\").",
    ask: "The codes for the other courses (is MEL 702 Progressive Pedagogies?).",
    where: "lib/mock/data.ts (courses)",
  },
  {
    id: "students",
    topic: "Student details",
    placeholder: "\"Sample Student\" in Batch 1 and Batch 2.",
    ask: "Nothing yet: real students come with sign-in and the database.",
    where: "lib/mock/data.ts (students)",
  },
  {
    id: "welcome-video",
    topic: "Welcome video",
    placeholder: "An empty video box on the Onboarding Home page.",
    ask: "Will there be a welcome video? Who records it?",
    where: "components/OnboardingHome.tsx",
  },
  {
    id: "course-outline",
    topic: "Course 1 outline and readings",
    placeholder: "Context of Education: 12 sessions over 6 weeks (Local → National → Global), with topics, readings from public documents (NEP 2020, RTE Act, UDISE+, ASER, SDG 4, UNESCO 2021, Tagore) and journal prompts written for the prototype.",
    ask: "The faculty's real outline: session topics, readings, in-class activities and journal prompts.",
    where: "lib/mock/courseContent.ts (context-of-education)",
  },
  {
    id: "course-schedule",
    topic: "When courses meet",
    placeholder: "Online on Mondays and Thursdays, 6:00–7:30 pm, plus one in-person studio day at KBU (Saturday of week 3, 10:30 am). 6 KBU credits per 6-week course (about 6.8 UGC credits).",
    ask: "The weekly meeting days and times, how many in-person days a course has, and the credits per course.",
    where: "lib/mock/courseContent.ts (meets, sessions, credits)",
  },
  {
    id: "batch1-dates-2026",
    topic: "Batch 1's 2026 course dates",
    placeholder: "Batch 1's Course 1 ran 18 May – 28 Jun 2026 (2026 Term 3, guessed from the 2027 pattern).",
    ask: "The real 2026 term dates for Batch 1's courses.",
    where: "lib/mock/data.ts (batch1 courses, starts)",
  },
  {
    id: "assessment",
    topic: "Assignments, weights and grading",
    placeholder: "Reflection journal 20%, participation 15%, school context map 25% (30% for Batch 2), final context paper 40% (35% for Batch 2). KBU's grading system is not decided yet, so grades are shown as percentages; End Term work is marked Complete / Not yet. Sample grades and feedback for Batch 1.",
    ask: "Each course's assessed work, weights and due dates, and KBU's grading scale (letters, percentages or grade points).",
    where: "lib/mock/courseContent.ts (assignments)",
  },
  {
    id: "teaching-team",
    topic: "Teaching team names and office hours",
    placeholder: "Instructor names are shown as KBU's 2027 plan and the syllabi give them (owner agreed 7 Dec 2026), some with first name or title only (Lisa, Sam, Ms. Thapa, Ms. Yolmo). TA and Visiting Resource Person names, bios and office hours are placeholders.",
    ask: "Full names and titles as they should appear; TA names; short bios, photos (with consent), contact and office hours for each course's teaching team.",
    where: "lib/mock/courseContent.ts (team)",
  },
  {
    id: "course-policies",
    topic: "Course policies",
    placeholder: "Attendance, late work, use of AI, and academic integrity, written in general terms.",
    ask: "KBU's actual policies (and where the official versions live, e.g. the student handbook).",
    where: "lib/mock/courseContent.ts (policies)",
  },
  {
    id: "hand-in",
    topic: "Handing in work",
    placeholder: "Students upload a file in Canvas: PDF, Word, PowerPoint or images, up to 20 MB, and can replace it until the due date (in the prototype only the file's name is kept, on the student's own device).",
    ask: "Which file types and sizes to allow, whether late work can be uploaded, and whether TAs return marked-up files.",
    where: "components/HandIn.tsx",
  },
  {
    id: "course-video",
    topic: "Course preview video",
    placeholder: "An empty video frame on each course page.",
    ask: "A short welcome video from the faculty for each course (with captions).",
    where: "components/CourseHome.tsx",
  },
  {
    id: "kbu-email",
    topic: "KBU email addresses for signing in",
    placeholder: "Everyone signs in with their KBU email (example given: rohanpradhan@mel.kbu.edu), by an emailed link. Any address the Admin adds can sign in; the app doesn't yet refuse other addresses.",
    ask: "The exact KBU email domain(s); whether KBU email runs on Google Workspace or Microsoft 365 (for a \"Sign in with KBU\" button); whether only KBU addresses should be allowed.",
    where: "app/login, supabase/migrations/0003_roles.sql (add_person)",
  },
  {
    id: "video-platform",
    topic: "Where course videos live",
    placeholder: "Decided (7 Dec 2026): start with YouTube, uploaded as Unlisted, and paste the link. Panopto, Vimeo and Google Drive links also play, if KBU changes later.",
    ask: "Which YouTube account (a KBU channel) holds course videos, and who manages it.",
    where: "lib/video.ts",
  },
  {
    id: "email-sender",
    topic: "Emails from KBU Canvas",
    placeholder: "Messages to students reach their KBU Canvas Inbox. Email copies are off until an email sender (Resend) is connected with a KBU address to send from.",
    ask: "The KBU address messages should come from (e.g. canvas@mel.kbu.edu), and who can add the email-sending records to KBU's domain.",
    where: "app/messageActions.ts, docs/SETUP.md Part 6",
  },
  {
    id: "get-to-know",
    topic: "Get to Know KBU: people, offices and campus",
    placeholder: "From kbu.edu.in (7 Dec 2026): values, vision and mission, Chancellor, Vice Chancellor, founding team, first Board of Governors, campus and KBU's general contacts. No photos yet, and no MEL programme office contact or hours.",
    ask: "Photos to use (campus, leaders), who students contact in the MEL programme office and when, and anything KBU wants new students to know first.",
    where: "components/GetToKnowKbu.tsx",
  },
  {
    id: "student-data",
    topic: "Student data: where it is kept and for how long",
    placeholder: "With the database switched on, names, emails, hand-ins and grades are kept in Supabase (Mumbai region), visible only to the student, their course's teaching team and the programme office. Nothing is deleted automatically yet.",
    ask: "KBU's rules for student records: who may see grades, how long hand-ins and grades are kept, and whether the university needs its own copy.",
    where: "supabase/migrations/0001_canvas.sql",
  },
  {
    id: "learning-catalogue",
    topic: "More learning at KBU (workshops, PD, integrated learning, independent courses)",
    placeholder: "8 made-up offerings on the Courses page (More learning), with dates, places, credits and who can join. Each carries the flag until the programme office unticks \"Details still to confirm\" on Courses → Manage.",
    ask: "The real workshops, professional development, integrated learning programmes and independent courses for 2027: dates, place, length, credits (and how they count towards the MEL or the ABC), who can join, and how people sign up.",
    where: "Live: Courses → More learning → Manage this list (programme office). Prototype sample: lib/learning.ts (SAMPLE_OFFERINGS)",
  },
];

export function toConfirm(id: string): ToConfirmItem | undefined {
  return TO_CONFIRM.find((i) => i.id === id);
}
