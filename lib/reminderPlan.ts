// Which deadlines are about 30 minutes away, worked out on the server for email and phone reminders.
// The same rules as the red bar on the page (components/DeadlineReminder.tsx): assignments students hand in,
// with the teaching team's latest dates and times, in every course except onboarding. Who is reminded is decided
// by the database (deadline_reminder_targets, 0009): only students who turned the course on and haven't handed in.
import type { Course } from "./types";
import { allCourses } from "./mock/data";
import { applyEdits, assignmentsFor, outlineFor, type RunEdits } from "./mock/courseContent";

export const REMIND_MIN = 30;
/** The timer runs every 5 minutes, so a deadline is picked up when it is at most this many minutes away. */
export const PICK_UP_MIN = REMIND_MIN + 2;

export type DueItem = { course: string; assignment: string; due: string; title: string; code: string; courseTitle: string };

export function remindable(): Course[] {
  return allCourses()
    .map((r) => r.course)
    .filter((c) => c.kind !== "onboarding" && outlineFor(c));
}

export function dueSoon(now: number, edits: Record<string, RunEdits | undefined>): DueItem[] {
  return remindable().flatMap((c) => {
    const base = outlineFor(c)!;
    return assignmentsFor(c, applyEdits(base, edits[c.id]))
      .filter((a) => a.handIn !== false && a.id !== "journal")
      .filter((a) => {
        const left = Date.parse(a.due) - now;
        return left > 60000 && left <= PICK_UP_MIN * 60000;
      })
      .map((a) => ({ course: c.id, assignment: a.id, due: a.due, title: a.title, code: c.code, courseTitle: c.title }));
  });
}
