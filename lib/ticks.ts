"use client";
// The student's own ticks, kept on this device for the prototype (a database comes later).
// Office tasks can't be ticked here: only the data (the KBU office) marks them done.
import { useSyncExternalStore } from "react";
import type { Task } from "./types";

const KEY = "kbu.canvas.ticks.v1";
const listeners = new Set<() => void>();
let cache: string | null = null;
let cacheSet: ReadonlySet<string> = new Set();
const EMPTY: ReadonlySet<string> = new Set();

function read(): ReadonlySet<string> {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    raw = null;
  }
  if (raw !== cache) {
    cache = raw;
    try {
      cacheSet = new Set(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      cacheSet = new Set();
    }
  }
  return cacheSet;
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

export function useTicks(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function setTick(id: string, on: boolean) {
  const next = new Set(read());
  if (on) next.add(id);
  else next.delete(id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...next]));
  } catch {
    /* storage blocked: the tick lasts until the page reloads */
  }
  listeners.forEach((fn) => fn());
}

export function isDone(t: Task, ticks: ReadonlySet<string>): boolean {
  return t.done || (t.by === "student" && ticks.has(t.id));
}

/** Tasks with `done` worked out from the data plus the student's ticks. */
export function useTasks(tasks: Task[]): (Task & { isDone: boolean })[] {
  const ticks = useTicks();
  return tasks.map((t) => ({ ...t, isDone: isDone(t, ticks) }));
}
