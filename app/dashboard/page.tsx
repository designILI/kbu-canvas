import Link from "next/link";
import type { Metadata } from "next";
import {
  CalendarDays,
  ClipboardList,
  MessageSquareText,
  GraduationCap,
} from "lucide-react";
import { ArrangeCourses, CourseGrid } from "@/components/CourseGrid";
import ComingUp from "@/components/ComingUp";
import TaskList from "@/components/TaskList";
import Tour from "@/components/Tour";
import PhotoPrompt from "@/components/PhotoPrompt";
import { DueNotice, OnboardingProgress } from "@/components/Progress";
import { Card, SectionTitle, ToConfirmFlag } from "@/components/ui";
import { appToday, programme } from "@/lib/mock/data";
import { current, currentView } from "@/lib/currentStudent";
import { redirect } from "next/navigation";
import { outlineFor, resultsFor } from "@/lib/mock/courseContent";
import { dayMonth, daysUntil, greeting } from "@/lib/format";

export const metadata: Metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const view = await currentView();
  if (view === "ta") redirect("/ta");
  if (view === "none") redirect("/welcome");
  const today = appToday();
  const { student, courses, tasks, events, highlight, onboardingId } =
    await current();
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
      return (o?.assignments ?? [])
        .filter((a) => r[a.id]?.feedback)
        .map((a) => ({ course: c, a, r: r[a.id] }));
    })
    .sort((x, y) => (y.r.returned ?? "").localeCompare(x.r.returned ?? ""))
    .slice(0, 2);
  const gradesCourse = feedback[0]?.course;
  const auditing = student.batch === "Audit student";
  const tasksBy = Object.fromEntries(
    courses.map((c) => [c.id, tasks.filter((t) => t.courseId === c.id)]),
  );
  const shownCourses = [...currentCourses, ...upcoming, ...past];
  const upcomingEvents = events
    .filter((e) => daysUntil(e.when, today) >= 0)
    .slice(0, 3);

  return (
    // Phone: welcome, then To Do and Coming Up, then the courses. Computer: courses on the left, the same To Do and
    // Coming Up column on the right (the grid puts the right column beside both).
    <div className="grid gap-8 px-6 py-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] lg:px-8">
      <Tour kind="student" auto />
      {/* Welcome: light and short; the courses below are the main thing */}
      <div className="min-w-0 lg:col-start-1 lg:row-start-1">
        <section className="rounded-2xl bg-white p-5 shadow-[0_1px_3px_rgba(30,14,42,0.06)] ring-1 ring-heather-100 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm text-heather-600">{greeting(today)},</p>
              <h1 className="mt-0.5 text-2xl font-semibold text-aub-950 sm:text-3xl">
                {student.name}
              </h1>
              <p className="mt-1 text-sm text-heather-700">
                {auditing
                  ? `${programme.code} · Audit student`
                  : `${programme.code} · ${student.batch} · Year ${student.year}`}
              </p>
              <DueNotice tasks={tasks} today={today} checklistPath={checklistPath} />
            </div>
            <div className="shrink-0 rounded-xl bg-cream-100 px-4 py-3 sm:max-w-xs sm:text-right">
              <p className="text-sm text-aub-950">
                <span className="font-display text-2xl font-semibold text-rose-700">
                  {highlight.value}
                </span>{" "}
                {highlight.label}
              </p>
              <p className="mt-0.5 text-xs text-heather-600">
                {highlight.sub}{" "}
                {highlight.confirm && <ToConfirmFlag id={highlight.confirm} />}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Right column */}
      <aside className="min-w-0 space-y-5 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <Card className="p-4">
          <SectionTitle
            icon={<ClipboardList className="h-4 w-4 text-rose-500" />}
          >
            To Do
          </SectionTitle>
          <TaskList
            tasks={tasks}
            today={today}
            checklistPath={checklistPath}
            limit={3}
          />
        </Card>
        <Card className="p-4">
          <SectionTitle
            icon={<CalendarDays className="h-4 w-4 text-rose-500" />}
            action={
              <Link
                href="/calendar"
                className="text-xs font-semibold text-heather-700 hover:underline"
              >
                View calendar
              </Link>
            }
          >
            Coming Up
          </SectionTitle>
          <ComingUp events={upcomingEvents} />
        </Card>
        {!auditing && feedback.length > 0 && (
          <Card className="p-4">
            <SectionTitle
              icon={<MessageSquareText className="h-4 w-4 text-rose-500" />}
            >
              Recent Feedback
            </SectionTitle>
            {feedback.length ? (
              <ul className="space-y-3">
                {feedback.map(({ course, a, r }) => (
                  <li key={course.id + a.id}>
                    <Link
                      href={`/courses/${course.id}/assignments/${a.id}`}
                      className="block rounded-lg p-2 -m-2 hover:bg-cream-100"
                    >
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold leading-snug">
                          {a.title}
                        </span>
                        {r.score != null && (
                          <span className="font-display text-lg font-semibold">
                            {r.score}%
                          </span>
                        )}
                      </span>
                      <span className="block text-xs text-heather-600">
                        {course.code} · {r.by} ·{" "}
                        {r.returned ? dayMonth(r.returned) : ""}
                      </span>
                      <span className="mt-1 line-clamp-2 block text-sm text-aub-900">
                        {r.feedback}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </Card>
        )}
        {gradesCourse && !auditing && (
          <Link
            href={`/courses/${gradesCourse.id}/grades`}
            className={`flex items-center justify-center gap-2 rounded-lg border border-heather-200 bg-white px-4 py-2.5 text-sm font-semibold text-aub-950 hover:bg-heather-50`}
          >
            <GraduationCap className="h-4 w-4" /> View grades
          </Link>
        )}
      </aside>

      <div className="min-w-0 space-y-8 lg:col-start-1 lg:row-start-2">
        {onboardingCourse?.status === "current" ? (
          <OnboardingProgress
            tasks={onboardingTasks}
            today={today}
            href={`/courses/${onboardingId}`}
          >
            <PhotoPrompt inline />
          </OnboardingProgress>
        ) : (
          <PhotoPrompt />
        )}

        <section className={auditing && !currentCourses.length ? "hidden" : ""}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Open now</h2>
            <ArrangeCourses />
          </div>
          <CourseGrid
            courses={currentCourses}
            all={shownCourses}
            tasks={tasksBy}
            today={today}
          />
        </section>

        <section>
          <h2 className="mb-1 text-xl font-semibold">Coming next</h2>
          <p className="mb-3 text-sm text-heather-700">
            Term by term. You can preview a course before it opens.
          </p>
          <CourseGrid
            courses={upcoming}
            all={shownCourses}
            tasks={tasksBy}
            today={today}
            compact
          />
        </section>

        {past.length > 0 && (
          <section>
            <h2 className="mb-1 text-xl font-semibold">Finished</h2>
            <p className="mb-3 text-sm text-heather-700">
              Your past courses stay open to read, but can no longer be changed.
            </p>
            <CourseGrid
              courses={past}
              all={shownCourses}
              tasks={tasksBy}
              today={today}
              compact
            />
          </section>
        )}
      </div>
    </div>
  );
}
