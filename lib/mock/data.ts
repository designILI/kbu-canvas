// SAMPLE DATA for the prototype. Not real KBU courses, dates, people or rules.
// Programme facts (2 years, 6 six-week terms a year, 72 credits) are from kbu.edu.in/programs;
// course names, task lists and dates are made up and marked "Sample" on screen.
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

export const terms: Term[] = [
  { id: "2027-t1", label: "2027 · Term 1", starts: "2027-01-04", ends: "2027-02-12" },
  { id: "2027-t2", label: "2027 · Term 2", starts: "2027-02-22", ends: "2027-04-02" },
];

export const student: Student = {
  name: "Sample Student",
  programmeId: "mel",
  cohort: "2027",
  year: 1,
  groups: ["everyone"],
};

export const courses: Course[] = [
  { id: "mel-onboarding", code: "MEL Onboarding", title: "MEL Onboarding 2027", kind: "onboarding", status: "current", termLabel: "Ongoing", palette: 0 },
  { id: "kbu-library", code: "KBU Library", title: "Library and Research Skills", kind: "resource", status: "current", termLabel: "Ongoing", palette: 3 },
  { id: "mel-501", code: "MEL 501", title: "Foundations of Educational Leadership", kind: "credit", status: "upcoming", termLabel: "2027 · Term 1", credits: 6, opens: "2027-01-04", palette: 1 },
  { id: "mel-502", code: "MEL 502", title: "Learning, Culture and Pedagogy", kind: "credit", status: "upcoming", termLabel: "2027 · Term 1", credits: 6, opens: "2027-01-04", palette: 2 },
  { id: "mel-520", code: "MEL 520", title: "Reading Seminar I", kind: "credit", status: "upcoming", termLabel: "2027 · Term 1", credits: 2, opens: "2027-01-04", palette: 4 },
  { id: "mel-590", code: "MEL 590", title: "Work-Integrated Learning I", kind: "wil", status: "upcoming", termLabel: "Year 1", credits: 6, opens: "2027-01-04", palette: 5 },
];

export const tasks: Task[] = [
  { id: "t1", courseId: "mel-onboarding", title: "Accept your offer", hint: "Sign and return your offer letter.", due: "2026-11-20", done: true, group: "everyone" },
  { id: "t2", courseId: "mel-onboarding", title: "Activate your KBU email", hint: "All university messages go to this address.", due: "2026-11-30", done: true, group: "everyone" },
  { id: "t3", courseId: "mel-onboarding", title: "Complete the pre-arrival survey", hint: "Ten minutes: your work, your goals, your schedule.", due: "2026-12-05", done: false, group: "everyone" },
  { id: "t4", courseId: "mel-onboarding", title: "Upload your degree certificates and marksheets", hint: "Bachelor's degree, Class 10 and Class 12, as PDF.", due: "2026-12-12", done: false, group: "everyone" },
  { id: "t5", courseId: "mel-onboarding", title: "Create your ABC ID", hint: "Academic Bank of Credits, so your credits are recorded.", due: "2026-12-15", done: false, group: "everyone" },
  { id: "t6", courseId: "mel-onboarding", title: "Send a photo for your KBU ID card", hint: "Plain background, face clearly visible.", due: "2026-12-18", done: false, group: "everyone" },
  { id: "t7", courseId: "mel-onboarding", title: "Check your technology", hint: "Laptop, internet and a test session on KBU Canvas.", due: "2026-12-20", done: false, group: "everyone" },
  { id: "t8", courseId: "mel-onboarding", title: "Sign your scholarship agreement", hint: "Only for scholarship holders.", due: "2026-12-22", done: false, group: "scholarship" },
  { id: "t9", courseId: "mel-onboarding", title: "Read the Student Handbook", hint: "Policies, academic integrity and support.", due: "2026-12-24", done: false, group: "everyone" },
  { id: "t10", courseId: "mel-590", title: "Name your workplace and supervisor", hint: "For Work-Integrated Learning credit.", due: "2026-12-28", done: false, group: "everyone" },
  { id: "t11", courseId: "mel-onboarding", title: "Pay Year 1 fees (first instalment)", hint: "See the fees page or ask the Accounts office.", due: "2026-12-31", done: false, group: "everyone" },
];

export const events: CalendarEvent[] = [
  { id: "e1", courseId: "mel-onboarding", title: "Online welcome session", when: "2026-12-12T16:00:00+05:30", where: "Online" },
  { id: "e2", courseId: "mel-onboarding", title: "Meet your cohort (online)", when: "2026-12-19T16:00:00+05:30", where: "Online" },
  { id: "e3", courseId: "mel-onboarding", title: "Orientation days begin", when: "2027-01-02T09:30:00+05:30", where: "Taktse Estate, Pangthang" },
  { id: "e4", title: "Term 1 begins", when: "2027-01-04T09:00:00+05:30", where: "All MEL courses" },
];

export function courseById(id: string): Course | undefined {
  return courses.find((c) => c.id === id);
}

/** Tasks that apply to this student (everyone + their groups). */
export function myTasks(s: Student = student): Task[] {
  return tasks.filter((t) => t.group === "everyone" || s.groups.includes(t.group)).sort((a, b) => a.due.localeCompare(b.due));
}
