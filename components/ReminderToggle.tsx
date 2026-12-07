"use client";
// The opt-in switch for deadline reminders on one course: "Remind me 30 minutes before deadlines".
import Link from "next/link";
import { useState } from "react";
import { Bell, BellOff } from "lucide-react";
import type { Course } from "@/lib/types";
import { setReminder, useReminderCourses } from "@/lib/reminders";
import { useSession } from "./Session";

/** Courses with something to hand in, for this student (not audit students, not previews). */
export function canRemind(
  course: Course,
  auditing: string[],
  preview: boolean,
) {
  return (
    course.kind !== "onboarding" &&
    course.status !== "past" &&
    !auditing.includes(course.id) &&
    !preview
  );
}

export default function ReminderToggle({
  course,
  compact = false,
  row = false,
}: {
  course: Course;
  compact?: boolean;
  row?: boolean;
}) {
  const on = useReminderCourses().includes(course.id);
  const session = useSession();
  const [err, setErr] = useState<string | null>(null);
  if (!canRemind(course, session.auditing, session.preview)) return null;
  return (
    <div
      className={
        compact || row ? "" : "rounded-xl bg-white p-4 ring-1 ring-heather-100"
      }
    >
      <label className="flex cursor-pointer items-center gap-3">
        {row ? (
          <span className="min-w-0 flex-1 text-sm">
            <span className="block truncate font-semibold text-aub-950">
              {course.title}
            </span>
            <span className="block text-xs text-heather-600">
              {course.code} · {on ? "On" : "Off"}
            </span>
          </span>
        ) : (
          <>
            <span
              className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${on ? "bg-rose-50 text-rose-700" : "bg-heather-50 text-heather-500"}`}
            >
              {on ? (
                <Bell className="h-4 w-4" />
              ) : (
                <BellOff className="h-4 w-4" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-aub-950">
                Deadline reminders
              </span>
              <span className="block text-xs text-heather-700">
                {on
                  ? "On: a reminder 30 minutes before each deadline"
                  : "Off. Turn on to be reminded 30 minutes before each deadline"}
              </span>
            </span>
          </>
        )}
        <input
          type="checkbox"
          role="switch"
          aria-checked={on}
          aria-label={`Deadline reminders for ${course.title}`}
          checked={on}
          onChange={(e) =>
            void setReminder(course.id, e.target.checked).then(setErr)
          }
          className="peer sr-only"
        />
        <span
          aria-hidden
          className={`relative h-6 w-11 shrink-0 rounded-full transition peer-focus-visible:ring-2 peer-focus-visible:ring-rose-300 ${on ? "bg-rose-500" : "bg-heather-200"}`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`}
          />
        </span>
      </label>
      {on && !row && (
        <Link href="/calendar#how-reminded" className="mt-2 inline-block text-xs font-semibold text-rose-700 hover:underline">
          Also by email or phone? Choose on the Calendar
        </Link>
      )}
      {err && <p className="mt-2 text-xs font-semibold text-due-600">{err}</p>}
    </div>
  );
}
