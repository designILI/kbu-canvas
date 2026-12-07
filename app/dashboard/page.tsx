import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, CalendarDays, ClipboardList, MessageSquareText, GraduationCap } from "lucide-react";
import CourseCard from "@/components/CourseCard";
import ComingUp from "@/components/ComingUp";
import MountainBand from "@/components/MountainBand";
import TaskList from "@/components/TaskList";
import { Card, SampleTag, SectionTitle } from "@/components/ui";
import { SAMPLE_TODAY, courses, events, myTasks, programme, student, terms } from "@/lib/mock/data";
import { daysUntil, greeting, shortDate } from "@/lib/format";

export const metadata: Metadata = { title: "Dashboard" };

export default function Dashboard() {
  const today = SAMPLE_TODAY;
  const all = myTasks();
  const onboarding = all.filter((t) => t.courseId === "mel-onboarding");
  const onboardingDone = onboarding.filter((t) => t.done).length;
  const open = all.filter((t) => !t.done);
  const firstTerm = terms[0];
  const daysToTerm = daysUntil(firstTerm.starts, today);
  const current = courses.filter((c) => c.status === "current");
  const upcoming = courses.filter((c) => c.status === "upcoming");
  const left = (courseId: string) => open.filter((t) => t.courseId === courseId).length;
  const upcomingEvents = events.filter((e) => daysUntil(e.when, today) >= 0).slice(0, 4);

  return (
    <div className="flex flex-col gap-8 px-6 py-6 lg:flex-row lg:px-8">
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
              Cohort {student.cohort} · Year {student.year}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="rounded-lg bg-white/10 px-3 py-2 text-sm">
                <span className="font-display text-2xl font-semibold text-rose-200">{daysToTerm}</span> days until{" "}
                {firstTerm.label.split(" · ")[1]} · {shortDate(firstTerm.starts)}
              </span>
            </div>
          </div>
        </section>

        {/* Onboarding progress */}
        <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-rose-100 text-rose-700">
            <ClipboardList className="h-5 w-5" />
          </span>
          <div className="flex-1">
            <p className="font-semibold">
              Onboarding: {onboardingDone} of {onboarding.length} tasks done
            </p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-heather-100">
              <div className="h-full rounded-full bg-rose-500" style={{ width: `${(onboardingDone / onboarding.length) * 100}%` }} />
            </div>
          </div>
          <Link
            href="/courses/mel-onboarding"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-aub-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-aub-800"
          >
            Continue onboarding <ArrowRight className="h-4 w-4" />
          </Link>
        </Card>

        {/* Courses */}
        <section>
          <div className="mb-3 flex items-center gap-3">
            <h2 className="text-xl font-semibold">Open now</h2>
            <SampleTag />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {current.map((c) => (
              <CourseCard key={c.id} course={c} tasksLeft={left(c.id)} />
            ))}
          </div>
        </section>

        <section>
          <div className="mb-1 flex items-center gap-3">
            <h2 className="text-xl font-semibold">Starting {shortDate(firstTerm.starts)}</h2>
            <SampleTag />
          </div>
          <p className="mb-3 text-sm text-heather-700">{firstTerm.label}: you can preview these courses before they open.</p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {upcoming.map((c) => (
              <CourseCard key={c.id} course={c} tasksLeft={left(c.id)} />
            ))}
          </div>
        </section>
      </div>

      {/* Right column */}
      <aside className="shrink-0 space-y-5 lg:w-80">
        <Card className="p-4">
          <SectionTitle icon={<ClipboardList className="h-4 w-4 text-rose-500" />}>To Do</SectionTitle>
          <TaskList tasks={open.slice(0, 5)} today={today} />
          {open.length > 5 && (
            <Link href="/courses/mel-onboarding/checklist" className="mt-2 block px-2 text-sm font-semibold text-heather-700 hover:underline">
              {open.length - 5} more
            </Link>
          )}
        </Card>
        <Card className="p-4">
          <SectionTitle
            icon={<CalendarDays className="h-4 w-4 text-rose-500" />}
            action={
              <Link href="/soon/calendar" className="text-xs font-semibold text-heather-700 hover:underline">
                View calendar
              </Link>
            }
          >
            Coming Up
          </SectionTitle>
          <ComingUp events={upcomingEvents} />
        </Card>
        <Card className="p-4">
          <SectionTitle icon={<MessageSquareText className="h-4 w-4 text-rose-500" />}>Recent Feedback</SectionTitle>
          <p className="text-sm text-heather-600">Nothing yet. Feedback on your work will appear here.</p>
        </Card>
        <Link
          href="/soon/grades"
          className="flex items-center justify-center gap-2 rounded-lg border border-heather-200 bg-white px-4 py-2.5 text-sm font-semibold text-aub-950 hover:bg-heather-50"
        >
          <GraduationCap className="h-4 w-4" /> View grades
        </Link>
      </aside>
    </div>
  );
}
