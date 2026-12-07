// The shapes of KBU Canvas data. Everything a programme can differ in (its words,
// its terms, its onboarding groups) lives in data, so a new KBU programme is added
// as data, not as new screens.

export type Programme = {
  id: string;
  code: string; // "MEL"
  name: string; // "Master of Arts (M.A.) in Educational Leadership"
  years: number;
  termsPerYear: number;
  weeksPerTerm: number;
  creditsTotal: number; // KBU credits
  ugcCreditsTotal: number;
  words: {
    term: string; // "Term"
    teachingAssistant: string; // "Teaching Assistant" (TA)
  };
};

export type Term = {
  id: string;
  label: string; // "2027 · Term 1"
  starts: string; // ISO date
  ends: string;
  optional?: boolean; // J Term and End Term are optional
};

export type CourseKind = "onboarding" | "credit" | "wil" | "resource";
export type CourseStatus = "current" | "upcoming" | "past";

export type Course = {
  id: string;
  code: string; // "MEL 501"
  title: string;
  kind: CourseKind;
  status: CourseStatus;
  termLabel: string; // "2027 · Term 1", "Ongoing", "Year 1"
  credits?: number;
  opens?: string; // ISO date, for upcoming courses
  starts?: string; // ISO date (a Monday): first week of the course; session dates count from here
  content?: string; // id of its outline in lib/mock/courseContent.ts (shared by batches taking the same course)
  faculty?: string[]; // Course Faculty names, as in KBU's 2027 plan or the syllabus (TA names come later)
  palette: number; // which KBU colour band the course card uses
  confirm?: string; // id in lib/toConfirm.ts when something about it is a placeholder
};

export type StudentGroup = "everyone" | "scholarship" | "international";

/** Who marks a task done: the student, or the KBU office after checking. */
export type TickedBy = "student" | "office";

export type Task = {
  id: string;
  courseId: string;
  title: string;
  hint: string; // one line: what to do
  details: string[]; // the full steps, shown under Task details
  due: string; // ISO date
  done: boolean; // done in the data (for office tasks: the office has ticked it)
  by: TickedBy;
  group: StudentGroup;
  season: "onboarding" | "course"; // onboarding tasks make up Your Checklist
  confirm?: string; // id in lib/toConfirm.ts
};

export type CalendarEvent = {
  id: string;
  courseId?: string;
  title: string;
  when: string; // ISO date-time (India time)
  where: string;
  confirm?: string; // id in lib/toConfirm.ts
};

export type StudentId = "b2" | "b1";

export type Student = {
  id: StudentId;
  name: string;
  programmeId: string;
  cohort: string; // "2027" (intake year)
  batch: string; // "Batch 2": KBU's word for a cohort
  year: number;
  groups: StudentGroup[];
};

/** What the dashboard banner highlights (a countdown, or where the student is now). */
export type Highlight = { value: string; label: string; sub: string; confirm?: string };

/** Everything the prototype shows for one student. */
export type StudentData = {
  student: Student;
  courses: Course[];
  tasks: Task[];
  events: CalendarEvent[];
  highlight: Highlight;
  onboardingId: string; // the student's onboarding course (Your Checklist lives there)
};
