import Link from "next/link";
import { ArrowRight, CalendarDays, CircleCheckBig, ClipboardCheck, Compass, LifeBuoy, Mail, Mountain, PlayCircle, Rocket } from "lucide-react";
import type { Course, StudentData } from "@/lib/types";
import CourseShell from "./CourseShell";
import ComingUp from "./ComingUp";
import MountainBand from "./MountainBand";
import TaskList from "./TaskList";
import { DoneCount, RingCard, UpcomingDeadlines } from "./Progress";
import { Card, SectionTitle, ToConfirmFlag } from "./ui";
import { SAMPLE_TODAY, term1 } from "@/lib/mock/data";
import { daysUntil, shortDate } from "@/lib/format";

const SITE_MAP = [
  { slug: "onboarding", title: "Onboarding", icon: Rocket, text: "Get set up: orientation, online classes, your journal, Google Drive, documents, fees and getting to KBU." },
  { slug: "get-to-know-kbu", title: "Get to Know KBU", icon: Compass, text: "Your programme, faculty and Teaching Assistants (TAs), and the offices that support you." },
  { slug: "support", title: "Support & Contacts", icon: LifeBuoy, text: "Who to contact for what. No question is too small; please reach out." },
];

export default function OnboardingHome({ course, data }: { course: Course; data: StudentData }) {
  const today = SAMPLE_TODAY;
  const tasks = data.tasks.filter((t) => t.season === "onboarding"); // as on Your Checklist
  const checklist = `/courses/${course.id}/checklist`;
  const finished = course.status === "past";
  const orientationDays = data.events.filter((e) => e.courseId === course.id);
  const firstDay = orientationDays[0];
  const courseEvents = orientationDays.filter((e) => daysUntil(e.when, today) >= 0).slice(0, 3);

  const side = (
    <>
      <Card className="p-4">
        <RingCard tasks={tasks} today={today} />
      </Card>
      {!finished && (
        <Card className="p-4">
          <SectionTitle icon={<ClipboardCheck className="h-4 w-4 text-rose-500" />}>Next to do</SectionTitle>
          <TaskList tasks={tasks} today={today} checklistPath={checklist} limit={3} showCourse={false} />
        </Card>
      )}
      <Card className="p-4">
        <SectionTitle icon={<CalendarDays className="h-4 w-4 text-rose-500" />}>{finished ? "Your orientation" : "Coming Up"}</SectionTitle>
        <ComingUp events={finished ? orientationDays.slice(0, 3) : courseEvents} />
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
            <span className="text-xs font-bold uppercase tracking-wider text-rose-200">
              MEL · {data.student.batch} · {data.student.cohort}
            </span>
            <h1 className="mt-2 text-3xl font-semibold">{course.title}</h1>
            <p className="mt-2 text-sm text-heather-200">
              {finished ? (
                "Your onboarding is complete. This course stays open so you can look back at it."
              ) : (
                <>
                  Everything to do before Orientation begins on {firstDay ? shortDate(firstDay.when) : "–"}, and Term 1 on {shortDate(term1.starts)}.{" "}
                  {firstDay?.confirm && <ToConfirmFlag id={firstDay.confirm} tone="dark" />}
                </>
              )}
            </p>
          </div>
        </section>

        {/* Tasks and deadlines */}
        <Card className="grid gap-6 p-5 md:grid-cols-[minmax(0,15rem)_1fr]">
          <div className="flex flex-col justify-center gap-3 rounded-xl bg-cream-100 p-5 text-center">
            <p className="text-sm font-semibold text-aub-800">Your tasks and deadlines</p>
            <Link href={checklist} className="inline-flex items-center justify-center gap-2 rounded-lg bg-aub-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-aub-800">
              <ClipboardCheck className="h-4 w-4" /> Your Checklist
            </Link>
            <DoneCount tasks={tasks} today={today} />
          </div>
          <div>
            <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold">
              {finished ? <CircleCheckBig className="h-5 w-5 text-ok-600" /> : <CalendarDays className="h-5 w-5 text-rose-500" />}
              {finished ? "All done" : "Upcoming deadlines"}
              {!finished && <ToConfirmFlag id="onboarding-tasks" />}
            </h2>
            <UpcomingDeadlines tasks={tasks} today={today} href={checklist} />
          </div>
        </Card>

        {/* Welcome */}
        <Card className="overflow-hidden">
          {/* heather, not rose: white text on rose is too faint to read */}
          <div className="flex items-center gap-2 bg-heather-600 px-5 py-2.5 text-white">
            <Mountain className="h-5 w-5" />
            <h2 className="text-lg font-semibold">Welcome to Khangchendzonga Buddhist University</h2>
          </div>
          <div className="space-y-3 p-5 text-[15px] leading-relaxed text-aub-900">
            <p className="font-display text-lg italic text-heather-700">“Rooted in Himalayan wisdom. Shaping leaders for a just and sustainable world.”</p>
            <p>
              This onboarding course brings together everything you need before your first course: what to do and by when, how to get set up for
              orientation and online classes, the people and offices of KBU, and who to ask for help.
            </p>
            <p>
              Start with <strong>Your Checklist</strong>, then explore the <strong>Onboarding</strong> toolkit. You can come back to this page at any time.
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
            <h2 className="text-lg font-semibold">
              Welcome video <ToConfirmFlag id="welcome-video" />
            </h2>
            <p className="mt-1 text-sm text-heather-700">A short tour of KBU Canvas and this onboarding course from the MEL team. The video and its transcript will be added here.</p>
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
              KBU sends important information to your <strong>KBU email</strong>. Please check it at least every two days and act on what it asks.{" "}
              <ToConfirmFlag id="google-workspace" />
            </p>
          </div>
        </Card>
      </div>
    </CourseShell>
  );
}
