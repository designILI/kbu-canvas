import Link from "next/link";
import { BookOpen, CalendarClock, Lock } from "lucide-react";
import type { Course, Task } from "@/lib/types";
import { TasksLeft } from "./Progress";
import { ToConfirmFlag } from "./ui";
import CourseImage from "./CourseImage";
import { dayMonth } from "@/lib/format";

/** A slim course line with a small picture: Coming next and Finished on the dashboard, where the dates matter
 *  more than the pictures. `boxed` gives it its own frame (while arranging); otherwise it sits in a list. */
export function CourseRow({ course, tasks = [], today, boxed = false }: { course: Course; tasks?: Task[]; today: string; boxed?: boolean }) {
  return (
    <Link
      href={`/courses/${course.id}`}
      className={`group flex items-center gap-4 p-3 transition hover:bg-cream-100 sm:px-4 ${course.status === "past" ? "saturate-[.6]" : ""} ${
        boxed ? "rounded-xl bg-white ring-1 ring-heather-100" : ""
      }`}
    >
      <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg sm:w-28">
        <CourseImage course={course} kind="card" className="h-full w-full" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold tracking-wide text-heather-600">{course.code}</p>
        <h3 className="text-[15px] font-semibold leading-snug text-aub-950 group-hover:underline">{course.title}</h3>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-heather-700">
          <span>{course.termLabel}</span>
          {course.status === "upcoming" && course.opens && (
            <span className="inline-flex items-center gap-1">
              <CalendarClock className="h-3.5 w-3.5" /> Opens {dayMonth(course.opens)}
            </span>
          )}
          {course.status === "past" && (
            <span className="inline-flex items-center gap-1">
              <Lock className="h-3.5 w-3.5" /> Read-only
            </span>
          )}
          <TasksLeft tasks={tasks} today={today} />
          {course.confirm && <ToConfirmFlag id={course.confirm} link={false} />}
        </p>
      </div>
    </Link>
  );
}

export default function CourseCard({ course, tasks = [], today }: { course: Course; tasks?: Task[]; today: string }) {
  return (
    <Link
      href={`/courses/${course.id}`}
      className={`group flex flex-col overflow-hidden rounded-xl bg-white ${course.status === "past" ? "opacity-90 saturate-[.6]" : ""} shadow-[0_1px_3px_rgba(30,14,42,0.06)] ring-1 ring-heather-100 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-heather-200`}
    >
      <div className="relative aspect-[5/2]">
        <CourseImage course={course} kind="card" className="h-full w-full" />
        <span className="absolute left-3 top-3 rounded-md bg-white/90 px-2 py-0.5 text-xs font-bold tracking-wide text-aub-950">{course.code}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-[17px] font-semibold leading-snug text-aub-950 group-hover:underline">{course.title}</h3>
        <p className="mt-1 text-xs font-semibold text-heather-600">
          {course.termLabel}
          {course.credits ? ` · ${course.credits} credits` : ""}
        </p>
        {course.confirm && (
          <span className="mt-2">
            <ToConfirmFlag id={course.confirm} link={false} />
          </span>
        )}
        <div className="mt-auto flex flex-wrap gap-2 pt-4 text-xs font-semibold">
          {course.status === "upcoming" && course.opens && (
            <span className="inline-flex items-center gap-1 text-heather-700">
              <CalendarClock className="h-3.5 w-3.5" /> Opens {dayMonth(course.opens)}
            </span>
          )}
          <TasksLeft tasks={tasks} today={today} />
          {course.status === "past" && (
            <span className="inline-flex items-center gap-1 text-heather-700">
              <Lock className="h-3.5 w-3.5" /> Finished · read-only
            </span>
          )}
          {course.status === "current" && tasks.length === 0 && (
            <span className="inline-flex items-center gap-1 text-heather-700">
              <BookOpen className="h-3.5 w-3.5" /> Open now
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
