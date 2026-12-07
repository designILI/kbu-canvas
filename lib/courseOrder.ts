"use client";
// The order a student chose for the course cards on their dashboard. Prototype: on this device. With the
// database: profiles.course_order (0007), so it follows them to every phone and computer.
import { useSyncExternalStore } from "react";
import { db } from "./supabase/client";

type State = { order: string[]; arranging: boolean };
const KEY = "kbu.canvas.courseOrder.v1";
const listeners = new Set<() => void>();
let state: State = { order: [], arranging: false };
let live = false;
let me = "";
let loaded = false;
const SERVER: State = { order: [], arranging: false };
const notify = () => listeners.forEach((fn) => fn());

function read(): State {
  if (!live && !loaded) {
    loaded = true;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) state = { ...state, order: JSON.parse(raw) as string[] };
    } catch {
      /* blocked */
    }
  }
  return state;
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

let started = "";
export function startLiveCourseOrder(userId: string) {
  if (started === userId) return;
  started = userId;
  live = true;
  me = userId;
  void db()
    .from("profiles")
    .select("course_order")
    .eq("id", userId)
    .maybeSingle()
    .then(({ data }) => {
      state = { ...state, order: (data?.course_order as string[] | undefined) ?? [] };
      notify();
    });
}

export function useCourseOrder(): State {
  return useSyncExternalStore(subscribe, read, () => SERVER);
}

export function setArranging(on: boolean) {
  state = { ...state, arranging: on };
  notify();
}

let saving: Promise<unknown> = Promise.resolve();
/** Save a new order (all course ids, in the order to show them). An empty list = the usual order. */
export function saveCourseOrder(order: string[]) {
  state = { ...state, order };
  notify();
  if (!live) {
    try {
      if (order.length) localStorage.setItem(KEY, JSON.stringify(order));
      else localStorage.removeItem(KEY);
    } catch {
      /* blocked */
    }
    return;
  }
  saving = saving.then(() => db().from("profiles").update({ course_order: order }).eq("id", me));
}

/** Courses in the student's order; any course they haven't placed keeps its usual place after the placed ones. */
export function sortByOrder<T extends { id: string }>(list: T[], order: string[]): T[] {
  const pos = new Map(order.map((id, i) => [id, i]));
  return list
    .map((c, i) => ({ c, k: pos.has(c.id) ? pos.get(c.id)! : order.length + i }))
    .sort((a, b) => a.k - b.k)
    .map((x) => x.c);
}
