import Link from "next/link";
import { ArrowRight, CalendarDays, CircleAlert, ClipboardCheck, Compass, LifeBuoy, Mail, Mountain, PlayCircle, Rocket } from "lucide-react";
import type { Course } from "@/lib/types";
import CourseShell from "./CourseShell";
import ComingUp from "./ComingUp";
import MountainBand from "./MountainBand";
import ProgressRing from "./ProgressRing";
import TaskList from "./TaskList";
import { Card, SampleTag, SectionTitle } from "./ui";
import { SAMPLE_TODAY, events, myTasks, terms } from "@/lib/mock/data";
import { daysUntil, dayMonth, shortDate } from "@/lib/format";

const SITE_MAP = [
  {
    slug: "onboarding",
    title: "Onboarding",
    icon: Rocket,
    text: "Get set up: documents, ABC ID, ID card, technology, fees and travel to Pangthang.",
  },
  {
    slug: "get-to-know-kbu",
    title: "Get to Know KBU",
    icon: Compass,
    text: "Your programme, the Foundations year, faculty and Teaching Fellows, library and offices.",
  },
  {
    slug: "support",
    title: "Support & Contacts",
    icon: LifeBuoy,
    text: "Who to contact for what. No question is too small; please reach out.",
  },
];

export default function OnboardingHome({ course }: { course: Course }) {
  const today = SAMPLE_TODAY;
  const tasks = myTasks().filter((t) => t.courseId === course.id);
  const done = tasks.filter((t) => t.done).length;
  const open = tasks.filter((t) => !t.done);
  const overdue = open.filter((t) => daysUntil(t.due, today) < 0).length;
  const term = terms[0];
  const courseEvents = events.filter((e) => daysUntil(e.when, today) >= 0).slice(0, 3);

  const side = (
    <>
      <Card className="flex items-center gap-4 p-4">
        <ProgressRing done={done} total={tasks.length} />
        <div>
          <p className="font-semibold">Your onboarding</p>
          <p className="text-sm text-heather-700">{tasks.length - done} tasks left</p>
          {overdue > 0 && <p className="text-sm font-semibold text-due-600">{overdue} overdue</p>}
        </div>
      </Card>
      <Card className="p-4">
        <SectionTitle icon={<ClipboardCheck className="h-4 w-4 text-rose-500" />}>Next to do</SectionTitle>
        <TaskList tasks={open.slice(0, 3)} today={today} showCourse={false} />
      </Card>
      <Card className="p-4">
        <SectionTitle icon={<CalendarDays className="h-4 w-4 text-rose-500" />}>Coming Up</SectionTitle>
        <ComingUp events={courseEvents} />
      </Card>
    </>
  );

  return (
    <CourseShell course={course} active="" pageLabel="Home" side={side}>
      <div className="space-y-6">
        {/* Banner */}
        <section className="relative overflow-hidden rounded-2xl bg-aub-950 text-white">
          <MountainBand palette={2} sky="#1e0e2a" className="absolute inset-y-0 right-0 hidden h-full w-2/5 sm:block" />
          <div className="relative p-6 sm:max-w-[62%] sm:p-7">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-200">MEL · Cohort 2027</span>
              <span className="rounded border border-dashed border-rose-200/60 px-1.5 py-px text-[10px] font-bold uppercase tracking-wider text-rose-200">Sample</span>
            </div>
            <h1 className="mt-2 text-3xl font-semibold">{course.title}</h1>
            <p className="mt-2 text-sm text-heather-200">
              Everything to do before {term.label.split(" · ")[1]} begins on {shortDate(term.starts)}.
            </p>
          </div>
        </section>

        {/* Tasks and deadlines */}
        <Card className="grid gap-6 p-5 md:grid-cols-[minmax(0,15rem)_1fr]">
          <div className="flex flex-col justify-center gap-3 rounded-xl bg-cream-100 p-5 text-center">
            <p className="text-sm font-semibold text-aub-800">Your tasks and deadlines</p>
            <Link
              href={`/courses/${course.id}/checklist`}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-aub-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-aub-800"
            >
              <ClipboardCheck className="h-4 w-4" /> Your Checklist
            </Link>
            <p className="text-xs text-heather-700">
              {done} of {tasks.length} done
              {overdue > 0 && <span className="font-semibold text-due-600"> · {overdue} overdue</span>}
            </p>
          </div>
          <div>
            <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold">
              <CalendarDays className="h-5 w-5 text-rose-500" /> Upcoming deadlines
            </h2>
            <ul className="divide-y divide-heather-100">
              {open.slice(0, 5).map((t) => {
                const late = daysUntil(t.due, today) < 0;
                return (
                  <li key={t.id} className="flex items-baseline gap-3 py-2">
                    <span className={`w-16 shrink-0 text-sm font-bold ${late ? "text-due-600" : "text-aub-800"}`}>{dayMonth(t.due)}</span>
                    <span className="min-w-0 text-sm">
                      <Link href={`/courses/${course.id}/checklist`} className="font-semibold text-aub-950 hover:underline">
                        {t.title}
                      </Link>
                      {late && (
                        <span className="ml-2 inline-flex items-center gap-1 text-xs font-semibold text-due-600">
                          <CircleAlert className="h-3 w-3" /> overdue
                        </span>
                      )}
                      <span className="block text-xs text-heather-600">{t.hint}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </Card>

        {/* Welcome */}
        <Card className="overflow-hidden">
          <div className="flex items-center gap-2 bg-heather-600 px-5 py-2.5 text-white">
            {/* heather, not rose: white text on rose is too faint to read */}
            <Mountain className="h-5 w-5" />
            <h2 className="text-lg font-semibold">Welcome to Khangchendzonga Buddhist University</h2>
          </div>
          <div className="space-y-3 p-5 text-[15px] leading-relaxed text-aub-900">
            <p className="font-display text-lg italic text-heather-700">
              “Rooted in Himalayan wisdom. Shaping leaders for a just and sustainable world.”
            </p>
            <p>
              This onboarding course brings together everything you need before your first term: what to do and by when, how to
              get set up, the people and offices of KBU, and who to ask for help.
            </p>
            <p>
              Start with <strong>Your Checklist</strong>. Each task says what to do and by when, and you can come back to this
              page at any time. <SampleTag />
            </p>
          </div>
        </Card>

        {/* Site map */}
        <section>
          <h2 className="mb-3 text-lg font-semibold">Find your way</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {SITE_MAP.map(({ slug, title, icon: Icon, text }) => (
              <Link
                key={slug}
                href={`/courses/${course.id}/${slug}`}
                className="group flex flex-col rounded-xl bg-white p-5 ring-1 ring-heather-100 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-rose-200"
              >
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-heather-100 text-heather-700 group-hover:bg-rose-100 group-hover:text-rose-700">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="mt-3 flex items-center gap-1 font-display text-lg font-semibold text-aub-950">
                  {title} <ArrowRight className="h-4 w-4 opacity-0 transition group-hover:opacity-100" />
                </span>
                <span className="mt-1 text-sm text-heather-700">{text}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* Welcome video */}
        <Card className="grid gap-5 p-5 md:grid-cols-[minmax(0,1.2fr)_1fr] md:items-center">
          <div className="relative aspect-video overflow-hidden rounded-xl bg-aub-950">
            <MountainBand palette={5} sky="#281734" className="absolute inset-x-0 bottom-0 h-1/2 w-full opacity-70" />
            <PlayCircle className="absolute left-1/2 top-[38%] h-14 w-14 -translate-x-1/2 -translate-y-1/2 text-cream-50" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Welcome video</h2>
            <p className="mt-1 text-sm text-heather-700">
              A short tour of KBU Canvas and this onboarding course from the MEL team. The video and its transcript will be added
              here.
            </p>
          </div>
        </Card>

        {/* Communications */}
        <Card className="flex gap-4 p-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-peach-100 text-aub-800">
            <Mail className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold">Important messages</h2>
            <p className="mt-1 text-sm text-heather-700">
              KBU sends important information to your <strong>KBU email</strong>. Please check it at least every two days and act on
              what it asks.
            </p>
          </div>
        </Card>
      </div>
    </CourseShell>
  );
}
