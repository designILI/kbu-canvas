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
    id: "batch1-course6",
    topic: "Batch 1 Term 1 2027 course",
    placeholder: "Called \"Online Leadership Course\" (the calendar names an external online leadership course).",
    ask: "The course's name as students should see it.",
    where: "lib/mock/data.ts (batch1 courses)",
  },
  {
    id: "course-codes",
    topic: "Course codes",
    placeholder: "Courses are shown as \"Course 1\", \"Course 2\"… in the order of the calendar.",
    ask: "Does KBU use course codes (e.g. MEL 501)?",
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
];

export function toConfirm(id: string): ToConfirmItem | undefined {
  return TO_CONFIRM.find((i) => i.id === id);
}
