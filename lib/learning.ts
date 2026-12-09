"use client";
// "More learning at KBU" on the Courses page: workshops, professional development, integrated learning programmes and
// independent courses people can join, many for credit. The programme office keeps the list on Courses → Manage
// (learning_offerings, 0013; prototype: on this device, starting from the sample list). "I'm interested" is saved per
// person (learning_interests, 0012); the programme office sees who is interested.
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

export type OfferingStatus = "draft" | "open" | "closed";
export const STATUS_LABEL: Record<OfferingStatus, string> = {
  draft: "Draft · only the office sees it",
  open: "Open · people can say they're interested",
  closed: "Closed · shown, not taking names",
};

export type Offering = {
  id: string; // lowercase letters, digits and dashes (saved with each "I'm interested")
  kind: OfferingKind;
  title: string;
  about: string; // one or two lines
  when: string; // as people would say it
  starts: string; // ISO date, for sorting and "in N days"
  ends: string | null; // ISO date; hidden from students after this
  where: string; // "Online", "In person at KBU", "In schools", …
  length: string; // "2 days", "6 Saturdays"
  credits: number; // 0 = certificate only
  who: string; // who can join
  howToJoin: string;
  link: string; // sign-up form, optional
  status: OfferingStatus;
  placeholder: boolean; // details still to confirm
  onlyBatch?: "b1" | "b2" | null; // only this batch can say they're interested (0015); empty = everyone
};

export const PLACES = ["Online", "In person at KBU", "Online and in person", "In schools", "Self-paced online"];

const S = (o: Omit<Offering, "howToJoin" | "link" | "status" | "placeholder">): Offering => ({ ...o, howToJoin: "", link: "", status: "open", placeholder: true });

/** The sample list the prototype starts with (the database starts with the same 8: 0013). */
export const SAMPLE_OFFERINGS: Offering[] = [
  S({ id: "ws-reflective-writing", kind: "workshop", title: "Writing to Reflect: Keeping a Practice Journal", about: "Simple ways to write about your teaching each week, and turn those notes into evidence for your portfolio.", when: "16–17 January 2027", starts: "2027-01-16", ends: "2027-01-17", where: "Online", length: "2 evenings", credits: 1, who: "MEL students and alumni" }),
  S({ id: "ws-ai-classroom", kind: "workshop", title: "AI in the Classroom, Carefully", about: "What AI tools can and can't do for planning and feedback, with a clear school policy you can adapt.", when: "20 February 2027", starts: "2027-02-20", ends: "2027-02-20", where: "In person at KBU", length: "1 day", credits: 1, who: "Teachers and school leaders" }),
  S({ id: "pd-coaching-circle", kind: "pd", title: "Instructional Coaching Circle", about: "Meet monthly with other school leaders to practise observing lessons and giving useful feedback.", when: "Monthly, March – August 2027", starts: "2027-03-06", ends: "2027-08-31", where: "Online", length: "6 sessions", credits: 2, who: "Heads of school, coordinators, senior teachers" }),
  S({ id: "pd-plc", kind: "pd", title: "Leading a Professional Learning Community", about: "Set up and run a group of teachers who study student work together and try new approaches.", when: "3 Saturdays in April 2027", starts: "2027-04-03", ends: "2027-04-24", where: "In person at KBU", length: "3 Saturdays", credits: 1, who: "Teachers and school leaders" }),
  S({ id: "il-school-visits", kind: "integrated", title: "Learning from Sikkim's Schools: School Visit Programme", about: "Visit schools across Sikkim with your cohort, observe, interview leaders, and write a short case.", when: "Term 3 break, June 2027", starts: "2027-06-28", ends: "2027-07-04", where: "In schools", length: "1 week", credits: 2, who: "MEL students" }),
  { ...S({ id: "il-leadership-lab", kind: "integrated", title: "Leadership Project Lab", about: "A year-long space to plan, try and reflect on a change in your own school, with a mentor.", when: "February – November 2027", starts: "2027-02-13", ends: "2027-11-30", where: "Online and in person", length: "Whole year", credits: 3, who: "MEL Batch 1 (Year 2)" }), onlyBatch: "b1" },
  S({ id: "ind-buddhist-education", kind: "independent", title: "Buddhist Thought and Education", about: "Mindfulness, compassion and the purpose of education, read alongside today's schools.", when: "Starts any time from January 2027", starts: "2027-01-11", ends: null, where: "Self-paced online", length: "About 8 weeks", credits: 2, who: "Anyone with a KBU account" }),
  S({ id: "ind-data-foundations", kind: "independent", title: "Using Data in School: Foundations", about: "Read simple school data, ask good questions about it, and plan one small change.", when: "Starts any time from March 2027", starts: "2027-03-01", ends: null, where: "Self-paced online", length: "About 4 weeks", credits: 0, who: "Anyone with a KBU account" }),
];

export const blankOffering = (): Offering => ({
  id: "",
  kind: "workshop",
  title: "",
  about: "",
  when: "",
  starts: "",
  ends: null,
  where: "Online",
  length: "",
  credits: 1,
  who: "",
  howToJoin: "",
  link: "",
  status: "draft",
  placeholder: false,
});

/** Finished: its last day (or, with none, its first) has passed. Students no longer see it. */
export const isFinished = (o: Offering, today: string) => (o.ends ?? o.starts) < today.slice(0, 10);

/* ---------------- The list ---------------- */

const OKEY = "kbu.canvas.offerings.v1";
const oListeners = new Set<() => void>();
let offerings: Offering[] | null = null; // null = loading (live)
let oLive = false;
const oNotify = () => oListeners.forEach((fn) => fn());
function oRead(): Offering[] | null {
  if (!oLive && offerings === null) {
    try {
      const raw = localStorage.getItem(OKEY);
      offerings = raw ? (JSON.parse(raw) as Offering[]) : SAMPLE_OFFERINGS;
    } catch {
      offerings = SAMPLE_OFFERINGS;
    }
  }
  return offerings;
}
function oSubscribe(fn: () => void) {
  oListeners.add(fn);
  return () => oListeners.delete(fn);
}

type Row = {
  id: string; kind: OfferingKind; title: string; about: string; when_text: string; starts: string; ends: string | null; place: string;
  length_text: string; credits: number | string; who: string; how_to_join: string; link: string; status: OfferingStatus; placeholder: boolean;
  only_batch?: string | null;
};
const fromRow = (r: Row): Offering => ({
  id: r.id, kind: r.kind, title: r.title, about: r.about, when: r.when_text, starts: r.starts, ends: r.ends, where: r.place, length: r.length_text,
  credits: Number(r.credits), who: r.who, howToJoin: r.how_to_join, link: r.link, status: r.status, placeholder: r.placeholder,
  onlyBatch: r.only_batch === "b1" || r.only_batch === "b2" ? r.only_batch : null,
});
const toRow = (o: Offering) => ({
  id: o.id, kind: o.kind, title: o.title.trim(), about: o.about.trim(), when_text: o.when.trim(), starts: o.starts, ends: o.ends || null,
  place: o.where.trim(), length_text: o.length.trim(), credits: o.credits, who: o.who.trim(), how_to_join: o.howToJoin.trim(), link: o.link.trim(),
  status: o.status, placeholder: o.placeholder, only_batch: o.onlyBatch ?? null, updated_at: new Date().toISOString(),
});

let oStarted = false;
/** With the database: load the list (only what this person may see: drafts for the office only). */
export function startLiveOfferings() {
  oLive = true;
  if (oStarted) return;
  oStarted = true;
  void reloadOfferings();
}
async function reloadOfferings() {
  const { data, error } = await db().from("learning_offerings").select("*").order("starts");
  offerings = error ? [] : (data as Row[]).map(fromRow);
  oNotify();
}

export function useOfferings(): Offering[] | null {
  return useSyncExternalStore(oSubscribe, oRead, () => null);
}

function saveLocal(list: Offering[]) {
  offerings = list;
  oNotify();
  try {
    localStorage.setItem(OKEY, JSON.stringify(list));
  } catch {
    /* blocked */
  }
}

/** A short id from the title, e.g. "ws-writing-to-reflect-k3f9". */
function newId(o: Offering): string {
  const prefix = { workshop: "ws", pd: "pd", integrated: "il", independent: "ind" }[o.kind];
  const words = o.title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40).replace(/-$/, "");
  return `${prefix}-${words || "item"}-${Math.random().toString(36).slice(2, 6)}`;
}

/** Check an offering before saving. An error message, or null. */
export function checkOffering(o: Offering): string | null {
  if (o.title.trim().length < 3) return "Please give it a title.";
  if (!o.starts) return "Please give the first day (used to sort the list and to hide it once it's over).";
  if (o.ends && o.ends < o.starts) return "The last day can't be before the first day.";
  if (!(o.credits >= 0 && o.credits <= 20)) return "Credits: a number from 0 to 20 (0 = certificate only).";
  if (o.link.trim() && !/^https?:\/\/\S+$/i.test(o.link.trim())) return "The sign-up link should start with https://";
  if (o.about.length > 400) return "Please keep the description to about 3 lines (400 characters).";
  return null;
}

/** Add (no id yet) or change an offering. An error message, or null. */
export async function saveOffering(o: Offering): Promise<string | null> {
  const bad = checkOffering(o);
  if (bad) return bad;
  const next = { ...o, id: o.id || newId(o), ends: o.ends || null };
  if (!oLive) {
    const list = oRead() ?? [];
    saveLocal(list.some((x) => x.id === next.id) ? list.map((x) => (x.id === next.id ? next : x)) : [...list, next]);
    return null;
  }
  const { error } = await db().from("learning_offerings").upsert(toRow(next), { onConflict: "id" });
  if (error) return error.message.includes("row-level security") ? "Only the programme office can change this list." : "Couldn't save. Please check the details and try again.";
  await reloadOfferings();
  return null;
}

/** Delete an offering (and everyone's "I'm interested" for it). */
export async function deleteOffering(id: string): Promise<string | null> {
  if (!oLive) {
    saveLocal((oRead() ?? []).filter((x) => x.id !== id));
    return null;
  }
  const { error } = await db().from("learning_offerings").delete().eq("id", id);
  if (error) return "Couldn't delete it. Please try again.";
  await reloadOfferings();
  return null;
}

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
