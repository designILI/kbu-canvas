"use client";
// A reminder at the top of every page from 30 minutes before a deadline, for work the student hasn't handed in,
// in the courses the student turned reminders on for (opt-in, components/ReminderToggle.tsx).
// It uses the teaching team's latest dates and times, and the real clock. (Phone notifications when KBU Canvas
// isn't open, and calendar alarms, are separate: see the Calendar's download.)
import Link from "next/link";
import { useEffect, useState } from "react";
import { AlarmClock, ArrowRight, X } from "lucide-react";
import type { Course } from "@/lib/types";
import { applyEdits, assignmentsFor, outlineFor } from "@/lib/mock/courseContent";
import { useAllEdits } from "@/lib/edits";
import { useHandIns } from "@/lib/submissions";
import { useReminderCourses } from "@/lib/reminders";
import { time, timeLeft } from "@/lib/format";
import { useSession } from "./Session";

export const REMIND_MIN = 30;

export default function DeadlineReminder({ courses }: { courses: Course[] }) {
  const edits = useAllEdits();
  const handed = useHandIns();
  const wanted = useReminderCourses();
  const session = useSession();
  const [now, setNow] = useState<number | null>(null);
  const [closed, setClosed] = useState<string[]>([]);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 20000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, []);
  if (now === null || session.preview) return null;

  const soon = courses
    .filter((c) => wanted.includes(c.id) && c.kind !== "onboarding" && c.status === "current" && !session.auditing.includes(c.id))
    .flatMap((c) => {
      const base = outlineFor(c);
      if (!base) return [];
      return assignmentsFor(c, applyEdits(base, edits[c.id]))
        .filter((a) => a.handIn !== false && a.id !== "journal" && !handed[`${c.id}/${a.id}`])
        .filter((a) => {
          const left = Date.parse(a.due) - now;
          return left > 0 && left <= REMIND_MIN * 60000;
        })
        .map((a) => ({ c, a, key: `${c.id}/${a.id}` }));
    })
    .filter((x) => !closed.includes(x.key));
  if (!soon.length) return null;

  return (
    <div role="alert" className="space-y-px">
      {soon.map(({ c, a, key }) => (
        <div key={key} className="flex flex-wrap items-center gap-x-3 gap-y-2 bg-due-600 px-6 py-3 text-sm text-white lg:px-8">
          <AlarmClock className="h-5 w-5 shrink-0" />
          <p className="min-w-0 flex-1">
            <strong>{a.title}</strong> ({c.code}) is due {timeLeft(a.due, now)}, at {time(a.due)}. You haven&apos;t handed it in yet.
          </p>
          <Link href={`/courses/${c.id}/assignments/${a.id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 font-semibold text-due-600 hover:bg-due-50">
            Hand it in <ArrowRight className="h-4 w-4" />
          </Link>
          <button type="button" aria-label="Hide this reminder" onClick={() => setClosed((x) => [...x, key])} className="rounded-md p-1 hover:bg-white/15">
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
