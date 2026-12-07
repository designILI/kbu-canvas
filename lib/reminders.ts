"use client";
// Which courses a student wants deadline reminders for (opt-in: none until they turn one on).
// Prototype: on this device. With the database: profiles.reminder_courses (0008), the same on every device.
import { useSyncExternalStore } from "react";
import { db } from "./supabase/client";

const KEY = "kbu.canvas.reminders.v1";
const EMPTY: string[] = [];
const listeners = new Set<() => void>();
let list: string[] = EMPTY;
let live = false;
let me = "";
let loaded = false;
const notify = () => listeners.forEach((fn) => fn());

function read(): string[] {
  if (!live && !loaded) {
    loaded = true;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) list = JSON.parse(raw) as string[];
    } catch {
      /* blocked */
    }
  }
  return list;
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

let started = "";
export function startLiveReminders(userId: string) {
  if (started === userId) return;
  started = userId;
  live = true;
  me = userId;
  void db()
    .from("profiles")
    .select("reminder_courses")
    .eq("id", userId)
    .maybeSingle()
    .then(({ data }) => {
      list = (data?.reminder_courses as string[] | undefined) ?? EMPTY;
      notify();
    });
}

/** The ids of the courses this student gets deadline reminders for. */
export function useReminderCourses(): string[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

/** Turn reminders on or off for one course. Resolves to an error message, or null. */
export async function setReminder(courseId: string, on: boolean): Promise<string | null> {
  const before = read();
  list = on ? Array.from(new Set([...before, courseId])) : before.filter((x) => x !== courseId);
  notify();
  if (!live) {
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch {
      /* blocked */
    }
    return null;
  }
  const { error } = await db().from("profiles").update({ reminder_courses: list }).eq("id", me);
  if (error) {
    list = before;
    notify();
    return "Couldn't save that. Please try again.";
  }
  return null;
}
