// DATA for the prototype, for two sample students: Batch 2 (joins in 2027) and Batch 1 (the 2026 pilot).
// Real, from KBU (MEL Calendar sheet + Orientation Plan 2026 + kbu.edu.in): term dates, the course order
// for each batch, Batch 1's 2026 orientation days, the shape of orientation.
// Placeholders carry `confirm: "<id>"` and are listed in lib/toConfirm.ts (flagged "To confirm" on screen).
import type { CalendarEvent, Course, CourseStatus, Highlight, Programme, Student, StudentData, StudentId, Task, Term } from "../types";
import { daysUntil, shortDate, todayFor } from "../format";
import { isLive } from "../supabase/config";

/** The prototype pretends today is this moment (India time), so screens stay the same. */
export const SAMPLE_TODAY = "2026-12-07T09:30:00+05:30";

/** "Now" for every screen: the real date and time (India) on the live site; the prototype's fixed moment otherwise. */
export function appToday(): string {
  return todayFor(isLive, SAMPLE_TODAY);
}

export const programme: Programme = {
  id: "mel",
  code: "MEL",
  name: "Master of Arts (M.A.) in Educational Leadership",
  years: 2,
  termsPerYear: 6,
  weeksPerTerm: 6,
  creditsTotal: 72,
  ugcCreditsTotal: 81.6,
  words: { term: "Term", teachingAssistant: "Teaching Assistant" },
};

// KBU year: optional J Term (Jan), Terms 1–6 (Feb–Nov, 6 weeks each, break weeks between), optional End Term (Dec).
export const terms: Term[] = [
  { id: "2026-end", label: "2026 · End Term", starts: "2026-11-30", ends: "2026-12-27", optional: true },
  { id: "2027-j", label: "2027 · J Term", starts: "2027-01-04", ends: "2027-01-31", optional: true },
  { id: "2027-t1", label: "2027 · Term 1", starts: "2027-02-08", ends: "2027-03-21" },
  { id: "2027-t2", label: "2027 · Term 2", starts: "2027-03-29", ends: "2027-05-09" },
  { id: "2027-t3", label: "2027 · Term 3", starts: "2027-05-17", ends: "2027-06-27" },
  { id: "2027-t4", label: "2027 · Term 4", starts: "2027-07-05", ends: "2027-08-15" },
  { id: "2027-t5", label: "2027 · Term 5", starts: "2027-08-23", ends: "2027-10-03" },
  { id: "2027-t6", label: "2027 · Term 6", starts: "2027-10-11", ends: "2027-11-21" },
  { id: "2027-end", label: "2027 · End Term", starts: "2027-11-29", ends: "2027-12-26", optional: true },
];

export const term1 = terms.find((t) => t.id === "2027-t1")!;

/* ------------------------------------------------------------------ */
/* Batch 2: joins in 2027, onboarding now                              */
/* ------------------------------------------------------------------ */

const b2Student: Student = { id: "b2", name: "Sample Student", programmeId: "mel", cohort: "2027", batch: "Batch 2", year: 1, groups: ["everyone"] };

/** Batch 2 orientation (placeholder days, following the 2026 plan). */
export const orientation2027 = { starts: "2027-01-27", ends: "2027-02-05" };

const b2Courses: Course[] = [
  { id: "mel-onboarding", code: "MEL Onboarding", title: "MEL Onboarding 2027", kind: "onboarding", status: "current", termLabel: "Ongoing", palette: 0 },
  { id: "journal", code: "Journal", title: "Reflection Journal & Portfolio", kind: "wil", status: "upcoming", termLabel: "Whole programme", opens: orientation2027.starts, palette: 3, confirm: "portfolio" },
  { id: "course-1", faculty: ["Lisa"], code: "MEL 701", title: "Education in Local, National and Global Perspectives", kind: "credit", status: "upcoming", termLabel: "2027 · Term 1", opens: "2027-02-08", starts: "2027-02-08", content: "context-of-education", palette: 1 },
  { id: "course-2", faculty: ["Rohan Raj Pradhan"], code: "Term 2", title: "School Leadership 1: Building a Leadership Team", kind: "credit", status: "upcoming", termLabel: "2027 · Term 2", opens: "2027-03-29", starts: "2027-03-29", content: "leading-through-cases", palette: 2, confirm: "case-course" },
  { id: "course-3", faculty: ["Lisa", "Ms. Thapa"], code: "Term 3", title: "School Leadership 2: Schools and Families", kind: "credit", status: "upcoming", termLabel: "2027 · Term 3", opens: "2027-05-17", palette: 4, confirm: "year-plan-2027" },
  { id: "course-4", faculty: ["Harvard Data Wise course"], code: "Term 4", title: "Instructional and School Leadership: Using Data to Improve Instruction and Learning", kind: "credit", status: "upcoming", termLabel: "2027 · Term 4 · Harvard Data Wise", opens: "2027-07-05", palette: 5, confirm: "year-plan-2027" },
  { id: "course-5", faculty: ["Ms. Yolmo", "Ms. Thapa", "Lisa"], code: "Term 5", title: "Instructional Leadership: Mentoring", kind: "credit", status: "upcoming", termLabel: "2027 · Term 5 · 4 weeks", opens: "2027-08-23", palette: 0, confirm: "year-plan-2027" },
  { id: "course-6", code: "Term 6", title: "MEL 702 or MEL 703 (to be decided)", kind: "credit", status: "upcoming", termLabel: "2027 · Term 6", opens: "2027-10-11", palette: 3, confirm: "year-plan-2027" },
];

const ob = (t: Omit<Task, "courseId" | "season"> & { courseId?: string }): Task => ({ courseId: "mel-onboarding", season: "onboarding", ...t });

const b2Tasks: Task[] = [
  ob({ id: "t1", title: "Accept your offer", hint: "Sign and return your offer letter.", details: ["Sign your offer letter and send it back to the Admissions team.", "The KBU office ticks this once your signed letter arrives."], due: "2026-11-20", done: true, by: "office", group: "everyone", confirm: "onboarding-tasks" }),
  ob({ id: "t2", title: "Activate your KBU Google account", hint: "Your KBU email and Google Drive.", details: ["Follow the instructions in the welcome email to set your password.", "Sign in once to KBU email and to Google Drive.", "From now on, KBU writes only to this address, and your coursework lives in your KBU Drive."], due: "2026-11-30", done: true, by: "student", group: "everyone", confirm: "google-workspace" }),
  ob({ id: "t3", title: "Complete the pre-arrival survey", hint: "Ten minutes: your work, your goals, your schedule.", details: ["Tell us about your current role, what you hope to learn, and when you can study each week.", "Your answers help the MEL team plan study groups and mentoring."], due: "2026-12-05", done: false, by: "student", group: "everyone", confirm: "pre-arrival-survey" }),
  ob({ id: "t4", title: "Upload your degree certificates and marksheets", hint: "Bachelor's degree, Class 10 and Class 12, as PDF.", details: ["Scan your Bachelor's degree certificate and the marksheets for Class 10 and Class 12.", "Upload each one as a clear PDF.", "The KBU office ticks this after checking them against the originals at orientation."], due: "2026-12-12", done: false, by: "office", group: "everyone", confirm: "documents" }),
  ob({ id: "t5", title: "Create your ABC ID", hint: "Academic Bank of Credits, so your credits are recorded.", details: ["Create your ABC ID (Academic Bank of Credits) through DigiLocker.", "Share the ID with the KBU office.", "The office ticks this once your ID is linked to KBU."], due: "2026-12-15", done: false, by: "office", group: "everyone", confirm: "abc-id" }),
  ob({ id: "t6", title: "Send a photo for your KBU ID card", hint: "Plain background, face clearly visible.", details: ["A recent photo, plain light background, face and shoulders, no sunglasses or caps.", "It is used for your ID card and on class lists your teachers see."], due: "2026-12-18", done: false, by: "student", group: "everyone", confirm: "onboarding-tasks" }),
  ob({ id: "t7", title: "Get ready for online classes", hint: "Laptop, Zoom, and a backup data connection.", details: ["Online classes run on Zoom: join from a laptop or desktop (not a phone), with video on and your microphone muted unless you speak.", "Keep a second data connection ready (for example Airtel, Jio or Vi) in case one network goes down; if you lose internet, call in by phone.", "Keep your laptop charged or plugged in. Classes are recorded, and breakout rooms are used often."], due: "2027-01-15", done: false, by: "student", group: "everyone" }),
  ob({ id: "t8", title: "Sign your scholarship agreement", hint: "Only for scholarship holders.", details: ["Read and sign your scholarship agreement.", "The KBU office ticks this when it receives the signed copy."], due: "2026-12-22", done: false, by: "office", group: "scholarship", confirm: "scholarship-agreement" }),
  ob({ id: "t9", title: "Read the Student Handbook", hint: "Policies, academic integrity and support.", details: ["Read the sections on academic integrity, attendance, assessment and support.", "Tick this when you have read it; bring questions to orientation."], due: "2026-12-24", done: false, by: "student", group: "everyone", confirm: "handbook" }),
  ob({ id: "t10", courseId: "journal", title: "Tell us about your school and role", hint: "For Work-Integrated Learning in your journal.", details: ["Give the name of your school or organisation, your role, and the classes or teams you work with.", "Your Work-Integrated Learning is recorded in your reflection journal, so this tells the MEL team where your practice happens."], due: "2027-01-10", done: false, by: "student", group: "everyone", confirm: "portfolio" }),
  ob({ id: "t11", title: "Pay Year 1 fees (first instalment)", hint: "See Fees & scholarships in the Onboarding toolkit.", details: ["Pay the first instalment of your Year 1 fees.", "Keep the receipt; the Accounts office ticks this when the payment is received."], due: "2026-12-31", done: false, by: "office", group: "everyone", confirm: "fees-schedule" }),
  ob({ id: "t12", title: "Make your KBU folder in Google Drive", hint: "Your reflections and drafts will live here.", details: ["In your KBU Google Drive, make a folder named \"MEL – your name\".", "On Orientation Day 1 you will write your first reflection journal entry as a new document in this folder."], due: "2027-01-20", done: false, by: "student", group: "everyone", confirm: "google-workspace" }),
  ob({ id: "t13", title: "Share your class times with family and colleagues", hint: "So your evenings online are protected.", details: ["Online classes are in the evening (India time). Tell the people you live and work with when you will be in class.", "Plan a quiet, comfortable place to join from."], due: "2027-01-25", done: false, by: "student", group: "everyone" }),
];

const online = "Online (Zoom) · 90 min";
const inPerson = "In person at KBU · 2 hours";

const b2Events: CalendarEvent[] = [
  { id: "o1", courseId: "mel-onboarding", title: "Orientation Day 1: Welcome · Who are you as a teacher?", when: "2027-01-27T18:00:00+05:30", where: online, confirm: "orientation-2027" },
  { id: "o2", courseId: "mel-onboarding", title: "Orientation Day 2: Introduction to MEL · What do you hope to learn?", when: "2027-01-28T18:00:00+05:30", where: online, confirm: "orientation-2027" },
  { id: "o3", courseId: "mel-onboarding", title: "Orientation Day 3: Expectations, strengths and moving forward", when: "2027-01-29T10:30:00+05:30", where: inPerson, confirm: "orientation-2027" },
  { id: "o4", courseId: "mel-onboarding", title: "Orientation Day 4: Read and discuss an article · Portfolios", when: "2027-02-02T18:00:00+05:30", where: online, confirm: "orientation-2027" },
  { id: "o5", courseId: "mel-onboarding", title: "Orientation Day 5: How to succeed · Reading, writing, AI", when: "2027-02-04T18:00:00+05:30", where: online, confirm: "orientation-2027" },
  { id: "o6", courseId: "mel-onboarding", title: "Orientation Day 6: Building a cohort · Work/life balance", when: "2027-02-05T10:30:00+05:30", where: inPerson, confirm: "orientation-2027" },
  { id: "e1", courseId: "course-1", title: "Term 1 begins · Course 1 starts", when: "2027-02-08T18:00:00+05:30", where: "MEL 701: Education in Local, National and Global Perspectives" },
];

/* ------------------------------------------------------------------ */
/* Batch 1: the 2026 pilot, in End Term now, Year 1 courses finished   */
/* ------------------------------------------------------------------ */

const b1Student: Student = { id: "b1", name: "Sample Student", programmeId: "mel", cohort: "2026", batch: "Batch 1", year: 1, groups: ["everyone"] };

const b1Courses: Course[] = [
  { id: "b1-endterm", code: "End Term", title: "End Term: Reading & Reflection", kind: "resource", status: "current", termLabel: "2026 · End Term (optional)", starts: "2026-11-30", content: "end-term", palette: 5, confirm: "batch1-endterm" },
  { id: "b1-journal", code: "Journal", title: "Reflection Journal & Portfolio", kind: "wil", status: "current", termLabel: "Whole programme", palette: 3, confirm: "portfolio" },
  { id: "b1-jterm", code: "J Term", title: "J Term: Reading, Reflection & Portfolio", kind: "resource", status: "upcoming", termLabel: "2027 · J Term (optional)", opens: "2027-01-04", palette: 2, confirm: "batch1-endterm" },
  { id: "b1-course-6", faculty: ["Sam"], code: "Term 1", title: "Harvard Leadership for Learning · Introduction to the Leadership Project", kind: "credit", status: "upcoming", termLabel: "2027 · Term 1", opens: "2027-02-08", palette: 1, confirm: "year-plan-2027" },
  { id: "b1-course-7", faculty: ["Rohan Raj Pradhan"], code: "Term 2", title: "School Leadership 1: Building a Leadership Team", kind: "credit", status: "upcoming", termLabel: "2027 · Term 2", opens: "2027-03-29", starts: "2027-03-29", content: "leading-through-cases", palette: 4, confirm: "case-course" },
  { id: "b1-course-8", faculty: ["Lisa", "Ms. Thapa"], code: "Term 3", title: "School Leadership 2: Schools and Families", kind: "credit", status: "upcoming", termLabel: "2027 · Term 3", opens: "2027-05-17", palette: 0, confirm: "year-plan-2027" },
  { id: "b1-course-9", faculty: ["Harvard Data Wise course"], code: "Term 4", title: "Instructional and School Leadership: Using Data to Improve Instruction and Learning", kind: "credit", status: "upcoming", termLabel: "2027 · Term 4 · Harvard Data Wise", opens: "2027-07-05", palette: 5, confirm: "year-plan-2027" },
  { id: "b1-course-10", faculty: ["Ms. Yolmo", "Ms. Thapa", "Lisa"], code: "Term 5", title: "Instructional Leadership: Mentoring", kind: "credit", status: "upcoming", termLabel: "2027 · Term 5 · 4 weeks", opens: "2027-08-23", palette: 3, confirm: "year-plan-2027" },
  { id: "b1-course-11", faculty: ["Lisa"], code: "Term 5", title: "Leadership in Higher Education", kind: "credit", status: "upcoming", termLabel: "2027 · Term 5 · 2 weeks", opens: "2027-09-20", palette: 2, confirm: "year-plan-2027" },
  { id: "b1-course-12", code: "Term 6", title: "Leadership Project and Portfolio: Completion and Presentation", kind: "credit", status: "upcoming", termLabel: "2027 · Term 6 · double credit", opens: "2027-10-11", palette: 1, confirm: "year-plan-2027" },
  { id: "b1-course-5", code: "Course 5", title: "Year End Reflections & Portfolio", kind: "credit", status: "past", termLabel: "2026 · Term 6", palette: 0, confirm: "course-codes" },
  { id: "b1-course-4", code: "Course 4", title: "Integrated Learning", kind: "credit", status: "past", termLabel: "2026 · Term 6", palette: 5, confirm: "course-codes" },
  { id: "b1-course-3", faculty: ["Diane Anderson"], code: "MEL 703", title: "How Children Learn", kind: "credit", status: "past", termLabel: "2026 · Term 5", starts: "2026-08-17", content: "how-children-learn", palette: 2 },
  { id: "b1-course-2", code: "Course 2", title: "Progressive Pedagogies", kind: "credit", status: "past", termLabel: "2026 · Term 4", palette: 4, confirm: "course-codes" },
  { id: "b1-course-1", code: "MEL 701", title: "Education in Local, National and Global Perspectives", kind: "credit", status: "past", termLabel: "2026 · Term 3", starts: "2026-05-18", content: "context-of-education", palette: 1 },
  { id: "b1-onboarding", code: "MEL Onboarding", title: "MEL Onboarding 2026", kind: "onboarding", status: "past", termLabel: "Apr – May 2026", palette: 0 },
];

// Batch 1 finished onboarding in April 2026: the same checklist, all done.
const b1Onboarding: Task[] = b2Tasks
  .filter((t) => t.season === "onboarding")
  .map((t, i) => ({ ...t, id: `b1-${t.id}`, courseId: t.courseId === "journal" ? "b1-journal" : "b1-onboarding", due: `2026-04-${String(6 + i).padStart(2, "0")}`, done: true }));

const b1Tasks: Task[] = [
  ...b1Onboarding,
  { id: "b1-e1", courseId: "b1-journal", season: "course", title: "Submit your Year 1 portfolio", hint: "Your journal entries and reflections from Courses 1–5.", details: ["Put your Year 1 journal entries and the reflections from each course into your portfolio folder.", "The MEL team ticks this when they have received it."], due: "2026-11-29", done: true, by: "office", group: "everyone", confirm: "portfolio" },
  { id: "b1-e2", courseId: "b1-endterm", season: "course", title: "Choose your End Term reading", hint: "Pick one or two readings from the list.", details: ["End Term is optional. If you take part, choose one or two readings from the End Term list.", "Tell your TA which ones you chose."], due: "2026-12-10", done: false, by: "student", group: "everyone", confirm: "batch1-endterm" },
  { id: "b1-e3", courseId: "b1-endterm", season: "course", title: "Write your End Term reflection", hint: "One page in your journal on what Year 1 changed in your practice.", details: ["Write one page in your reflection journal: what has Year 1 changed in how you teach or lead?", "Bring it to the portfolio conversation."], due: "2026-12-20", done: false, by: "student", group: "everyone", confirm: "batch1-endterm" },
  { id: "b1-e4", courseId: "b1-jterm", season: "course", title: "Tell us if you will join J Term", hint: "Optional, 4 to 31 January.", details: ["J Term is optional. Let the MEL team know if you will join, so they can plan groups."], due: "2026-12-18", done: false, by: "student", group: "everyone", confirm: "batch1-endterm" },
];

// Batch 1's 2026 orientation days are real (MEL Orientation Plan 2026).
const b1Events: CalendarEvent[] = [
  { id: "b1-o1", courseId: "b1-onboarding", title: "Orientation Day 1: Welcome · Who are you as a teacher?", when: "2026-04-28T18:00:00+05:30", where: online },
  { id: "b1-o2", courseId: "b1-onboarding", title: "Orientation Day 2: Introduction to MEL · What do you hope to learn?", when: "2026-04-30T18:00:00+05:30", where: online },
  { id: "b1-o3", courseId: "b1-onboarding", title: "Orientation Day 3: Expectations, strengths and moving forward", when: "2026-05-01T10:30:00+05:30", where: inPerson },
  { id: "b1-o4", courseId: "b1-onboarding", title: "Orientation Day 4: Read and discuss an article · Portfolios", when: "2026-05-05T18:00:00+05:30", where: online },
  { id: "b1-o5", courseId: "b1-onboarding", title: "Orientation Day 5: How to succeed · Reading, writing, AI", when: "2026-05-07T18:00:00+05:30", where: online },
  { id: "b1-o6", courseId: "b1-onboarding", title: "Orientation Day 6: Building a cohort · Work/life balance", when: "2026-05-08T10:30:00+05:30", where: inPerson },
  { id: "b1-x1", courseId: "b1-endterm", title: "End Term reading circle", when: "2026-12-10T18:00:00+05:30", where: online, confirm: "batch1-endterm" },
  { id: "b1-x2", courseId: "b1-journal", title: "Portfolio conversations", when: "2026-12-17T18:00:00+05:30", where: online, confirm: "batch1-endterm" },
  { id: "b1-x3", courseId: "b1-jterm", title: "J Term begins (optional)", when: "2027-01-04T18:00:00+05:30", where: "Reading, reflection & portfolio" },
  { id: "b1-x4", courseId: "b1-course-6", title: "Term 1 begins · Year 2", when: "2027-02-08T18:00:00+05:30", where: "Harvard Leadership for Learning", confirm: "year-plan-2027" },
];

/* ------------------------------------------------------------------ */

/** The term a course belongs to, from its label ("2027 · Term 1 · Harvard Data Wise" → 2027 · Term 1). */
function termOf(c: Course): Term | undefined {
  return terms.find((t) => c.termLabel === t.label || c.termLabel.startsWith(t.label + " "));
}

/** Where a course is on a given day: finished after its term ends, open from the day it opens (or its term starts).
 *  Courses without a term (onboarding, the journal) keep their status, except that they open on their opening day. */
export function statusOn(c: Course, today: string): CourseStatus {
  const day = today.slice(0, 10);
  const t = termOf(c);
  if (t && day > t.ends) return "past";
  const opens = c.opens ?? t?.starts;
  if (c.status === "upcoming" && opens && day >= opens) return "current";
  if (t && c.status !== "past" && day >= t.starts) return "current";
  return c.status;
}
const withStatus = (list: Course[], today: string) => list.map((c) => ({ ...c, status: statusOn(c, today) }));

/** The big number on the welcome card: the term going on now, or the days until the next date that matters. */
function highlightOn(today: string, first?: { starts: string; ends: string; label: string; confirm?: string }): Highlight {
  const day = today.slice(0, 10);
  if (first && day < first.starts) {
    return { value: String(daysUntil(first.starts, today)), label: `days until ${first.label} · ${shortDate(first.starts)}`, sub: `Term 1 begins ${shortDate(term1.starts)}`, confirm: first.confirm };
  }
  if (first && day <= first.ends)
    return { value: "Now", label: `${first.label} · until ${shortDate(first.ends)}`, sub: `Term 1 begins ${shortDate(term1.starts)}`, confirm: first.confirm };
  const now = terms.find((t) => t.starts <= day && day <= t.ends);
  const next = terms.find((t) => t.starts > day);
  const name = (t: Term) => t.label.replace(/^\d{4} · /, "");
  if (now)
    return {
      value: "Now",
      label: `${name(now)}${now.optional ? " (optional)" : ""} · until ${shortDate(now.ends)}`,
      sub: next ? `${name(next)} begins ${shortDate(next.starts)}` : "",
    };
  if (next) return { value: String(daysUntil(next.starts, today)), label: `days until ${name(next)} · ${shortDate(next.starts)}`, sub: "" };
  return { value: "", label: "", sub: "" };
}

const DATA: Record<StudentId, StudentData> = {
  b2: {
    student: b2Student,
    courses: b2Courses,
    tasks: b2Tasks,
    events: b2Events,
    onboardingId: "mel-onboarding",
    highlight: { value: "", label: "", sub: "" }, // worked out for the day in dataFor
  },
  b1: {
    student: b1Student,
    courses: b1Courses,
    tasks: b1Tasks,
    events: b1Events,
    onboardingId: "b1-onboarding",
    highlight: { value: "", label: "", sub: "" }, // worked out for the day in dataFor
  },
};

export const STUDENT_IDS: StudentId[] = ["b2", "b1"];

export function dataFor(id: StudentId, today = appToday()): StudentData {
  const d = DATA[id];
  const highlight =
    id === "b2" ? highlightOn(today, { ...orientation2027, label: "Orientation", confirm: "orientation-2027" }) : highlightOn(today);
  if (id === "b1" && highlight.value === "Now" && today.slice(0, 10) <= "2026-12-27") highlight.sub = `5 courses finished · ${highlight.sub}`;
  // Only the tasks for this student's groups (e.g. scholarship tasks only for scholarship holders).
  const tasks = d.tasks.filter((t) => t.group === "everyone" || d.student.groups.includes(t.group)).sort((a, b) => a.due.localeCompare(b.due));
  return { ...d, tasks, highlight, courses: withStatus(d.courses, today) };
}

/** Any course, whichever student it belongs to (for labels in shared lists). */
export function courseById(id: string): Course | undefined {
  const c = [...b2Courses, ...b1Courses].find((x) => x.id === id);
  return c && { ...c, status: statusOn(c, appToday()) };
}

/** Every course with its batch (for the TA view, which works across batches). */
export function allCourses(): { course: Course; batch: string }[] {
  const today = appToday();
  return [
    ...withStatus(b2Courses, today).map((course) => ({ course, batch: "Batch 2" })),
    ...withStatus(b1Courses, today).map((course) => ({ course, batch: "Batch 1" })),
  ];
}
