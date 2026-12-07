"use client";
// Prototype: the Teaching Assistant's home. Lists the TA's course runs with what needs attention.
import Link from "next/link";
import { ArrowRight, CalendarClock, ClipboardCheck, Eye, Pencil, UserCog, Image as ImageIcon } from "lucide-react";
import type { Course } from "@/lib/types";
import { ME, applyEdits, assignmentsFor, outlineFor, resultsFor, sessionsFor } from "@/lib/mock/courseContent";
import { useAllEdits } from "@/lib/edits";
import { useAllHandIns, useHandIns } from "@/lib/submissions";
import { useSession } from "../Session";
import { weekdayDate, time } from "@/lib/format";
import MountainBand from "../MountainBand";
import CourseImage from "../CourseImage";
import { PreviewButton } from "./bits";

type Run = { course: Course; batch: string };

const GROUPS: { status: Course["status"]; title: string }[] = [
  { status: "current", title: "Running now" },
  { status: "upcoming", title: "Coming next: get them ready" },
  { status: "past", title: "Finished" },
];

export default function TaHome({ runs, plain = [] }: { runs: Run[]; plain?: Run[] }) {
  const edits = useAllEdits();
  const hand = useHandIns();
  const every = useAllHandIns();
  const { live } = useSession();
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-6 py-6 lg:px-8">
      <section className="relative overflow-hidden rounded-2xl bg-heather-600 text-white">
        <MountainBand palette={3} sky="#6f5c7b" className="absolute inset-y-0 right-0 hidden h-full w-2/5 sm:block" />
        <div className="relative p-6 sm:max-w-[62%] sm:p-7">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cream-100">
            <UserCog className="h-4 w-4" /> {live ? "Teaching" : "Teaching Assistant · prototype"}
          </span>
          <h1 className="mt-2 text-3xl font-semibold">Your courses</h1>
          <p className="mt-2 text-sm text-cream-100">
            Edit sessions, readings and assignments for each batch, post announcements, and grade hand-ins.{" "}
            {live ? "Students see your changes as soon as you save." : "In this prototype your changes are saved on this device, and the student pages on this device show them straight away."}
          </p>
        </div>
      </section>

      {GROUPS.map((g) => {
        const list = runs.filter((r) => r.course.status === g.status);
        if (!list.length) return null;
        return (
          <section key={g.status}>
            <h2 className="mb-3 text-lg font-semibold">{g.title}</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {list.map(({ course, batch }) => {
                const e = edits[course.id];
                const outline = applyEdits(outlineFor(course)!, e);
                const sessions = sessionsFor(course, outline);
                const next = sessions.find((s) => s.state === "next");
                const results = resultsFor(course);
                const toGrade = live
                  ? Object.keys(every).filter((k) => {
                      const [c, aid, sid] = k.split("/");
                      return c === course.id && !e?.grades?.[aid]?.[sid];
                    }).length
                  : assignmentsFor(course, outline).filter(
                      (a) => a.handIn !== false && (hand[`${course.id}/${a.id}`] || results[a.id]?.file) && !e?.grades?.[a.id]?.[ME] && results[a.id]?.score == null && !results[a.id]?.complete,
                    ).length;
                const changes = Object.keys(e?.sessions ?? {}).length + Object.keys(e?.assignments ?? {}).length + (e?.announcements?.length ?? 0);
                return (
                  <article key={course.id} className="flex flex-col rounded-xl bg-white ring-1 ring-heather-100">
                    <div className="flex items-start gap-3 p-5">
                      <CourseImage course={course} kind="card" className="h-12 w-16 shrink-0 rounded-md" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-wider text-heather-600">
                          {course.code} · {batch} · {course.termLabel}
                        </p>
                        <h3 className="font-semibold leading-snug">{course.title}</h3>
                      </div>
                    </div>
                    <ul className="space-y-1.5 px-5 text-sm text-heather-700">
                      <li className="flex items-center gap-2">
                        <CalendarClock className="h-4 w-4 text-rose-500" />
                        {next ? (
                          <>
                            Next: Session {next.n}, {weekdayDate(next.when)}
                            {!next.ownTime && ` · ${time(next.when)}`}
                          </>
                        ) : (
                          `All ${sessions.length} sessions done`
                        )}
                      </li>
                      <li className="flex items-center gap-2">
                        <ClipboardCheck className="h-4 w-4 text-rose-500" />
                        {toGrade ? (
                          <strong className="text-aub-950">
                            {live ? "" : "Sample Student: "}
                            {toGrade} hand-in{toGrade > 1 ? "s" : ""} to grade
                          </strong>
                        ) : live ? (
                          "Nothing waiting to grade"
                        ) : (
                          "Nothing waiting from Sample Student"
                        )}
                      </li>
                      <li className="flex items-center gap-2">
                        <Pencil className="h-4 w-4 text-rose-500" />
                        {changes ? `${changes} change${changes > 1 ? "s" : ""} made${live ? "" : " on this device"}` : "No changes yet"}
                      </li>
                    </ul>
                    <div className="mt-auto flex flex-wrap gap-2 p-5 pt-4">
                      <Link href={`/ta/courses/${course.id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-aub-950 px-3 py-1.5 text-sm font-semibold text-white hover:bg-aub-800">
                        Open <ArrowRight className="h-4 w-4" />
                      </Link>
                      <Link
                        href={`/ta/courses/${course.id}#grading`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-heather-200 px-3 py-1.5 text-sm font-semibold text-aub-950 hover:bg-heather-50"
                      >
                        <ClipboardCheck className="h-4 w-4" /> Grade
                      </Link>
                      <PreviewButton course={course} batch={batch} icon={<Eye className="h-4 w-4" />} />
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}

      {plain.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold">Outline not added yet</h2>
          <p className="mb-3 text-sm text-heather-700">Sessions and assignments come once the outline is added. You can already set the course pictures and the team&apos;s photos and bios.</p>
          <ul className="divide-y divide-heather-100 rounded-xl bg-white ring-1 ring-heather-100">
            {plain.map(({ course, batch }) => (
              <li key={course.id} className="flex flex-wrap items-center gap-3 p-4">
                <CourseImage course={course} kind="card" className="h-10 w-14 shrink-0 rounded-md" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-heather-600">
                    {course.code} · {batch} · {course.termLabel}
                  </p>
                  <p className="font-semibold leading-snug">{course.title}</p>
                </div>
                <Link
                  href={`/ta/courses/${course.id}#look`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-heather-200 px-3 py-1.5 text-sm font-semibold text-aub-950 hover:bg-heather-50"
                >
                  <ImageIcon className="h-4 w-4" /> Pictures &amp; team
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
