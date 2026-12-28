"use client";
// The checklist's ticks. Prototype: on this device, on top of the sample data's `done`. With the database: table
// task_ticks (0017), so each student has their own, on every device. Office tasks count as done only from the
// office's tick. Until setup.sql has 0017, the live site behaves as before (device ticks and the sample's `done`).
import { useSyncExternalStore } from "react";
import type { Task } from "./types";
import { db } from "./supabase/client";
import { isLive } from "./supabase/config";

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

/* ---------- with the database ---------- */

/** device = prototype, or a database without 0017. */
export type TickState = { status: "device" | "loading" | "ready" | "failed"; mine: ReadonlySet<string>; office: ReadonlySet<string>; saveFailed: boolean };
// The live site starts as "loading", so nobody sees the sample ticks for a moment.
const START: TickState = { status: isLive ? "loading" : "device", mine: EMPTY, office: EMPTY, saveFailed: false };
let state: TickState = START;
let me = "";
const set = (next: Partial<TickState>) => {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
};

async function load() {
  const userId = me;
  set({ status: "loading", saveFailed: false });
  const { data, error } = await db().from("task_ticks").select("task_id, office").eq("student_id", userId);
  if (me !== userId) return;
  if (error) return set({ status: error.code === "42P01" || error.code === "PGRST205" ? "device" : "failed" });
  const ids = (office: boolean) => new Set((data ?? []).filter((r) => r.office === office).map((r) => r.task_id as string));
  set({ status: "ready", mine: ids(false), office: ids(true) });
}

export function startLiveTicks(userId: string) {
  if (me === userId) return;
  me = userId;
  void load();
}
export const reloadTicks = () => void load();

export function useTickState(): TickState {
  return useSyncExternalStore(subscribe, () => state, () => START);
}

let saving: Promise<unknown> = Promise.resolve();
function saveTick(id: string, on: boolean) {
  const show = (yes: boolean, saveFailed: boolean) => {
    const mine = new Set(state.mine);
    if (yes) mine.add(id);
    else mine.delete(id);
    set({ mine, saveFailed });
  };
  show(on, false);
  const table = () => db().from("task_ticks");
  // One at a time, so quick taps end as the last tap. A tick that didn't save is taken back, and the page says so.
  saving = saving.then(async () => {
    const { error } = on
      ? await table().insert({ student_id: me, task_id: id })
      : await table().delete().eq("student_id", me).eq("task_id", id).eq("office", false);
    if (error && error.code !== "23505") show(!on, true);
  });
}

function useDeviceTicks(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function setTick(id: string, on: boolean) {
  if (state.status === "ready") return saveTick(id, on);
  if (state.status !== "device") return;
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

/** Batch 1 finished its onboarding in 2026: `done` in its data is real. Batch 2's is only a sample. */
const doneInData = (t: Task) => t.done && t.id.startsWith("b1-");

/** Tasks with `isDone` worked out from the ticks (and `done` = can't be unticked here). */
export function useTasks(tasks: Task[]): (Task & { isDone: boolean })[] {
  const device = useDeviceTicks();
  const { status, mine, office } = useTickState();
  return tasks.map((t) => {
    if (status === "device") return { ...t, isDone: t.done || (t.by === "student" && device.has(t.id)) };
    const done = doneInData(t);
    return { ...t, done, isDone: done || (t.by === "student" ? mine : office).has(t.id) };
  });
}
