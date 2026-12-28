"use client";
// Your Checklist: one list of onboarding tasks, shown three ways (as in the HGSE walkthrough):
// By time, Deadlines, Task details. The student ticks their own tasks; office tasks show who ticks them.
import { useEffect, useState } from "react";
import { ArrowLeft, Building2, Check, CircleAlert, Clock3, ListChecks, ListOrdered, Table2, UserRound } from "lucide-react";
import type { Task } from "@/lib/types";
import { reloadTicks, setTick, useTasks, useTickState } from "@/lib/ticks";
import { useSession } from "./Session";
import { courseById } from "@/lib/mock/data";
import { dayMonth, daysUntil, dueLabel, shortDate } from "@/lib/format";
import { ToConfirmFlag } from "./ui";

type Row = Task & { isDone: boolean };
type View = "by-time" | "deadlines" | "details";

const VIEWS: { id: View; label: string; icon: typeof ListChecks }[] = [
  { id: "by-time", label: "By time", icon: ListChecks },
  { id: "deadlines", label: "Deadlines", icon: Table2 },
  { id: "details", label: "Task details", icon: ListOrdered },
];

const GROUP_NAMES: Record<string, string> = { everyone: "Everyone", scholarship: "Scholarship holders", international: "International students" };

function viewFromHash(hash: string): { view: View; task?: string } {
  const h = hash.replace(/^#/, "");
  if (h.startsWith("task-")) return { view: "details", task: h };
  if (h === "deadlines" || h === "details" || h === "by-time") return { view: h };
  return { view: "by-time" };
}

export default function Checklist({ tasks, today }: { tasks: Task[]; today: string }) {
  const rows = useTasks(tasks).sort((a, b) => a.due.localeCompare(b.due));
  const [view, setView] = useState<View>("by-time");
  const [focus, setFocus] = useState<string | undefined>();

  useEffect(() => {
    const apply = () => {
      const { view, task } = viewFromHash(location.hash);
      setView(view);
      setFocus(task);
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, []);

  useEffect(() => {
    if (view === "details" && focus) document.getElementById(focus)?.scrollIntoView({ block: "start" });
  }, [view, focus]);

  const done = rows.filter((r) => r.isDone).length;
  const { status, saveFailed } = useTickState();
  const preview = useSession().preview;

  if (status === "loading") return <p className="rounded-xl bg-white p-5 text-sm text-heather-700 ring-1 ring-heather-100">Opening your checklist…</p>;
  if (status === "failed")
    return (
      <div role="alert" className="rounded-xl bg-due-50 p-5 text-sm font-semibold text-due-600">
        <p>Couldn&apos;t load your checklist. Check your connection.</p>
        <button type="button" onClick={reloadTicks} className="mt-3 rounded-lg bg-aub-950 px-4 py-2.5 text-white hover:bg-aub-800">
          Try again
        </button>
      </div>
    );

  return (
    <div className="space-y-5">
      {preview && <p className="rounded-xl bg-cream-100 p-4 text-sm text-aub-900">Preview: this is how a new student&apos;s checklist looks. Ticking is off here.</p>}
      {saveFailed && (
        <p role="alert" className="rounded-xl bg-due-50 p-4 text-sm font-semibold text-due-600">
          That tick wasn&apos;t saved. Check your connection and tick it again.
        </p>
      )}
      <section className="rounded-2xl bg-white p-6 shadow-[0_1px_3px_rgba(30,14,42,0.06)] ring-1 ring-heather-100">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold">Your Checklist</h1>
            <p className="mt-1 text-sm text-heather-700">One list, three ways to look at it. Tick what you have done; the KBU office ticks the rest.</p>
          </div>
          <div className="sm:text-right">
            <p className="font-display text-3xl font-semibold text-aub-950">
              {done}
              <span className="text-heather-500">/{rows.length}</span>
            </p>
            <p className="text-xs font-semibold text-heather-600">done</p>
          </div>
        </div>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-heather-100">
          <div className="h-full rounded-full bg-rose-500 transition-[width] duration-500" style={{ width: `${(done / rows.length) * 100}%` }} />
        </div>
        <div className="mt-3 flex flex-wrap gap-4 text-xs font-semibold text-heather-700">
          <span className="inline-flex items-center gap-1.5">
            <UserRound className="h-3.5 w-3.5" /> You tick these
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5" /> The KBU office ticks these after checking
          </span>
        </div>
      </section>

      <div role="tablist" aria-label="Ways to see your checklist" className="flex gap-1 rounded-xl bg-heather-100 p-1">
        {VIEWS.map(({ id, label, icon: Icon }) => (
          <a
            key={id}
            role="tab"
            aria-selected={view === id}
            href={`#${id}`}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold ${
              view === id ? "bg-white text-aub-950 shadow-sm" : "text-heather-700 hover:text-aub-950"
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </a>
        ))}
      </div>

      {view === "by-time" && <ByTime rows={rows} today={today} />}
      {view === "deadlines" && <Deadlines rows={rows} today={today} />}
      {view === "details" && <Details rows={rows} today={today} focus={focus} />}
    </div>
  );
}

/* ---------- shared bits ---------- */

function TickBox({ row }: { row: Row }) {
  const { preview } = useSession();
  if (row.by === "office") {
    return (
      <span
        title={row.isDone ? "Ticked by the KBU office" : "The KBU office ticks this after checking"}
        className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${row.isDone ? "bg-ok-600 text-white" : "border-2 border-dashed border-heather-200 text-heather-400"}`}
      >
        {row.isDone ? <Check className="h-5 w-5" /> : <Building2 className="h-4 w-4" />}
      </span>
    );
  }
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={row.isDone}
      aria-label={`${row.isDone ? "Mark as not done" : "Mark as done"}: ${row.title}`}
      disabled={row.done || preview}
      onClick={() => setTick(row.id, !row.isDone)}
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border-2 transition ${
        row.isDone ? "border-ok-600 bg-ok-600 text-white" : "border-heather-400 bg-white text-transparent hover:border-rose-500 hover:text-rose-200"
      } disabled:cursor-default`}
    >
      <Check className="h-5 w-5" />
    </button>
  );
}

function WhoTicks({ row }: { row: Row }) {
  if (row.by === "student") return null;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${row.isDone ? "bg-ok-50 text-ok-700" : "bg-cream-200 text-aub-800"}`}>
      <Building2 className="h-3 w-3" /> {row.isDone ? "Ticked by KBU office" : "KBU office ticks this"}
    </span>
  );
}

function Due({ row, today }: { row: Row; today: string }) {
  if (row.isDone) return <span className="text-xs font-semibold text-ok-700">Done</span>;
  const late = daysUntil(row.due, today) < 0;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${late ? "text-due-600" : "text-heather-700"}`}>
      {late ? <CircleAlert className="h-3.5 w-3.5" /> : <Clock3 className="h-3.5 w-3.5" />}
      {dueLabel(row.due, today)}
    </span>
  );
}

/* ---------- By time ---------- */

function bucket(row: Row, today: string): string {
  const d = daysUntil(row.due, today);
  if (d < 0) return "Overdue";
  if (d <= 7) return "This week";
  const month = new Date(row.due).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  const thisMonth = new Date(today).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  return month === thisMonth ? `Later in ${month.split(" ")[0]}` : month;
}

function ByTime({ rows, today }: { rows: Row[]; today: string }) {
  const open = rows.filter((r) => !r.isDone);
  const done = rows.filter((r) => r.isDone);
  const groups: [string, Row[]][] = [];
  for (const r of open) {
    const b = bucket(r, today);
    const g = groups.find(([name]) => name === b);
    if (g) g[1].push(r);
    else groups.push([b, [r]]);
  }
  return (
    <div className="space-y-5">
      {!open.length && <p className="rounded-xl bg-ok-50 p-5 font-semibold text-ok-700">Everything is done. Well done!</p>}
      {groups.map(([name, list]) => (
        <section key={name} className="overflow-hidden rounded-xl bg-white ring-1 ring-heather-100">
          <h2 className={`px-5 py-2.5 text-[15px] font-semibold ${name === "Overdue" ? "bg-due-50 text-due-600" : "bg-heather-50 text-aub-900"}`}>
            {name} <span className="font-sans text-xs font-semibold opacity-70">· {list.length}</span>
          </h2>
          <ul className="divide-y divide-heather-100">
            {list.map((r) => (
              <TaskRow key={r.id} row={r} today={today} />
            ))}
          </ul>
        </section>
      ))}
      {done.length > 0 && (
        <details className="group overflow-hidden rounded-xl bg-white ring-1 ring-heather-100">
          <summary className="cursor-pointer list-none px-5 py-2.5 text-[15px] font-semibold text-ok-700 marker:hidden">
            <span className="font-display">Done</span> <span className="text-xs opacity-70">· {done.length}</span>
            <span className="ml-2 text-xs font-semibold text-heather-600 group-open:hidden">Show</span>
          </summary>
          <ul className="divide-y divide-heather-100 border-t border-heather-100">
            {done.map((r) => (
              <TaskRow key={r.id} row={r} today={today} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function TaskRow({ row, today }: { row: Row; today: string }) {
  const course = courseById(row.courseId);
  return (
    <li className="flex items-start gap-4 px-5 py-3.5">
      <TickBox row={row} />
      <div className="min-w-0 flex-1">
        <p className={`font-semibold leading-snug ${row.isDone ? "text-heather-600 line-through decoration-heather-300" : "text-aub-950"}`}>{row.title}</p>
        <p className="mt-0.5 text-sm text-heather-700">{row.hint}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <Due row={row} today={today} />
          <WhoTicks row={row} />
          {course && course.kind !== "onboarding" && <span className="text-xs font-semibold text-heather-600">{course.code}</span>}
          {row.group !== "everyone" && <span className="text-xs font-semibold text-heather-600">For {GROUP_NAMES[row.group].toLowerCase()}</span>}
          {row.confirm && <ToConfirmFlag id={row.confirm} />}
        </div>
      </div>
      <a href={`#task-${row.id}`} className="shrink-0 self-center rounded-md px-2 py-1 text-sm font-semibold text-heather-700 hover:bg-heather-50 hover:text-aub-950">
        Details
      </a>
    </li>
  );
}

/* ---------- Deadlines ---------- */

function Deadlines({ rows, today }: { rows: Row[]; today: string }) {
  return (
    <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-heather-100">
      <table className="w-full text-left text-sm">
        <thead className="bg-heather-50 text-xs font-bold uppercase tracking-wide text-heather-700">
          <tr>
            <th className="px-5 py-3">Date</th>
            <th className="px-3 py-3">Task</th>
            <th className="px-3 py-3">Ticked by</th>
            <th className="px-5 py-3 text-right">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-heather-100">
          {rows.map((r) => {
            const late = !r.isDone && daysUntil(r.due, today) < 0;
            return (
              <tr key={r.id} className={r.isDone ? "text-heather-500" : ""}>
                <td className={`whitespace-nowrap px-5 py-3 font-bold ${late ? "text-due-600" : r.isDone ? "" : "text-aub-800"}`}>{dayMonth(r.due)}</td>
                <td className="px-3 py-3">
                  <a href={`#task-${r.id}`} className={`font-semibold hover:underline ${r.isDone ? "" : "text-aub-950"}`}>
                    {r.title}
                  </a>
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-xs font-semibold">
                  {r.by === "office" ? (
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="h-3.5 w-3.5" /> KBU office
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      <UserRound className="h-3.5 w-3.5" /> You
                    </span>
                  )}
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right">
                  {r.isDone ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-ok-50 px-2 py-0.5 text-xs font-semibold text-ok-700">
                      <Check className="h-3 w-3" /> Done
                    </span>
                  ) : late ? (
                    <span className="rounded-full bg-due-50 px-2 py-0.5 text-xs font-semibold text-due-600">Overdue</span>
                  ) : (
                    <span className="rounded-full bg-heather-100 px-2 py-0.5 text-xs font-semibold text-heather-700">To do</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- Task details ---------- */

function Details({ rows, today, focus }: { rows: Row[]; today: string; focus?: string }) {
  const { preview } = useSession();
  return (
    <div className="space-y-4">
      {rows.map((r) => {
        const course = courseById(r.courseId);
        const on = focus === `task-${r.id}`;
        return (
          <article
            key={r.id}
            id={`task-${r.id}`}
            className={`scroll-mt-4 rounded-xl bg-white p-5 ring-1 transition ${on ? "ring-2 ring-rose-500" : "ring-heather-100"}`}
          >
            <div className="flex items-start gap-4">
              <TickBox row={r} />
              <div className="min-w-0 flex-1">
                <h2 className={`text-xl font-semibold ${r.isDone ? "text-heather-600" : ""}`}>{r.title}</h2>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Due row={r} today={today} />
                  <span className="text-xs text-heather-600">Deadline {shortDate(r.due)}</span>
                  <span className="text-xs text-heather-600">For {GROUP_NAMES[r.group].toLowerCase()}</span>
                  {course && course.kind !== "onboarding" && <span className="text-xs font-semibold text-heather-600">{course.code}</span>}
                  {r.confirm && <ToConfirmFlag id={r.confirm} />}
                </div>
              </div>
            </div>
            <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-[15px] leading-relaxed text-aub-900 marker:font-bold marker:text-rose-500 sm:ml-[3.25rem]">
              {r.details.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ol>
            <div className="mt-4 flex flex-wrap items-center gap-3 sm:ml-[3.25rem]">
              {r.by === "student" ? (
                r.done ? (
                  <span className="text-sm font-semibold text-ok-700">Done</span>
                ) : (
                  <button
                    type="button"
                    disabled={preview}
                    onClick={() => setTick(r.id, !r.isDone)}
                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50 ${
                      r.isDone ? "border border-heather-200 bg-white text-aub-950 hover:bg-heather-50" : "bg-aub-950 text-white hover:bg-aub-800"
                    }`}
                  >
                    <Check className="h-4 w-4" /> {r.isDone ? "Mark as not done" : "Mark as done"}
                  </button>
                )
              ) : (
                <WhoTicks row={r} />
              )}
              <a href="#by-time" className="inline-flex items-center gap-1 text-sm font-semibold text-heather-700 hover:underline">
                <ArrowLeft className="h-3.5 w-3.5" /> Back to By time
              </a>
              <a href="#deadlines" className="inline-flex items-center gap-1 text-sm font-semibold text-heather-700 hover:underline">
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Deadlines
              </a>
            </div>
          </article>
        );
      })}
    </div>
  );
}
