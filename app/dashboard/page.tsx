import Link from "next/link";
import type { Metadata } from "next";
import { CalendarDays, ClipboardList, MessageSquareText, GraduationCap } from "lucide-react";
import CourseCard from "@/components/CourseCard";
import ComingUp from "@/components/ComingUp";
import MountainBand from "@/components/MountainBand";
import TaskList from "@/components/TaskList";
import Tour from "@/components/Tour";
import { OnboardingProgress } from "@/components/Progress";
import { Card, SectionTitle, ToConfirmFlag } from "@/components/ui";
import { SAMPLE_TODAY, programme } from "@/lib/mock/data";
import { current, currentView } from "@/lib/currentStudent";
import { redirect } from "next/navigation";
import { outlineFor, resultsFor } from "@/lib/mock/courseContent";
import { dayMonth, daysUntil, greeting } from "@/lib/format";

export const metadata: Metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const view = await currentView();
  if (view === "ta") redirect("/ta");
  if (view === "none") redirect("/welcome");
  const today = SAMPLE_TODAY;
  const { student, courses, tasks, events, highlight, onboardingId } = await current();
  const onboardingCourse = courses.find((c) => c.id === onboardingId);
  const onboardingTasks = tasks.filter((t) => t.season === "onboarding");
  const checklistPath = `/courses/${onboardingId}/checklist`;
  const currentCourses = courses.filter((c) => c.status === "current");
  const upcoming = courses.filter((c) => c.status === "upcoming");
  const past = courses.filter((c) => c.status === "past");
  // Latest feedback from any course with grades (sample data).
  const feedback = courses
    .flatMap((c) => {
      const o = outlineFor(c);
      const r = resultsFor(c);
      return (o?.assignments ?? []).filter((a) => r[a.id]?.feedback).map((a) => ({ course: c, a, r: r[a.id] }));
    })
    .sort((x, y) => (y.r.returned ?? "").localeCompare(x.r.returned ?? ""))
    .slice(0, 2);
  const gradesCourse = feedback[0]?.course;
  const auditing = student.batch === "Audit student";
  const tasksOf = (courseId: string) => tasks.filter((t) => t.courseId === courseId);
  const upcomingEvents = events.filter((e) => daysUntil(e.when, today) >= 0).slice(0, 4);

  return (
    <div className="flex flex-col gap-8 px-6 py-6 lg:flex-row lg:px-8">
      <Tour kind="student" auto />
      <div className="min-w-0 flex-1 space-y-8">
        {/* Welcome */}
        <section className="relative overflow-hidden rounded-2xl bg-aub-950 text-white">
          <MountainBand palette={0} sky="#1e0e2a" className="absolute inset-y-0 right-0 hidden h-full w-[46%] opacity-90 sm:block" />
          <div className="relative max-w-[58%] min-w-[280px] p-6 sm:p-7">
            <p className="text-sm font-semibold text-rose-200">{greeting(today)},</p>
            <h1 className="mt-1 text-3xl font-semibold">{student.name}</h1>
            <p className="mt-2 text-sm text-heather-200">
              {programme.code} · {programme.name}
              <br />
              {student.batch === "Audit student" ? "Audit student: you read and take part, without hand-ins or grades" : `${student.batch} · ${student.cohort} intake · Year ${student.year}`}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="rounded-lg bg-white/10 px-3 py-2 text-sm">
                <span className="font-display text-2xl font-semibold text-rose-200">{highlight.value}</span> {highlight.label}
              </span>
              <span className="text-sm text-heather-200">{highlight.sub}</span>
              {highlight.confirm && <ToConfirmFlag id={highlight.confirm} tone="dark" />}
            </div>
          </div>
        </section>

        {onboardingCourse?.status === "current" && <OnboardingProgress tasks={onboardingTasks} today={today} href={`/courses/${onboardingId}`} />}

        <section className={auditing && !currentCourses.length ? "hidden" : ""}>
          <h2 className="mb-3 text-xl font-semibold">Open now</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {currentCourses.map((c) => (
              <CourseCard key={c.id} course={c} tasks={tasksOf(c.id)} today={today} />
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-1 text-xl font-semibold">Coming next</h2>
          <p className="mb-3 text-sm text-heather-700">Term by term. You can preview a course before it opens.</p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {upcoming.map((c) => (
              <CourseCard key={c.id} course={c} tasks={tasksOf(c.id)} today={today} />
            ))}
          </div>
        </section>

        {past.length > 0 && (
          <section>
            <h2 className="mb-1 text-xl font-semibold">Finished</h2>
            <p className="mb-3 text-sm text-heather-700">Your past courses stay open to read, but can no longer be changed.</p>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {past.map((c) => (
                <CourseCard key={c.id} course={c} tasks={tasksOf(c.id)} today={today} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Right column */}
      <aside className="shrink-0 space-y-5 lg:w-80">
        <Card className="p-4">
          <SectionTitle icon={<ClipboardList className="h-4 w-4 text-rose-500" />}>To Do</SectionTitle>
          <TaskList tasks={tasks} today={today} checklistPath={checklistPath} />
        </Card>
        <Card className="p-4">
          <SectionTitle
            icon={<CalendarDays className="h-4 w-4 text-rose-500" />}
            action={
              <Link href="/calendar" className="text-xs font-semibold text-heather-700 hover:underline">
                View calendar
              </Link>
            }
          >
            Coming Up
          </SectionTitle>
          <ComingUp events={upcomingEvents} />
        </Card>
        <Card className={`p-4 ${auditing ? "hidden" : ""}`}>
          <SectionTitle icon={<MessageSquareText className="h-4 w-4 text-rose-500" />}>Recent Feedback</SectionTitle>
          {feedback.length ? (
            <ul className="space-y-3">
              {feedback.map(({ course, a, r }) => (
                <li key={course.id + a.id}>
                  <Link href={`/courses/${course.id}/assignments/${a.id}`} className="block rounded-lg p-2 -m-2 hover:bg-cream-100">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold leading-snug">{a.title}</span>
                      {r.score != null && <span className="font-display text-lg font-semibold">{r.score}%</span>}
                    </span>
                    <span className="block text-xs text-heather-600">
                      {course.code} · {r.by} · {r.returned ? dayMonth(r.returned) : ""}
                    </span>
                    <span className="mt-1 line-clamp-2 block text-sm text-aub-900">{r.feedback}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-heather-600">
              {past.length ? "Feedback on your finished courses will appear here once grades are added." : "Nothing yet. Feedback on your work will appear here."}
            </p>
          )}
        </Card>
        <Link
          href={gradesCourse ? `/courses/${gradesCourse.id}/grades` : "/soon/grades"}
          className={`${auditing ? "hidden" : "flex"} items-center justify-center gap-2 rounded-lg border border-heather-200 bg-white px-4 py-2.5 text-sm font-semibold text-aub-950 hover:bg-heather-50`}
        >
          <GraduationCap className="h-4 w-4" /> View grades
        </Link>
      </aside>
    </div>
  );
}
