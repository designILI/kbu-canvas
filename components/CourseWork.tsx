"use client";
// Assignment list and grades table. Client components because a hand-in made on this
// device (lib/submissions.ts) changes their status straight away.
import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight, CircleCheck, Pencil } from "lucide-react";
import { useHandIns } from "@/lib/submissions";
import { useSession } from "./Session";
import { daysUntil, dueLabel, time, weekdayDate } from "@/lib/format";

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
  if (handed) return { label: "Handed in", tone: "ok" };
  if (!w.handIn) return { label: course === "past" ? "Not graded" : "Throughout the course", tone: "cream" };
  if (course === "past") return { label: "No record in the prototype", tone: "cream" };
  if (Date.parse(w.due) < Date.parse(today)) return { label: "Missing", tone: "due" };
  // The same rule as the course Home: red within 2 days, rose within a week, quiet after that.
  const days = daysUntil(w.due, today);
  return { label: dueLabel(w.due, today), tone: days <= 2 ? "due" : days <= 7 ? "rose" : "cream" };
}

function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${TONES[tone]}`}>
      {tone === "ok" && <CircleCheck className="h-3 w-3" />}
      {children}
    </span>
  );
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
                  <span>· {w.graded === "complete" ? "no marks: done or not yet" : w.weightTbd ? "weight to be decided" : `${w.weight}% of the grade`}</span>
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
  const graded = percent.filter((w) => w.result.score != null);
  const doneCount = items.filter((w) => w.result.score != null || w.result.complete).length;

  return (
    <div className="space-y-6">
      {/* One result box, like the course Home */}
      <section className="rounded-xl bg-white p-5 shadow-[0_1px_3px_rgba(30,14,42,0.06)] ring-1 ring-heather-100">
        {percent.length ? (
          <>
            <p className="text-xs font-bold uppercase tracking-wider text-heather-600">{weightDone === 100 ? "Course grade" : "Your grade so far"}</p>
            <p className="mt-1 font-display text-5xl font-semibold text-aub-950">{overall != null ? `${overall}%` : "–"}</p>
            <p className="mt-1 text-sm text-heather-700">
              {overall != null ? `${weightDone}% of the course graded` : "Nothing graded yet"}
              {feedback.length > 0 && ` · ${feedback.length === 1 ? "1 comment" : `${feedback.length} comments`} from your teaching team`}
            </p>
            {graded.length > 0 && (
              <details className="mt-4 border-t border-heather-100 pt-3">
                <summary className="cursor-pointer text-sm font-semibold text-rose-700">How this is worked out</summary>
                <p className="mt-2 text-sm text-heather-700">
                  Each piece of work counts for its share of the course grade. Your grade is each mark weighted by its share
                  {weightDone < 100 ? ", counting only the work graded so far" : ""}:
                </p>
                <ul className="mt-2 space-y-1 text-sm">
                  {graded.map((w) => (
                    <li key={w.id} className="flex justify-between gap-3">
                      <span className="text-aub-900">{w.title}</span>
                      <span className="shrink-0 tabular-nums text-heather-700">
                        {w.result.score}% × {w.weight}%
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-heather-600">The weights are also in the Syllabus, under how you are assessed.</p>
              </details>
            )}
          </>
        ) : (
          <>
            <p className="text-xs font-bold uppercase tracking-wider text-heather-600">No marks in this course</p>
            <p className="mt-1 text-[15px] text-aub-900">
              Each piece of work is marked <strong>done</strong> or <strong>not yet</strong>. {doneCount} of {items.length} done so far.
            </p>
          </>
        )}
      </section>

      {/* Each piece of work with its mark, and the teaching team's comment right under it */}
      <ul className="space-y-3">
        {items.map((w) => {
          const st = status(w, !!hand[`${courseId}/${w.id}`] || !!w.result.file, course, today);
          const mark = w.result.score != null ? `${w.result.score}%` : w.result.complete ? "Done" : null;
          return (
            <li key={w.id} className="rounded-xl bg-white p-4 ring-1 ring-heather-100 sm:p-5">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <Link href={`/courses/${courseId}/assignments/${w.id}`} className="font-semibold leading-snug hover:underline">
                    {w.title}
                  </Link>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-heather-700">
                    <span>{w.throughout ? "Throughout the course" : weekdayDate(w.due)}</span>
                    <span>· {w.graded === "complete" ? "no marks: done or not yet" : w.weightTbd ? "weight to be decided" : `${w.weight}% of the grade`}</span>
                    {!mark && <Badge tone={st.tone}>{st.label}</Badge>}
                  </p>
                </div>
                <p className={`shrink-0 font-display text-2xl font-semibold tabular-nums ${mark ? "text-aub-950" : "text-heather-400"}`}>{mark ?? "–"}</p>
              </div>
              {w.result.feedback && (
                <div className="mt-3 rounded-lg bg-cream-100 p-3">
                  <p className="text-xs text-heather-700">
                    {w.result.by}
                    {w.result.returned ? ` · ${weekdayDate(w.result.returned)}` : ""}
                  </p>
                  <p className="mt-1 text-[15px] leading-relaxed text-aub-900">{w.result.feedback}</p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {feedback.length === 0 && <p className="text-sm text-heather-700">Comments from your Instructor and TA appear under each piece of work when it is graded.</p>}
    </div>
  );
}
