"use client";
// Small pieces that count tasks, so they follow the student's ticks.
import Link from "next/link";
import { ArrowRight, CircleAlert, ClipboardCheck, ClipboardList } from "lucide-react";
import type { Task } from "@/lib/types";
import { useTasks } from "@/lib/ticks";
import { dayMonth, daysUntil } from "@/lib/format";
import ProgressRing from "./ProgressRing";

function useCounts(tasks: Task[], today: string) {
  const all = useTasks(tasks);
  const open = all.filter((t) => !t.isDone).sort((a, b) => a.due.localeCompare(b.due));
  return {
    all,
    open,
    done: all.length - open.length,
    overdue: open.filter((t) => daysUntil(t.due, today) < 0).length,
  };
}

export function OnboardingProgress({ tasks, today, href }: { tasks: Task[]; today: string; href: string }) {
  const { all, done } = useCounts(tasks, today);
  return (
    <section className="flex flex-col gap-4 rounded-xl bg-white p-5 shadow-[0_1px_3px_rgba(30,14,42,0.06)] ring-1 ring-heather-100 sm:flex-row sm:items-center">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-rose-100 text-rose-700">
        <ClipboardList className="h-5 w-5" />
      </span>
      <div className="flex-1">
        <p className="font-semibold">
          Onboarding: {done} of {all.length} tasks done
        </p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-heather-100">
          <div className="h-full rounded-full bg-rose-500 transition-[width]" style={{ width: `${(done / all.length) * 100}%` }} />
        </div>
      </div>
      <Link href={href} className="inline-flex items-center justify-center gap-2 rounded-lg bg-aub-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-aub-800">
        {done === all.length ? "See onboarding" : "Continue onboarding"} <ArrowRight className="h-4 w-4" />
      </Link>
    </section>
  );
}

export function TasksLeft({ tasks, today }: { tasks: Task[]; today: string }) {
  const { open } = useCounts(tasks, today);
  if (!open.length) return null;
  return (
    <span className="inline-flex items-center gap-1 text-rose-700">
      <ClipboardCheck className="h-3.5 w-3.5" /> {open.length} to do
    </span>
  );
}

export function RingCard({ tasks, today }: { tasks: Task[]; today: string }) {
  const { all, done, overdue } = useCounts(tasks, today);
  return (
    <div className="flex items-center gap-4">
      <ProgressRing done={done} total={all.length} />
      <div>
        <p className="font-semibold">Your onboarding</p>
        <p className="text-sm text-heather-700">{all.length - done === 0 ? "All done" : `${all.length - done} tasks left`}</p>
        {overdue > 0 && <p className="text-sm font-semibold text-due-600">{overdue} overdue</p>}
      </div>
    </div>
  );
}

export function DoneCount({ tasks, today }: { tasks: Task[]; today: string }) {
  const { all, done, overdue } = useCounts(tasks, today);
  return (
    <p className="text-xs text-heather-700">
      {done} of {all.length} done
      {overdue > 0 && <span className="font-semibold text-due-600"> · {overdue} overdue</span>}
    </p>
  );
}

export function UpcomingDeadlines({ tasks, today, href, limit = 5 }: { tasks: Task[]; today: string; href: string; limit?: number }) {
  const { open } = useCounts(tasks, today);
  if (!open.length) return <p className="py-2 text-sm text-heather-700">Everything is done. Well done!</p>;
  return (
    <ul className="divide-y divide-heather-100">
      {open.slice(0, limit).map((t) => {
        const late = daysUntil(t.due, today) < 0;
        return (
          <li key={t.id} className="flex items-baseline gap-3 py-2">
            <span className={`w-16 shrink-0 text-sm font-bold ${late ? "text-due-600" : "text-aub-800"}`}>{dayMonth(t.due)}</span>
            <span className="min-w-0 text-sm">
              <Link href={`${href}#task-${t.id}`} className="font-semibold text-aub-950 hover:underline">
                {t.title}
              </Link>
              {late && (
                <span className="ml-2 inline-flex items-center gap-1 text-xs font-semibold text-due-600">
                  <CircleAlert className="h-3 w-3" /> overdue
                </span>
              )}
              <span className="block text-xs text-heather-600">{t.hint}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
