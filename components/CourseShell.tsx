import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import type { Course } from "@/lib/types";
import { courseMenu } from "@/lib/courseMenu";

/** Breadcrumb + the course's own menu, around a course page. */
export default function CourseShell({
  course,
  active,
  pageLabel,
  side,
  children,
}: {
  course: Course;
  active: string;
  pageLabel: string;
  side?: ReactNode;
  children: ReactNode;
}) {
  const menu = courseMenu(course.kind);
  return (
    <div>
      <div className="border-b border-heather-100 bg-white/70 px-6 py-3 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
          <Link href={`/courses/${course.id}`} className="font-semibold text-heather-700 hover:underline">
            {course.title}
          </Link>
          <ChevronRight className="h-4 w-4 text-heather-400" />
          <span className="text-aub-950">{pageLabel}</span>
        </nav>
      </div>
      <div className="flex flex-col gap-6 px-6 py-6 lg:flex-row lg:px-8">
        <nav aria-label="Course" className="shrink-0 lg:w-48">
          <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-heather-500">{course.termLabel}</p>
          <ul className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
            {menu.map((m) => {
              const on = m.slug === active;
              return (
                <li key={m.slug} className="shrink-0">
                  <Link
                    href={`/courses/${course.id}${m.slug ? "/" + m.slug : ""}`}
                    aria-current={on ? "page" : undefined}
                    className={`block rounded-md border-l-[3px] px-3 py-1.5 text-sm ${
                      on ? "border-rose-500 bg-rose-50 font-bold text-aub-950" : "border-transparent text-heather-700 hover:bg-heather-50 hover:text-aub-950"
                    }`}
                  >
                    {m.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="min-w-0 flex-1">{children}</div>
        {side && <aside className="shrink-0 space-y-5 lg:w-72">{side}</aside>}
      </div>
    </div>
  );
}
