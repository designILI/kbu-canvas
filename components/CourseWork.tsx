"use client";
// Assignment list and grades table. Client components because a hand-in made on this
// device (lib/submissions.ts) changes their status straight away.
import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight, CircleCheck, MessageSquareText, Pencil } from "lucide-react";
import { useHandIns } from "@/lib/submissions";
import { useSession } from "./Session";
import { dueLabel, time, weekdayDate } from "@/lib/format";

export type WorkItem = {
  id: string;
  title: string;
  weight: number;
  weightTbd: boolean;
  due: string;
  graded: "percent" | "complete";
  handIn: boolean;
  throughout: boolean; // journal / participation: no single due date
  changed: boolean; // changed for this batch's run
  result: { file?: { name: string; at: string }; score?: number; complete?: boolean; feedback?: string; by?: string; returned?: string };
};

type Tone = "ok" | "due" | "heather" | "cream" | "rose";
const TONES: Record<Tone, string> = {
  ok: "bg-ok-50 text-ok-700",
  due: "bg-due-50 text-due-600",
  heather: "bg-heather-100 text-heather-700",
  cream: "bg-cream-200 text-aub-800",
  rose: "bg-rose-100 text-rose-700",
};

function status(w: WorkItem, handed: boolean, course: "current" | "upcoming" | "past", today: string): { label: string; tone: Tone } {
  if (w.result.score != null) return { label: `Graded · ${w.result.score}%`, tone: "ok" };
  if (w.result.complete) return { label: "Complete", tone: "ok" };
  if (course === "upcoming") return { label: "Opens with the course", tone: "cream" };
  if (handed) return { label: "Handed in · waiting for feedback", tone: "heather" };
  if (!w.handIn) return { label: course === "past" ? "Not graded" : "Throughout the course", tone: "cream" };
  if (course === "past") return { label: "No record in the prototype", tone: "cream" };
  if (Date.parse(w.due) < Date.parse(today)) return { label: "Missing", tone: "due" };
  const d = dueLabel(w.due, today);
  return { label: d, tone: d.startsWith("Due in") || d.includes("today") || d.includes("tomorrow") ? "rose" : "cream" };
}

function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${TONES[tone]}`}>{children}</span>;
}

export function AssignmentList({
  courseId,
  items,
  course,
  today,
  batch,
}: {
  courseId: string;
  items: WorkItem[];
  course: "current" | "upcoming" | "past";
  today: string;
  batch: string;
}) {
  const hand = useHandIns();
  const auditing = useSession().auditing.includes(courseId);
  return (
    <ul className="divide-y divide-heather-100 overflow-hidden rounded-xl bg-white ring-1 ring-heather-100">
      {items.map((w) => {
        const handed = !!hand[`${courseId}/${w.id}`] || !!w.result.file;
        const st = auditing ? { label: "Auditing: no hand-in", tone: "cream" as Tone } : status(w, handed, course, today);
        return (
          <li key={w.id}>
            <Link href={`/courses/${courseId}/assignments/${w.id}`} className="flex items-center gap-4 p-4 hover:bg-cream-50">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${st.tone === "ok" ? "bg-ok-50 text-ok-700" : "bg-heather-100 text-heather-700"}`}>
                {st.tone === "ok" ? <CircleCheck className="h-5 w-5" /> : <Pencil className="h-5 w-5" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-snug">{w.title}</span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-heather-700">
                  <span>{w.throughout ? "Throughout the course" : `${course === "past" ? "Was due" : "Due"} ${weekdayDate(w.due)}, ${time(w.due)}`}</span>
                  <span>· {w.graded === "complete" ? "Complete / not yet" : w.weightTbd ? "weight to be decided" : `${w.weight}% of the grade`}</span>
                  {!w.handIn && <span>· nothing to upload</span>}
                  {w.changed && <Badge tone="rose">Changed for {batch}</Badge>}
                </span>
              </span>
              <Badge tone={st.tone}>{st.label}</Badge>
              <ChevronRight className="hidden h-4 w-4 shrink-0 text-heather-400 sm:block" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** The course grade so far (weighted), how much of the course is graded, and the feedback comments, newest first.
 *  Used by the Grades page and by a finished course's Home. */
export function courseResult(items: WorkItem[]) {
  const percent = items.filter((w) => w.graded === "percent");
  const graded = percent.filter((w) => w.result.score != null);
  const weightDone = graded.reduce((n, w) => n + w.weight, 0);
  const overall = weightDone ? Math.round(graded.reduce((n, w) => n + (w.result.score ?? 0) * w.weight, 0) / weightDone) : null;
  const feedback = items.filter((w) => w.result.feedback).sort((a, b) => (b.result.returned ?? "").localeCompare(a.result.returned ?? ""));
  return { percent, weightDone, overall, feedback };
}

export function GradesTable({ courseId, items, course, today }: { courseId: string; items: WorkItem[]; course: "current" | "upcoming" | "past"; today: string }) {
  const hand = useHandIns();
  const { percent, weightDone, overall, feedback } = courseResult(items);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl bg-aub-950 p-5 text-white">
          <p className="text-xs font-bold uppercase tracking-wider text-rose-200">{weightDone === 100 ? "Course grade" : "So far"}</p>
          <p className="mt-1 font-display text-4xl font-semibold">{overall != null ? `${overall}%` : percent.length ? "–" : "Not graded"}</p>
          <p className="mt-1 text-xs text-heather-200">
            {percent.length ? `${weightDone}% of the course graded` : "This course is marked Complete / Not yet."}
          </p>
        </div>
        <div className="rounded-xl bg-white p-5 ring-1 ring-heather-100">
          <p className="text-xs font-bold uppercase tracking-wider text-heather-600">Graded</p>
          <p className="mt-1 font-display text-4xl font-semibold">
            {items.filter((w) => w.result.score != null || w.result.complete).length}
            <span className="text-xl text-heather-500"> / {items.length}</span>
          </p>
        </div>
        <div className="rounded-xl bg-white p-5 ring-1 ring-heather-100">
          <p className="text-xs font-bold uppercase tracking-wider text-heather-600">Feedback</p>
          <p className="mt-1 font-display text-4xl font-semibold">{feedback.length}</p>
          <p className="mt-1 text-xs text-heather-600">{feedback.length ? "comments from your teaching team" : "Comes back with your grades"}</p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-heather-100">
        <table className="w-full min-w-[36rem] text-sm">
          <thead>
            <tr className="border-b border-heather-200 text-left text-xs uppercase tracking-wider text-heather-600">
              <th className="px-4 py-3">Work</th>
              <th className="px-4 py-3">Due</th>
              <th className="px-4 py-3">Weight</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Grade</th>
            </tr>
          </thead>
          <tbody>
            {items.map((w) => {
              const st = status(w, !!hand[`${courseId}/${w.id}`] || !!w.result.file, course, today);
              return (
                <tr key={w.id} className="border-b border-heather-100 last:border-0">
                  <td className="px-4 py-3">
                    <Link href={`/courses/${courseId}/assignments/${w.id}`} className="font-semibold hover:underline">
                      {w.title}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-heather-700">{w.throughout ? "Throughout" : weekdayDate(w.due)}</td>
                  <td className="px-4 py-3 text-heather-700">{w.graded === "complete" ? "–" : w.weightTbd ? "TBD" : `${w.weight}%`}</td>
                  <td className="px-4 py-3">
                    <Badge tone={st.tone}>{st.label.replace(/^Graded · \d+%$/, "Graded")}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right font-display text-lg font-semibold">
                    {w.result.score != null ? `${w.result.score}%` : w.result.complete ? "Complete" : "–"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <section>
        <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
          <MessageSquareText className="h-5 w-5 text-rose-500" /> Feedback
        </h2>
        {feedback.length === 0 ? (
          <p className="rounded-xl bg-white p-5 text-sm text-heather-600 ring-1 ring-heather-100">Feedback from your Instructor and TA appears here when your work is graded.</p>
        ) : (
          <ul className="space-y-3">
            {feedback.map((w) => (
              <li key={w.id} className="rounded-xl bg-white p-5 ring-1 ring-heather-100">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold">{w.title}</p>
                  <p className="text-xs text-heather-600">
                    {w.result.by} · {w.result.returned ? weekdayDate(w.result.returned) : ""}
                  </p>
                </div>
                <p className="mt-2 border-l-4 border-rose-400 pl-3 text-[15px] leading-relaxed text-aub-900">{w.result.feedback}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
