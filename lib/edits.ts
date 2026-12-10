"use client";
// The teaching team's edits to each course run, and the grades they give.
// Prototype: kept on this device (localStorage). With the database: loaded from Supabase
// (course_edits + grades, as the access rules allow) and saved back there.
import { useMemo, useSyncExternalStore } from "react";
import type { Course } from "./types";
import { ME, applyEdits, applyGrades, outlineFor, resultsFor, type Grade, type RunEdits } from "./mock/courseContent";
import { useMyId } from "@/components/Session";
import { db } from "./supabase/client";

type Store = Record<string, RunEdits>; // key: course id (one batch's run)

const KEY = "kbu.canvas.edits.v1";
const listeners = new Set<() => void>();
let cacheRaw: string | null = null;
let cache: Store = {};
const EMPTY: Store = {};
let live = false;
let liveError: string | null = null;
const notify = () => listeners.forEach((l) => l());

function read(): Store {
  if (live) return cache;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    raw = null;
  }
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    try {
      cache = raw ? (JSON.parse(raw) as Store) : {};
    } catch {
      cache = {};
    }
  }
  return cache;
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => !live && e.key === KEY && fn();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

/* ---------------- with the database ---------------- */

const roleName = (r: string): Grade["by"] => (r === "instructor" ? "Instructor" : "Teaching Assistant (TA)");

async function load() {
  const supabase = db();
  const [e, g, rel] = await Promise.all([
    supabase.from("course_edits").select("course_id, edits"),
    supabase.from("grades").select("course_id, assignment_id, student_id, score, complete, feedback, grader_role, returned_at"),
    supabase.from("grade_releases").select("course_id, assignment_id"),
  ]);
  if (e.error || g.error) {
    liveError = "Couldn't load the course changes. Check your connection and reload the page.";
    notify();
    return;
  }
  const next: Store = {};
  for (const r of e.data ?? []) next[r.course_id] = { ...(r.edits as RunEdits), grades: {} };
  // Releases (0016). Before setup.sql has 0016 the table is missing: then treat every graded assignment as released,
  // as it was before.
  const releasesOk = !rel.error;
  for (const r of rel.data ?? []) {
    const run = (next[r.course_id] ??= { grades: {} });
    run.released = [...(run.released ?? []), r.assignment_id];
  }
  for (const r of g.data ?? []) {
    const run = (next[r.course_id] ??= { grades: {} });
    const per = ((run.grades ??= {})[r.assignment_id] ??= {});
    per[r.student_id] = {
      score: r.score ?? undefined,
      complete: r.complete ?? undefined,
      feedback: r.feedback ?? undefined,
      by: roleName(r.grader_role),
      returned: r.returned_at,
    };
  }
  if (!releasesOk)
    for (const run of Object.values(next)) run.released = Object.keys(run.grades ?? {});
  cache = next;
  liveError = null;
  notify();
}

let started = "";
export function startLiveEdits(userId: string) {
  if (started === userId) return;
  started = userId;
  live = true;
  cache = {};
  notify();
  void load();
}

async function persist(courseId: string, before: RunEdits, after: RunEdits): Promise<string | null> {
  const supabase = db();
  const { data: u } = await supabase.auth.getUser();
  const uid = u.user?.id;
  if (!uid) return "You've been signed out. Please sign in again.";
  const strip = (x: RunEdits) => {
    const { grades: _g, released: _r, ...rest } = x;
    void _g;
    void _r;
    return rest;
  };
  if (JSON.stringify(strip(before)) !== JSON.stringify(strip(after))) {
    const { error } = await supabase.from("course_edits").upsert({ course_id: courseId, edits: strip(after), updated_by: uid, updated_at: new Date().toISOString() });
    if (error) return "Couldn't save the change: " + friendly(error.message);
  }
  for (const aid of after.released ?? []) {
    if ((before.released ?? []).includes(aid)) continue;
    const { error } = await supabase.from("grade_releases").insert({ course_id: courseId, assignment_id: aid, released_by: uid });
    if (error && !error.message.includes("duplicate")) return "Couldn't release the grades: " + friendly(error.message);
  }
  for (const [aid, per] of Object.entries(after.grades ?? {})) {
    for (const [sid, gr] of Object.entries(per)) {
      if (JSON.stringify(before.grades?.[aid]?.[sid]) === JSON.stringify(gr)) continue;
      const { error } = await supabase.from("grades").upsert({
        course_id: courseId,
        assignment_id: aid,
        student_id: sid,
        score: gr.score ?? null,
        complete: gr.score == null ? (gr.complete ?? false) : null,
        feedback: gr.feedback ?? null,
        graded_by: uid,
        grader_role: gr.by === "Instructor" ? "instructor" : "ta",
        returned_at: gr.returned,
      });
      if (error) return "Couldn't save the grade: " + friendly(error.message);
    }
  }
  return null;
}

function friendly(m: string) {
  if (m.includes("row-level security")) return "you don't have access to this course.";
  if (m.toLowerCase().includes("fetch")) return "no connection. Please try again.";
  return m;
}

/* ---------------- the hooks the pages use ---------------- */

export function useAllEdits(): Store {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function useRunEdits(courseId: string): RunEdits | undefined {
  return useAllEdits()[courseId];
}

/** A problem loading or saving (with the database), or null. */
export function useEditsError(): string | null {
  return useSyncExternalStore(subscribe, () => liveError, () => null);
}

/** Change one run's edits. `fn` gets a copy and returns the new edits. Resolves to an error message, or null. */
export async function saveEdits(courseId: string, fn: (e: RunEdits) => RunEdits): Promise<string | null> {
  const all = read();
  const before = all[courseId] ?? {};
  const after = fn(structuredClone(before));
  if (!live) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...all, [courseId]: after }));
    } catch {
      /* storage full or blocked */
    }
    notify();
    return null;
  }
  cache = { ...cache, [courseId]: after };
  notify();
  const err = await persist(courseId, before, after);
  if (err) {
    liveError = err;
    await load(); // show what is really saved
    liveError = err;
    notify();
  }
  return err;
}

/** Undo every change to a run's content (grades and the course pictures stay). */
export async function resetEdits(courseId: string): Promise<string | null> {
  const images = read()[courseId]?.images;
  const released = read()[courseId]?.released;
  if (!live) {
    // Undo all keeps the course pictures and released grades (students have already seen those).
    const next = { ...read() };
    if (images || released) next[courseId] = { ...(images ? { images } : {}), ...(released ? { released } : {}), ...(released ? { grades: read()[courseId]?.grades } : {}) };
    else delete next[courseId];
    localStorage.setItem(KEY, JSON.stringify(next));
    notify();
    return null;
  }
  const supabase = db();
  const { data: u } = await supabase.auth.getUser();
  const { error } = images
    ? await supabase.from("course_edits").upsert({ course_id: courseId, edits: { images }, updated_by: u.user?.id, updated_at: new Date().toISOString() })
    : await supabase.from("course_edits").delete().eq("course_id", courseId);
  await load();
  return error ? "Couldn't undo: " + friendly(error.message) : null;
}

/** A course run as students see it: outline + run changes + the teaching team's edits, and results with grades. */
export function useRun(course: Course) {
  const edits = useRunEdits(course.id);
  const me = useMyId();
  return useMemo(() => {
    const base = outlineFor(course);
    return {
      outline: base && applyEdits(base, edits),
      results: applyGrades(me === ME ? resultsFor(course) : {}, edits, me),
      announcements: [...(edits?.announcements ?? [])].sort((a, b) => b.at.localeCompare(a.at)),
      edits,
    };
  }, [course, edits, me]);
}
