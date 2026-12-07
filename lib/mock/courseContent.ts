// Course outlines: what a course is about, its sessions, assessed work and teaching team.
// An outline is shared by every batch that takes the course; dates come from the course's
// `starts` (lib/mock/data.ts). ALL of this is placeholder content, flagged "To confirm".
import type { Course } from "../types";
import { SAMPLE_TODAY } from "./data";

export type Mode = "online" | "in-person";

export type Reading = {
  title: string;
  source: string; // author / publisher, year
  kind: "Policy" | "Report" | "Book chapter" | "Essay" | "Data" | "Website";
  minutes: number; // about how long it takes
};

export type SessionPlan = {
  n: number;
  week: number; // 1–6
  day: 0 | 3 | 5; // days after the week's Monday: Mon, Thu, Sat
  mode: Mode;
  title: string;
  question: string; // the question the session explores
  before: { readings: Reading[]; tasks: string[] };
  inClass: string[];
  after: string; // journal prompt
};

export type Assignment = {
  id: string;
  title: string;
  weight: number; // % of the course grade (0 = not counted)
  dueWeek: number; // due on the Sunday at the end of this week
  dueOffset?: number; // or: due this many days after the course starts
  what: string;
  length?: string;
  handIn?: false; // false = nothing to upload (e.g. participation)
  graded?: "percent" | "complete"; // default percent
  criteria?: string[]; // what the teaching team looks for
};

export type TeamMember = {
  role: "Course Faculty" | "Teaching Assistant (TA)" | "Visiting Resource Person";
  initials: string;
  about: string;
  officeHours: string;
  helpsWith: string[];
};

export type Outline = {
  id: string;
  requirement: string;
  credits: { kbu: number; ugc: number };
  description: string;
  outcomes: string[];
  themes: { from: number; to: number; title: string; text: string }[];
  meets: string;
  sessions: SessionPlan[];
  assignments: Assignment[];
  policies: { title: string; text: string }[];
  team: TeamMember[];
  syllabusUpdated: string; // ISO date
};

const TEAM: TeamMember[] = [
  {
    role: "Course Faculty",
    initials: "CF",
    about: "Leads the course: designs the sessions, teaches the classes and grades the final paper.",
    officeHours: "Saturdays, 11:00 am – 12:00 noon, online (book a 15-minute slot)",
    helpsWith: ["Course ideas and readings", "Your final paper", "Feedback on your grades"],
  },
  {
    role: "Teaching Assistant (TA)",
    initials: "TA",
    about: "Your first point of contact: runs small-group discussions, reads your journal and answers questions about the course.",
    officeHours: "Wednesdays, 7:00 – 8:00 pm, online (drop in)",
    helpsWith: ["Questions about assignments and deadlines", "Your reflection journal", "Zoom, Google Drive and Canvas"],
  },
  {
    role: "Visiting Resource Person",
    initials: "VR",
    about: "A practitioner who joins for one or two sessions to share real experience from schools in the region.",
    officeHours: "No office hours: questions go through the TA",
    helpsWith: ["Practice in schools", "Field examples"],
  },
];

const POLICIES = [
  { title: "Attendance", text: "Come to every session. If you can't, tell the TA before the class and watch the recording; more than two missed sessions affects your participation mark." },
  { title: "Late work", text: "Ask the TA for more time before the due date. Work that is late without agreement loses marks." },
  { title: "Using AI", text: "You may use AI tools to explore ideas and check your writing, if you say how you used them. The thinking and the words you hand in must be your own." },
  { title: "Academic integrity", text: "Name the sources you use. Copying someone else's work, or handing in the same work for two courses, is not allowed." },
];

const nep = (part: string, minutes: number): Reading => ({ title: `National Education Policy 2020: ${part}`, source: "Ministry of Education, Government of India, 2020", kind: "Policy", minutes });

const CONTEXT: Outline = {
  id: "context-of-education",
  requirement: "Year 1 core course · Foundations",
  credits: { kbu: 6, ugc: 6.8 },
  description:
    "Every school sits inside a place, a country and a world. This course looks at education from your own classroom outwards: the families and languages of your community, Sikkim's schools, India's education policies, and the global goals that shape them. You will map your own school's context and write about how one policy reaches, or fails to reach, your students.",
  outcomes: [
    "Describe the context of your own school: its community, languages and resources.",
    "Explain the main ideas of India's education policies (RTE Act 2009, NEP 2020) and what they ask of schools.",
    "Compare local, national and global ideas of what education is for.",
    "Use evidence (data, reports, your own observations) to make a case.",
    "Take a considered position as a leader on one issue in your context.",
  ],
  themes: [
    { from: 1, to: 2, title: "Local", text: "Your school, its community, languages and families; Sikkim's schools." },
    { from: 3, to: 4, title: "National", text: "India's education story, NEP 2020, the Right to Education, learning outcomes." },
    { from: 5, to: 6, title: "Global", text: "Education as a global goal, futures of education, and Himalayan traditions of learning." },
  ],
  meets: "Mondays and Thursdays, 6:00 – 7:30 pm, online (Zoom) · one in-person studio day at KBU",
  syllabusUpdated: "2026-11-20",
  sessions: [
    {
      n: 1, week: 1, day: 0, mode: "online",
      title: "Where we teach",
      question: "What lies outside the school gate that shapes learning inside it?",
      before: { readings: [{ title: "What Is Worth Teaching? (selected chapter)", source: "Krishna Kumar, 1992", kind: "Book chapter", minutes: 40 }], tasks: ["Bring the drawing of your classroom from orientation Day 1."] },
      inClass: ["Share your drawing in pairs: what does it show, and what does it leave out?", "Begin a context map of your school: people, places, languages, resources."],
      after: "Name three things outside your school that shape what happens in your classroom. Which one surprised you?",
    },
    {
      n: 2, week: 1, day: 3, mode: "online",
      title: "Sikkim's schools, then and now",
      question: "How did schooling in Sikkim come to look the way it does today?",
      before: { readings: [{ title: "UDISE+ school report card for your district", source: "Ministry of Education, latest year", kind: "Data", minutes: 30 }], tasks: ["Note three numbers about your district's schools that you didn't know."] },
      inClass: ["A short history of schooling in Sikkim, from monastic schools to today.", "Small groups: what do the numbers say, and what do they miss?"],
      after: "Which number about your district matters most for your students, and why?",
    },
    {
      n: 3, week: 2, day: 0, mode: "online",
      title: "Language, home and school",
      question: "Whose language does your classroom speak?",
      before: { readings: [nep("the parts on multilingualism and the power of language", 25)], tasks: ["List the languages your students speak at home."] },
      inClass: ["Language portraits: the languages in your own life.", "Discuss: mother tongue, Nepali, English and Hindi in Sikkim's classrooms."],
      after: "Describe one moment when a student's home language helped, or got in the way of, their learning.",
    },
    {
      n: 4, week: 2, day: 3, mode: "online",
      title: "Families and communities as partners",
      question: "What do families expect from school, and what can they offer?",
      before: { readings: [{ title: "Annual Status of Education Report (ASER): national findings", source: "ASER Centre / Pratham, latest report", kind: "Report", minutes: 35 }], tasks: ["Talk to one parent or guardian about what they hope school gives their child."] },
      inClass: ["Share what parents said: patterns and surprises.", "Studio prep: plan what to bring to Saturday's in-person day."],
      after: "What did the conversation with a parent teach you about your school?",
    },
    {
      n: 5, week: 3, day: 0, mode: "online",
      title: "India's education story: from Kothari to NEP 2020",
      question: "What has India asked of its schools, and what has changed?",
      before: { readings: [nep("Introduction and Part I (school education), overview", 45)], tasks: ["Choose one NEP 2020 recommendation that matters for your school."] },
      inClass: ["Timeline: India's education commissions and policies since 1964.", "Groups: one recommendation, three questions: who, how, by when?"],
      after: "Which NEP 2020 recommendation would change your school most? What would get in the way?",
    },
    {
      n: 6, week: 3, day: 5, mode: "in-person",
      title: "Studio day: policy in my classroom",
      question: "What does a national policy look like on a Monday morning in your school?",
      before: { readings: [], tasks: ["Bring your context map (printed or on your laptop).", "Bring your notes from Sessions 1–5."] },
      inClass: ["Gallery walk of everyone's context maps.", "Studio: trace one policy from Delhi to your classroom.", "Peer feedback on your context map before you hand it in."],
      after: "What did you see in someone else's map that you want to add to yours?",
    },
    {
      n: 7, week: 4, day: 0, mode: "online",
      title: "The Right to Education: access, equity, inclusion",
      question: "Is every child in your area in school, and learning?",
      before: {
        readings: [
          { title: "The Right of Children to Free and Compulsory Education Act, 2009 (summary)", source: "Government of India, 2009", kind: "Policy", minutes: 20 },
          { title: "An Uncertain Glory: India and its Contradictions (chapter on education)", source: "Jean Drèze and Amartya Sen, 2013", kind: "Book chapter", minutes: 45 },
        ],
        tasks: [],
      },
      inClass: ["Case discussion: a child who stopped coming to school.", "Who is missing from your classroom, and why?"],
      after: "Who is not in your classroom who should be? What could a school leader do?",
    },
    {
      n: 8, week: 4, day: 3, mode: "online",
      title: "Learning outcomes and foundational literacy",
      question: "Are children learning what school promises?",
      before: { readings: [{ title: "NIPUN Bharat: guidelines (overview)", source: "Ministry of Education, 2021", kind: "Policy", minutes: 30 }], tasks: ["Look at one piece of work by a student who is struggling (no names)."] },
      inClass: ["What reading and numeracy data tell us, and what they don't.", "Protocol: looking together at student work."],
      after: "What does one student's work tell you that a test score can't?",
    },
    {
      n: 9, week: 5, day: 0, mode: "online",
      title: "Education as a global goal",
      question: "What does the world agree education is for?",
      before: { readings: [{ title: "Sustainable Development Goal 4: targets", source: "United Nations, 2015", kind: "Website", minutes: 15 }], tasks: ["Pick the SDG 4 target closest to your school's work."] },
      inClass: ["Local, national, global: one issue at three levels.", "Debate: can one goal fit every country?"],
      after: "How does your SDG 4 target look from your school? What is missing from it?",
    },
    {
      n: 10, week: 5, day: 3, mode: "online",
      title: "Futures of education",
      question: "What should schools be for in 2050?",
      before: { readings: [{ title: "Reimagining our futures together: A new social contract for education (chapter 1)", source: "UNESCO, 2021", kind: "Report", minutes: 40 }], tasks: [] },
      inClass: ["Visiting Resource Person: a school leader from the region on change in practice.", "Futures workshop: your school in 25 years."],
      after: "Write a letter from your school in 2050 to you today.",
    },
    {
      n: 11, week: 6, day: 0, mode: "online",
      title: "Himalayan traditions of learning",
      question: "What can older traditions of learning teach schools today?",
      before: { readings: [{ title: "My School", source: "Rabindranath Tagore, 1917", kind: "Essay", minutes: 25 }], tasks: ["Think of a teacher, elder or lama who taught you something important outside school."] },
      inClass: ["Tagore, Gandhi's Nai Talim and Buddhist traditions of teaching: what they share.", "Discussion: karuṇā and prajñā in a school day."],
      after: "What did the teacher you thought of do that schools could learn from?",
    },
    {
      n: 12, week: 6, day: 3, mode: "online",
      title: "Your leadership stance",
      question: "Where do you stand, and what will you do?",
      before: { readings: [], tasks: ["Bring the draft of your context paper.", "Read back through your journal entries for this course."] },
      inClass: ["Two-minute stances: each student shares their position.", "Peer feedback on paper drafts.", "Looking back: what changed in how you see your school?"],
      after: "Look back at your first entry. What do you see differently now?",
    },
  ],
  assignments: [
    { id: "journal", title: "Reflection journal", weight: 20, dueWeek: 6, handIn: false, what: "A short entry after each session, in your KBU journal. The TA reads it at the end of Weeks 3 and 6.", length: "150–300 words an entry" },
    { id: "participation", title: "Participation", weight: 15, dueWeek: 6, handIn: false, what: "Taking part in sessions, small groups and the studio day: listening, asking and building on others' ideas." },
    { id: "context-map", title: "School context map", weight: 25, dueWeek: 3, criteria: ["Shows people, places, languages and resources", "The note explains what the map shows and leaves out", "Uses what you learned in Sessions 1–5"], what: "A map of your school's context (people, places, languages, resources) with a short note on what it shows.", length: "Map + 800 words" },
    { id: "context-paper", title: "Context paper: one policy, three levels", weight: 40, dueWeek: 6, criteria: ["Traces the policy clearly at all three levels", "Uses evidence: data, readings and your own observations", "Takes a clear position as a leader, and tests it", "Names every source"], what: "Follow one policy or goal from the global and national level to your own classroom, and take a position as a leader.", length: "2,500 words" },
  ],
  policies: POLICIES,
  team: TEAM,
};

const END_TERM: Outline = {
  id: "end-term",
  requirement: "Optional · no credits",
  credits: { kbu: 0, ugc: 0 },
  description:
    "Four quiet weeks at the end of Year 1 to read, reflect and get your portfolio ready. Choose a reading from the End Term list, meet in a reading circle, and talk through your portfolio with the teaching team before Year 2.",
  outcomes: ["Read one text closely and connect it to your practice.", "Write honestly about what Year 1 changed in your teaching or leading.", "Prepare your portfolio for Year 2."],
  themes: [
    { from: 1, to: 2, title: "Read", text: "Look back at Year 1 and choose your reading." },
    { from: 3, to: 3, title: "Reflect", text: "Write your reflection and talk through your portfolio." },
    { from: 4, to: 4, title: "Look ahead", text: "Close Year 1 together and plan for Year 2." },
  ],
  meets: "Thursdays, 6:00 – 7:30 pm, online (Zoom)",
  syllabusUpdated: "2026-11-15",
  sessions: [
    {
      n: 1, week: 1, day: 3, mode: "online",
      title: "Opening circle: what did Year 1 teach you?",
      question: "What has changed in you since orientation?",
      before: { readings: [], tasks: ["Read back through your journal entries from Courses 1–5."] },
      inClass: ["Each person brings one journal entry to read aloud.", "Introduction to the End Term reading list."],
      after: "Which entry did you choose to share, and why that one?",
    },
    {
      n: 2, week: 2, day: 3, mode: "online",
      title: "Reading circle",
      question: "What did your reading say to your own school?",
      before: { readings: [{ title: "Your chosen End Term reading", source: "From the End Term reading list", kind: "Book chapter", minutes: 90 }], tasks: ["Hand in your reading note before the circle."] },
      inClass: ["Small circles: each person shares their reading in five minutes.", "Find the links between the readings."],
      after: "One idea from someone else's reading that you want to follow up.",
    },
    {
      n: 3, week: 3, day: 3, mode: "online",
      title: "Portfolio conversations",
      question: "What does your portfolio show about your growth?",
      before: { readings: [], tasks: ["Bring a draft of your End Term reflection.", "Have your portfolio folder open."] },
      inClass: ["One-to-one conversations with the TA (15 minutes each).", "While you wait: peer feedback in pairs."],
      after: "What will you add to your portfolio before Year 2?",
    },
    {
      n: 4, week: 4, day: 3, mode: "online",
      title: "Closing: into Year 2",
      question: "What do you carry into Year 2?",
      before: { readings: [], tasks: [] },
      inClass: ["Closing circle.", "A first look at Year 2: specialisation strands and the action research thesis."],
      after: "Write a short letter to yourself to open at the start of Year 2.",
    },
  ],
  assignments: [
    { id: "reading-note", title: "Your End Term reading note", weight: 0, dueWeek: 2, dueOffset: 10, graded: "complete", what: "Half a page: which reading you chose from the list, and why it matters for your work.", length: "Half a page", criteria: ["Names the reading", "Says why you chose it"] },
    { id: "reflection", title: "End Term reflection", weight: 0, dueWeek: 3, graded: "complete", what: "One page: what has Year 1 changed in how you teach or lead? Use examples from your journal.", length: "1 page", criteria: ["Honest and specific", "Uses at least two journal entries", "Says what you will do next"] },
  ],
  policies: POLICIES,
  team: TEAM,
};

const OUTLINES: Record<string, Outline> = { [CONTEXT.id]: CONTEXT, [END_TERM.id]: END_TERM };

/* -------- each batch's run of a course -------- */

/** What a batch's run changes from the standard outline (the teaching team edits this per run). */
export type RunChanges = {
  note: string; // shown to students: what is different this time
  sessions?: Record<number, Partial<SessionPlan>>;
  assignments?: Record<string, Partial<Assignment>>;
};

export type Result = {
  file?: { name: string; at: string }; // what the student handed in
  score?: number; // percent
  complete?: boolean;
  feedback?: string;
  by?: TeamMember["role"];
  returned?: string; // ISO date the grade came back
};

type Run = { changes?: RunChanges; results?: Record<string, Result> };

// Keyed by the course id in lib/mock/data.ts (one id = one batch's run).
const RUNS: Record<string, Run> = {
  // Batch 2 takes Course 1 after Batch 1: the team changed a few things.
  "course-1": {
    changes: {
      note: "Changed for Batch 2 after Batch 1's feedback: more weight on the school context map, a new task in Session 2, and Batch 1 students join Session 10.",
      sessions: {
        2: { before: { readings: [{ title: "UDISE+ school report card for your district", source: "Ministry of Education, latest year", kind: "Data", minutes: 30 }], tasks: ["Note three numbers about your district's schools that you didn't know.", "Ask a senior colleague how schools in your area have changed in 20 years."] } },
        10: { inClass: ["Panel: two Batch 1 students share how the futures workshop changed their school's plans.", "Futures workshop: your school in 25 years."] },
      },
      assignments: {
        "context-map": { weight: 30, length: "Map + 600 words" },
        "context-paper": { weight: 35 },
      },
    },
  },
  "b1-course-1": {
    results: {
      journal: { score: 88, by: "Teaching Assistant (TA)", returned: "2026-07-03", feedback: "Your entries grew deeper over the six weeks; the one on language at home was especially honest. Keep ending each entry with what you will try next." },
      participation: { score: 90, by: "Course Faculty", returned: "2026-07-03", feedback: "You listened well and often built on others' ideas. In the studio day your questions moved the group forward." },
      "context-map": { file: { name: "school-context-map.pdf", at: "2026-06-07T20:41:00+05:30" }, score: 82, by: "Teaching Assistant (TA)", returned: "2026-06-12", feedback: "A clear, rich map of your school's world. The note could say more about what the map leaves out: who is missing from it?" },
      "context-paper": { file: { name: "context-paper-final.docx", at: "2026-06-28T22:15:00+05:30" }, score: 78, by: "Course Faculty", returned: "2026-07-10", feedback: "A thoughtful trace of NEP 2020's language recommendations into your own classroom, and your stance is clear. Next time, test your position against one strong counter-argument." },
    },
  },
  "b1-endterm": { results: {} },
};

/** Teaching team placeholders for any course (also for courses with no outline yet). */
export const DEFAULT_TEAM = TEAM;

export type RunOutline = Outline & { changes?: RunChanges; changedSessions: number[]; changedAssignments: string[] };

/** The course's outline as this batch's run has it: the standard outline plus the run's changes. */
export function outlineFor(course: Course): RunOutline | undefined {
  const base = course.content ? OUTLINES[course.content] : undefined;
  if (!base) return undefined;
  const ch = RUNS[course.id]?.changes;
  if (!ch) return { ...base, changedSessions: [], changedAssignments: [] };
  return {
    ...base,
    sessions: base.sessions.map((s) => (ch.sessions?.[s.n] ? { ...s, ...ch.sessions[s.n] } : s)),
    assignments: base.assignments.map((a) => (ch.assignments?.[a.id] ? { ...a, ...ch.assignments[a.id] } : a)),
    changes: ch,
    changedSessions: Object.keys(ch.sessions ?? {}).map(Number),
    changedAssignments: Object.keys(ch.assignments ?? {}),
  };
}

/** The student's hand-ins and grades for this run (sample data; per student once there is a database). */
export function resultsFor(course: Course): Record<string, Result> {
  return RUNS[course.id]?.results ?? {};
}

/* -------- dates -------- */

function addDays(isoDate: string, days: number): string {
  const d = new Date(isoDate.slice(0, 10) + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export type DatedSession = SessionPlan & { when: string; ends: string; state: "done" | "next" | "later" };
export type DatedAssignment = Assignment & { due: string; state: "done" | "open" };

/** Sessions with their real dates for this course, and where the student is (done / next / later). */
export function sessionsFor(course: Course, outline: Outline, today = SAMPLE_TODAY): DatedSession[] {
  const start = course.starts ?? "2027-01-04";
  let nextGiven = false;
  return outline.sessions.map((s) => {
    const day = addDays(start, (s.week - 1) * 7 + s.day);
    const [from, to] = s.mode === "in-person" ? ["10:30", "13:30"] : ["18:00", "19:30"];
    const when = `${day}T${from}:00+05:30`;
    const ends = `${day}T${to}:00+05:30`;
    let state: DatedSession["state"] = "later";
    if (Date.parse(ends) < Date.parse(today)) state = "done";
    else if (!nextGiven) {
      state = "next";
      nextGiven = true;
    }
    return { ...s, when, ends, state };
  });
}

export function assignmentsFor(course: Course, outline: Outline, today = SAMPLE_TODAY): DatedAssignment[] {
  const start = course.starts ?? "2027-01-04";
  return outline.assignments
    .map((a) => {
      const due = `${addDays(start, a.dueOffset ?? a.dueWeek * 7 - 1)}T23:59:00+05:30`;
      return { ...a, due, state: (Date.parse(due) < Date.parse(today) ? "done" : "open") as DatedAssignment["state"] };
    })
    .sort((a, b) => a.due.localeCompare(b.due));
}

export function weekRange(course: Course, week: number): { from: string; to: string } {
  const start = course.starts ?? "2027-01-04";
  return { from: addDays(start, (week - 1) * 7), to: addDays(start, (week - 1) * 7 + 6) };
}
