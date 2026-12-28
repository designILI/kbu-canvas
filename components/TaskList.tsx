"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, ChevronUp, CircleAlert, ClipboardCheck } from "lucide-react";
import type { Task } from "@/lib/types";
import { courseById } from "@/lib/mock/data";
import { daysUntil, dueLabel } from "@/lib/format";
import { useTasks, useTickState } from "@/lib/ticks";

/** To Do list: tasks not yet done, overdue first, then by due date. The first few show; "Show all" opens the rest in place. */
export default function TaskList({
  tasks,
  today,
  checklistPath,
  limit = 5,
  showCourse = true,
}: {
  tasks: Task[];
  today: string;
  checklistPath: string;
  limit?: number;
  showCourse?: boolean;
}) {
  const [all, setAll] = useState(false);
  const open = useTasks(tasks)
    .filter((t) => !t.isDone)
    .sort((a, b) => a.due.localeCompare(b.due));
  const { status } = useTickState();
  if (status === "loading") return <p className="text-sm text-heather-600">Opening…</p>;
  if (status === "failed") return <p className="text-sm text-heather-700">Couldn&apos;t load your list. Reload the page.</p>;
  if (!open.length) return <p className="text-sm text-heather-600">Nothing to do right now.</p>;
  const shown = all ? open : open.slice(0, limit);
  return (
    <>
      <ul className="space-y-1">
        {shown.map((t) => {
          const overdue = daysUntil(t.due, today) < 0;
          const course = courseById(t.courseId);
          return (
            <li key={t.id}>
              <Link href={t.season === "onboarding" ? `${checklistPath}#task-${t.id}` : `/courses/${t.courseId}`} className="group flex gap-3 rounded-lg px-2 py-2 hover:bg-heather-50">
                <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full ${overdue ? "bg-due-50 text-due-600" : "bg-rose-50 text-rose-700"}`}>
                  {overdue ? <CircleAlert className="h-4 w-4" /> : <ClipboardCheck className="h-4 w-4" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold leading-snug text-aub-950 group-hover:underline">{t.title}</span>
                  <span className="block text-xs text-heather-600">
                    <span className={overdue ? "font-semibold text-due-600" : ""}>{dueLabel(t.due, today)}</span>
                    {showCourse && course && <> · {course.code}</>}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {open.length > limit && (
        <button
          type="button"
          onClick={() => setAll((x) => !x)}
          aria-expanded={all}
          className="mt-1 inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm font-semibold text-heather-700 hover:bg-heather-50"
        >
          {all ? (
            <>
              <ChevronUp className="h-4 w-4" /> Show fewer
            </>
          ) : (
            <>
              <ChevronDown className="h-4 w-4" /> Show all {open.length}
            </>
          )}
        </button>
      )}
    </>
  );
}
