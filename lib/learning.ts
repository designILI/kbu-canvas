"use client";
// "More learning at KBU" on the Courses page: workshops, professional development, integrated learning programmes and
// independent courses people can join, many for credit. The list is in this file for now (all placeholders, flagged
// "To confirm": lib/toConfirm.ts "learning-catalogue"). "I'm interested" is saved per person: prototype on this
// device, live in learning_interests (0012); the programme office sees who is interested.
import { useSyncExternalStore } from "react";
import { db } from "./supabase/client";

export type OfferingKind = "workshop" | "pd" | "integrated" | "independent";
export const KIND_LABEL: Record<OfferingKind, string> = {
  workshop: "Workshop",
  pd: "Professional development",
  integrated: "Integrated learning",
  independent: "Independent course",
};
export const KIND_PLURAL: Record<OfferingKind, string> = {
  workshop: "Workshops",
  pd: "Professional development",
  integrated: "Integrated learning",
  independent: "Independent courses",
};

export type Offering = {
  id: string; // lowercase letters, digits and dashes (saved with each "I'm interested")
  kind: OfferingKind;
  title: string;
  about: string; // one or two lines
  when: string; // as people would say it
  starts: string; // ISO date, for sorting and "Starts in …"
  where: "Online" | "In person at KBU" | "Online and in person" | "In schools" | "Self-paced online";
  length: string; // "2 days", "6 Saturdays"
  credits: number; // 0 = certificate only
  who: string; // who can join
  leads?: string;
};

export const OFFERINGS: Offering[] = [
  {
    id: "ws-reflective-writing",
    kind: "workshop",
    title: "Writing to Reflect: Keeping a Practice Journal",
    about: "Simple ways to write about your teaching each week, and turn those notes into evidence for your portfolio.",
    when: "16–17 January 2027",
    starts: "2027-01-16",
    where: "Online",
    length: "2 evenings",
    credits: 1,
    who: "MEL students and alumni",
  },
  {
    id: "ws-ai-classroom",
    kind: "workshop",
    title: "AI in the Classroom, Carefully",
    about: "What AI tools can and can't do for planning and feedback, with a clear school policy you can adapt.",
    when: "20 February 2027",
    starts: "2027-02-20",
    where: "In person at KBU",
    length: "1 day",
    credits: 1,
    who: "Teachers and school leaders",
  },
  {
    id: "pd-coaching-circle",
    kind: "pd",
    title: "Instructional Coaching Circle",
    about: "Meet monthly with other school leaders to practise observing lessons and giving useful feedback.",
    when: "Monthly, March – August 2027",
    starts: "2027-03-06",
    where: "Online",
    length: "6 sessions",
    credits: 2,
    who: "Heads of school, coordinators, senior teachers",
  },
  {
    id: "pd-plc",
    kind: "pd",
    title: "Leading a Professional Learning Community",
    about: "Set up and run a group of teachers who study student work together and try new approaches.",
    when: "3 Saturdays in April 2027",
    starts: "2027-04-03",
    where: "In person at KBU",
    length: "3 Saturdays",
    credits: 1,
    who: "Teachers and school leaders",
  },
  {
    id: "il-school-visits",
    kind: "integrated",
    title: "Learning from Sikkim's Schools: School Visit Programme",
    about: "Visit schools across Sikkim with your cohort, observe, interview leaders, and write a short case.",
    when: "Term 3 break, June 2027",
    starts: "2027-06-28",
    where: "In schools",
    length: "1 week",
    credits: 2,
    who: "MEL students",
  },
  {
    id: "il-leadership-lab",
    kind: "integrated",
    title: "Leadership Project Lab",
    about: "A year-long space to plan, try and reflect on a change in your own school, with a mentor.",
    when: "February – November 2027",
    starts: "2027-02-13",
    where: "Online and in person",
    length: "Whole year",
    credits: 3,
    who: "MEL Batch 1 (Year 2)",
  },
  {
    id: "ind-buddhist-education",
    kind: "independent",
    title: "Buddhist Thought and Education",
    about: "Mindfulness, compassion and the purpose of education, read alongside today's schools.",
    when: "Starts any time from January 2027",
    starts: "2027-01-11",
    where: "Self-paced online",
    length: "About 8 weeks",
    credits: 2,
    who: "Anyone with a KBU account",
  },
  {
    id: "ind-data-foundations",
    kind: "independent",
    title: "Using Data in School: Foundations",
    about: "Read simple school data, ask good questions about it, and plan one small change.",
    when: "Starts any time from March 2027",
    starts: "2027-03-01",
    where: "Self-paced online",
    length: "About 4 weeks",
    credits: 0,
    who: "Anyone with a KBU account",
  },
];

/* ---------------- "I'm interested" ---------------- */

const KEY = "kbu.canvas.interests.v1";
const listeners = new Set<() => void>();
let marks: string[] = [];
let loaded = false;
let live = false;
let me = "";
const EMPTY: string[] = [];
const notify = () => listeners.forEach((fn) => fn());

function read(): string[] {
  if (!live && !loaded) {
    loaded = true;
    try {
      marks = JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[];
    } catch {
      /* blocked */
    }
  }
  return marks;
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

let started = "";
/** With the database: load this person's marks (called by the Courses page once it knows who is signed in). */
export function startLiveInterests(userId: string) {
  if (started === userId) return;
  started = userId;
  live = true;
  me = userId;
  void db()
    .from("learning_interests")
    .select("offering_id")
    .then(({ data }) => {
      marks = (data ?? []).map((r) => r.offering_id as string);
      notify();
    });
}

export function useInterests(): string[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

/** Mark or unmark. Resolves to an error message, or null. */
export async function setInterest(id: string, on: boolean): Promise<string | null> {
  const before = marks;
  marks = on ? [...new Set([...marks, id])] : marks.filter((x) => x !== id);
  notify();
  if (!live) {
    try {
      localStorage.setItem(KEY, JSON.stringify(marks));
    } catch {
      /* blocked */
    }
    return null;
  }
  const q = on
    ? db().from("learning_interests").upsert({ user_id: me, offering_id: id }, { onConflict: "user_id,offering_id" })
    : db().from("learning_interests").delete().eq("user_id", me).eq("offering_id", id);
  const { error } = await q;
  if (error) {
    marks = before;
    notify();
    return error.message.includes("learning_interests") ? "This needs the latest database update (setup.sql)." : "Couldn't save. Please try again.";
  }
  return null;
}

export type InterestRow = { offering: string; name: string; email: string; when: string };
/** For the programme office: who is interested in what. null = not allowed or not set up. */
export async function loadInterestList(): Promise<InterestRow[] | null> {
  const { data, error } = await db().rpc("learning_interest_list");
  if (error) return null;
  return (data as { offering_id: string; full_name: string; email: string; created_at: string }[]).map((r) => ({
    offering: r.offering_id,
    name: r.full_name,
    email: r.email,
    when: r.created_at,
  }));
}
