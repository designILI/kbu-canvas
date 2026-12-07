"use client";
// The teaching team's edits, kept on this device for the prototype (a database comes later).
// Student pages on the same device read them too, so a TA's change shows up straight away.
import { useMemo, useSyncExternalStore } from "react";
import type { Course } from "./types";
import { applyEdits, applyGrades, outlineFor, resultsFor, type RunEdits } from "./mock/courseContent";

type Store = Record<string, RunEdits>; // key: course id (one batch's run)

const KEY = "kbu.canvas.edits.v1";
const listeners = new Set<() => void>();
let cacheRaw: string | null = null;
let cache: Store = {};
const EMPTY: Store = {};

function read(): Store {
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
  const onStorage = (e: StorageEvent) => e.key === KEY && fn();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

export function useAllEdits(): Store {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function useRunEdits(courseId: string): RunEdits | undefined {
  return useAllEdits()[courseId];
}

/** Change one run's edits. `fn` gets a copy and returns the new edits. */
export function saveEdits(courseId: string, fn: (e: RunEdits) => RunEdits) {
  const all = read();
  const next = { ...all, [courseId]: fn(structuredClone(all[courseId] ?? {})) };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked */
  }
  listeners.forEach((l) => l());
}

export function resetEdits(courseId: string) {
  const next = { ...read() };
  delete next[courseId];
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

/** A course run as students see it: outline + run changes + the teaching team's edits, and results with grades. */
export function useRun(course: Course) {
  const edits = useRunEdits(course.id);
  return useMemo(() => {
    const base = outlineFor(course);
    return {
      outline: base && applyEdits(base, edits),
      results: applyGrades(resultsFor(course), edits),
      announcements: [...(edits?.announcements ?? [])].sort((a, b) => b.at.localeCompare(a.at)),
      edits,
    };
  }, [course, edits]);
}
