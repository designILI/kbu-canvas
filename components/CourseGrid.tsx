"use client";
// A dashboard section's course cards, in the order the student chose. "Arrange courses" turns on arranging:
// drag a card (computer) or use the arrows (any device). Cards move within their own section (Open now,
// Coming next, Finished); the order is saved straight away (lib/courseOrder.ts).
import { useState } from "react";
import { ArrowDownUp, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, GripVertical, RotateCcw } from "lucide-react";
import type { Course, Task } from "@/lib/types";
import { saveCourseOrder, setArranging, sortByOrder, useCourseOrder } from "@/lib/courseOrder";
import CourseCard, { CourseRow } from "./CourseCard";

/** Put one section's new order back into the full list, keeping the other sections' places. */
function withSection(full: string[], section: string[], next: string[]): string[] {
  const inSection = new Set(section);
  let i = 0;
  return full.map((id) => (inSection.has(id) ? next[i++] : id));
}

export function CourseGrid({
  courses,
  all,
  tasks,
  today,
  compact = false,
}: {
  courses: Course[];
  all: Course[];
  tasks: Record<string, Task[]>;
  today: string;
  /** Slim lines with small pictures instead of big cards (Coming next, Finished). */
  compact?: boolean;
}) {
  const { order, arranging } = useCourseOrder();
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const shown = sortByOrder(courses, order);
  const ids = shown.map((c) => c.id);

  function place(next: string[]) {
    const full = sortByOrder(all, order).map((c) => c.id);
    saveCourseOrder(withSection(full, ids, next));
  }
  function move(id: string, by: number) {
    const i = ids.indexOf(id);
    const j = i + by;
    if (j < 0 || j >= ids.length) return;
    const next = [...ids];
    [next[i], next[j]] = [next[j], next[i]];
    place(next);
  }
  function drop(target: string) {
    if (!dragging || dragging === target) return;
    const next = ids.filter((x) => x !== dragging);
    next.splice(next.indexOf(target) + (ids.indexOf(dragging) < ids.indexOf(target) ? 1 : 0), 0, dragging);
    place(next);
  }

  if (compact && !arranging)
    return (
      <ul className="divide-y divide-heather-100 overflow-hidden rounded-xl bg-white shadow-[0_1px_3px_rgba(30,14,42,0.06)] ring-1 ring-heather-100">
        {shown.map((c) => (
          <li key={c.id}>
            <CourseRow course={c} tasks={tasks[c.id]} today={today} />
          </li>
        ))}
      </ul>
    );

  return (
    <div className={compact ? "grid gap-3" : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"}>
      {shown.map((c, i) =>
        arranging ? (
          <div
            key={c.id}
            draggable
            onDragStart={(e) => {
              setDragging(c.id);
              e.dataTransfer.effectAllowed = "move";
            }}
            onDragEnd={() => {
              setDragging(null);
              setOver(null);
            }}
            onDragOver={(e) => {
              if (!dragging || !ids.includes(dragging)) return;
              e.preventDefault();
              setOver(c.id);
            }}
            onDragLeave={() => setOver((o) => (o === c.id ? null : o))}
            onDrop={(e) => {
              e.preventDefault();
              drop(c.id);
              setOver(null);
            }}
            className={`flex cursor-grab flex-col gap-2 rounded-xl transition active:cursor-grabbing ${dragging === c.id ? "opacity-40" : ""} ${
              over === c.id && dragging !== c.id ? "ring-2 ring-rose-500 ring-offset-2" : ""
            }`}
            data-testid="arrange-card"
          >
            <div className="pointer-events-none flex-1 select-none [&>a]:h-full">
              {compact ? <CourseRow course={c} tasks={tasks[c.id]} today={today} boxed /> : <CourseCard course={c} tasks={tasks[c.id]} today={today} />}
            </div>
            <div className="flex items-center justify-between rounded-xl bg-aub-950 px-2 py-1 text-white">
              <button
                type="button"
                onClick={() => move(c.id, -1)}
                disabled={i === 0}
                aria-label={`Move ${c.title} earlier`}
                className="grid h-9 w-9 place-items-center rounded-md hover:bg-white/15 disabled:opacity-30"
              >
                <ChevronUp className={`h-5 w-5 ${compact ? "" : "sm:hidden"}`} />
                {!compact && <ChevronLeft className="hidden h-5 w-5 sm:block" />}
              </button>
              <span className="flex items-center gap-1 text-xs font-semibold">
                <GripVertical className="h-4 w-4" /> {i + 1} of {shown.length}
              </span>
              <button
                type="button"
                onClick={() => move(c.id, 1)}
                disabled={i === shown.length - 1}
                aria-label={`Move ${c.title} later`}
                className="grid h-9 w-9 place-items-center rounded-md hover:bg-white/15 disabled:opacity-30"
              >
                <ChevronDown className={`h-5 w-5 ${compact ? "" : "sm:hidden"}`} />
                {!compact && <ChevronRight className="hidden h-5 w-5 sm:block" />}
              </button>
            </div>
          </div>
        ) : (
          <CourseCard key={c.id} course={c} tasks={tasks[c.id]} today={today} />
        ),
      )}
    </div>
  );
}

/** The "Arrange courses" button, and while arranging: what to do, Reset and Done. */
export function ArrangeCourses() {
  const { order, arranging } = useCourseOrder();
  if (!arranging)
    return (
      <button
        type="button"
        onClick={() => setArranging(true)}
        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-heather-700 ring-1 ring-heather-200 hover:bg-white"
      >
        <ArrowDownUp className="h-4 w-4" /> Arrange courses
      </button>
    );
  return (
    <div className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-2xl flex-wrap items-center gap-3 rounded-2xl bg-aub-950 px-4 py-3 text-sm text-white shadow-2xl md:left-[calc(84px+1rem)]">
      <ArrowDownUp className="h-5 w-5 shrink-0 text-rose-200" />
      <p className="min-w-0 flex-1">
        <strong>Arrange your courses.</strong> Use the arrows, or drag a card on a computer. Saved as you go.
      </p>
      {order.length > 0 && (
        <button type="button" onClick={() => saveCourseOrder([])} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold text-heather-200 hover:bg-white/10">
          <RotateCcw className="h-4 w-4" /> Usual order
        </button>
      )}
      <button type="button" onClick={() => setArranging(false)} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 font-semibold text-aub-950 hover:bg-cream-100">
        <Check className="h-4 w-4" /> Done
      </button>
    </div>
  );
}
