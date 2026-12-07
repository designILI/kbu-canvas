import Link from "next/link";
import { CircleAlert, ClipboardCheck } from "lucide-react";
import type { Task } from "@/lib/types";
import { courseById } from "@/lib/mock/data";
import { daysUntil, dueLabel } from "@/lib/format";

/** To Do list: overdue first, then by due date. */
export default function TaskList({ tasks, today, showCourse = true }: { tasks: Task[]; today: string; showCourse?: boolean }) {
  if (!tasks.length) return <p className="text-sm text-heather-600">Nothing to do right now.</p>;
  return (
    <ul className="space-y-1">
      {tasks.map((t) => {
        const overdue = daysUntil(t.due, today) < 0;
        const course = courseById(t.courseId);
        return (
          <li key={t.id}>
            <Link
              href={`/courses/${t.courseId}/checklist`}
              className="group flex gap-3 rounded-lg px-2 py-2 hover:bg-heather-50"
            >
              <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full ${overdue ? "bg-due-50 text-due-600" : "bg-rose-50 text-rose-700"}`}>
                {overdue ? <CircleAlert className="h-4 w-4" /> : <ClipboardCheck className="h-4 w-4" />}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold leading-snug text-aub-950 group-hover:underline">{t.title}</span>
                {showCourse && course && <span className="block text-xs text-heather-600">{course.code}</span>}
                <span className={`block text-xs font-semibold ${overdue ? "text-due-600" : "text-heather-700"}`}>{dueLabel(t.due, today)}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
