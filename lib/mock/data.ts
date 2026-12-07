// DATA for the prototype.
// From KBU (MEL Calendar sheet + Orientation Plan 2026, shared 7 Dec 2026): the 2027 term dates,
// Batch 2's first three courses and the shape of orientation (6 days, online evenings + in-person mornings).
// Still SAMPLE (marked on screen): the student, the onboarding tasks, the exact 2027 orientation days.
import type { CalendarEvent, Course, Programme, Student, Task, Term } from "../types";

/** The prototype pretends today is this moment (India time), so screens stay the same. */
export const SAMPLE_TODAY = "2026-12-07T09:30:00+05:30";

export const programme: Programme = {
  id: "mel",
  code: "MEL",
  name: "Master of Arts (M.A.) in Educational Leadership",
  years: 2,
  termsPerYear: 6,
  weeksPerTerm: 6,
  creditsTotal: 72,
  ugcCreditsTotal: 81.6,
  words: { term: "Term", teachingFellow: "Teaching Fellow" },
};

// KBU year: optional J Term (Jan), Terms 1–6 (Feb–Nov, 6 weeks each, break weeks between), optional End Term (Dec).
export const terms: Term[] = [
  { id: "2027-j", label: "2027 · J Term", starts: "2027-01-04", ends: "2027-01-31", optional: true },
  { id: "2027-t1", label: "2027 · Term 1", starts: "2027-02-08", ends: "2027-03-21" },
  { id: "2027-t2", label: "2027 · Term 2", starts: "2027-03-29", ends: "2027-05-09" },
  { id: "2027-t3", label: "2027 · Term 3", starts: "2027-05-17", ends: "2027-06-27" },
  { id: "2027-t4", label: "2027 · Term 4", starts: "2027-07-05", ends: "2027-08-15" },
  { id: "2027-t5", label: "2027 · Term 5", starts: "2027-08-23", ends: "2027-10-03" },
  { id: "2027-t6", label: "2027 · Term 6", starts: "2027-10-11", ends: "2027-11-21" },
  { id: "2027-end", label: "2027 · End Term", starts: "2027-11-29", ends: "2027-12-26", optional: true },
];

/** When this batch's orientation starts (sample dates, following the 2026 plan). */
export const orientation = { starts: "2027-01-27", ends: "2027-02-05" };

export const student: Student = {
  name: "Sample Student",
  programmeId: "mel",
  cohort: "2027",
  batch: "Batch 2",
  year: 1,
  groups: ["everyone"],
};

export const courses: Course[] = [
  { id: "mel-onboarding", code: "MEL Onboarding", title: "MEL Onboarding 2027", kind: "onboarding", status: "current", termLabel: "Ongoing", palette: 0 },
  { id: "journal", code: "Journal", title: "Reflection Journal & Portfolio", kind: "wil", status: "upcoming", termLabel: "Whole programme", opens: "2027-01-27", palette: 3 },
  { id: "course-1", code: "Course 1", title: "Context of Education: Local, National, Global", kind: "credit", status: "upcoming", termLabel: "2027 · Term 1", opens: "2027-02-08", palette: 1 },
  { id: "course-2", code: "Course 2", title: "School Leadership", kind: "credit", status: "upcoming", termLabel: "2027 · Term 2", opens: "2027-03-29", palette: 2 },
  { id: "course-3", code: "Course 3", title: "Progressive Pedagogies", kind: "credit", status: "upcoming", termLabel: "2027 · Term 3", opens: "2027-05-17", palette: 4 },
];

export const tasks: Task[] = [
  {
    id: "t1", courseId: "mel-onboarding", title: "Accept your offer", hint: "Sign and return your offer letter.",
    details: ["Sign your offer letter and send it back to the Admissions team.", "The KBU office ticks this once your signed letter arrives."],
    due: "2026-11-20", done: true, by: "office", group: "everyone",
  },
  {
    id: "t2", courseId: "mel-onboarding", title: "Activate your KBU Google account", hint: "Your KBU email and Google Drive.",
    details: ["Follow the instructions in the welcome email to set your password.", "Sign in once to KBU email and to Google Drive.", "From now on, KBU writes only to this address, and your coursework lives in your KBU Drive."],
    due: "2026-11-30", done: true, by: "student", group: "everyone",
  },
  {
    id: "t3", courseId: "mel-onboarding", title: "Complete the pre-arrival survey", hint: "Ten minutes: your work, your goals, your schedule.",
    details: ["Tell us about your current role, what you hope to learn, and when you can study each week.", "Your answers help the MEL team plan study groups and mentoring."],
    due: "2026-12-05", done: false, by: "student", group: "everyone",
  },
  {
    id: "t4", courseId: "mel-onboarding", title: "Upload your degree certificates and marksheets", hint: "Bachelor's degree, Class 10 and Class 12, as PDF.",
    details: ["Scan your Bachelor's degree certificate and the marksheets for Class 10 and Class 12.", "Upload each one as a clear PDF.", "The KBU office ticks this after checking them against the originals at orientation."],
    due: "2026-12-12", done: false, by: "office", group: "everyone",
  },
  {
    id: "t5", courseId: "mel-onboarding", title: "Create your ABC ID", hint: "Academic Bank of Credits, so your credits are recorded.",
    details: ["Create your ABC ID (Academic Bank of Credits) through DigiLocker.", "Share the ID with the KBU office.", "The office ticks this once your ID is linked to KBU."],
    due: "2026-12-15", done: false, by: "office", group: "everyone",
  },
  {
    id: "t6", courseId: "mel-onboarding", title: "Send a photo for your KBU ID card", hint: "Plain background, face clearly visible.",
    details: ["A recent photo, plain light background, face and shoulders, no sunglasses or caps.", "It is used for your ID card and on class lists your teachers see."],
    due: "2026-12-18", done: false, by: "student", group: "everyone",
  },
  {
    id: "t7", courseId: "mel-onboarding", title: "Get ready for online classes", hint: "Laptop, Zoom, and a backup data connection.",
    details: [
      "Online classes run on Zoom: join from a laptop or desktop (not a phone), with video on and your microphone muted unless you speak.",
      "Keep a second data connection ready (for example Airtel, Jio or Vi) in case one network goes down; if you lose internet, call in by phone.",
      "Keep your laptop charged or plugged in. Classes are recorded, and breakout rooms are used often.",
    ],
    due: "2027-01-15", done: false, by: "student", group: "everyone",
  },
  {
    id: "t8", courseId: "mel-onboarding", title: "Sign your scholarship agreement", hint: "Only for scholarship holders.",
    details: ["Read and sign your scholarship agreement.", "The KBU office ticks this when it receives the signed copy."],
    due: "2026-12-22", done: false, by: "office", group: "scholarship",
  },
  {
    id: "t9", courseId: "mel-onboarding", title: "Read the Student Handbook", hint: "Policies, academic integrity and support.",
    details: ["Read the sections on academic integrity, attendance, assessment and support.", "Tick this when you have read it; bring questions to orientation."],
    due: "2026-12-24", done: false, by: "student", group: "everyone",
  },
  {
    id: "t10", courseId: "journal", title: "Tell us about your school and role", hint: "For Work-Integrated Learning in your journal.",
    details: ["Give the name of your school or organisation, your role, and the classes or teams you work with.", "Your Work-Integrated Learning is recorded in your reflection journal, so this tells the MEL team where your practice happens."],
    due: "2027-01-10", done: false, by: "student", group: "everyone",
  },
  {
    id: "t11", courseId: "mel-onboarding", title: "Pay Year 1 fees (first instalment)", hint: "See the fees page or ask the Accounts office.",
    details: ["Pay the first instalment of your Year 1 fees.", "Keep the receipt; the Accounts office ticks this when the payment is received."],
    due: "2026-12-31", done: false, by: "office", group: "everyone",
  },
  {
    id: "t12", courseId: "mel-onboarding", title: "Make your KBU folder in Google Drive", hint: "Your reflections and drafts will live here.",
    details: ["In your KBU Google Drive, make a folder named \"MEL – your name\".", "On Orientation Day 1 you will write your first reflection journal entry as a new document in this folder."],
    due: "2027-01-20", done: false, by: "student", group: "everyone",
  },
  {
    id: "t13", courseId: "mel-onboarding", title: "Share your class times with family and colleagues", hint: "So your evenings online are protected.",
    details: ["Online classes are in the evening (India time). Tell the people you live and work with when you will be in class.", "Plan a quiet, comfortable place to join from."],
    due: "2027-01-25", done: false, by: "student", group: "everyone",
  },
];

// Orientation follows the 2026 plan (6 days); the 2027 days and times here are SAMPLE.
export const events: CalendarEvent[] = [
  { id: "o1", courseId: "mel-onboarding", title: "Orientation Day 1: Welcome · Who are you as a teacher?", when: "2027-01-27T18:00:00+05:30", where: "Online (Zoom) · 90 min" },
  { id: "o2", courseId: "mel-onboarding", title: "Orientation Day 2: Introduction to MEL · What do you hope to learn?", when: "2027-01-28T18:00:00+05:30", where: "Online (Zoom) · 90 min" },
  { id: "o3", courseId: "mel-onboarding", title: "Orientation Day 3: Expectations, strengths and moving forward", when: "2027-01-29T10:30:00+05:30", where: "In person at KBU · 2 hours" },
  { id: "o4", courseId: "mel-onboarding", title: "Orientation Day 4: Read and discuss an article · Portfolios", when: "2027-02-02T18:00:00+05:30", where: "Online (Zoom) · 90 min" },
  { id: "o5", courseId: "mel-onboarding", title: "Orientation Day 5: How to succeed · Reading, writing, AI", when: "2027-02-04T18:00:00+05:30", where: "Online (Zoom) · 90 min" },
  { id: "o6", courseId: "mel-onboarding", title: "Orientation Day 6: Building a cohort · Work/life balance", when: "2027-02-05T10:30:00+05:30", where: "In person at KBU · 2 hours" },
  { id: "e1", courseId: "course-1", title: "Term 1 begins · Course 1 starts", when: "2027-02-08T18:00:00+05:30", where: "Context of Education" },
];

export function courseById(id: string): Course | undefined {
  return courses.find((c) => c.id === id);
}

/** Tasks that apply to this student (everyone + their groups). */
export function myTasks(s: Student = student): Task[] {
  return tasks.filter((t) => t.group === "everyone" || s.groups.includes(t.group)).sort((a, b) => a.due.localeCompare(b.due));
}
