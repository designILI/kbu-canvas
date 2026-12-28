"use client";
// The pages of a regular (credit) course: Home, Sessions, Syllabus, Readings, Assignments, Grades, Teaching Team.
// Client components: they show the teaching team's edits made in the TA view (lib/edits.ts) on this device.
// Order follows the HGSE pattern (docs/REFERENCE-HGSE.md §6) in KBU's words.
import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight,
  BookOpen,
  Eye,
  CalendarClock,
  ChevronRight,
  CircleCheck,
  ClipboardList,
  Clock,
  Download,
  FileText,
  GraduationCap,
  ExternalLink,
  Video,
  Laptop,
  Megaphone,
  LifeBuoy,
  Lock,
  MapPin,
  MessageSquare,
  NotebookPen,
  Pencil,
  PlayCircle,
  Presentation,
  Users,
} from "lucide-react";
import type { Course, StudentData } from "@/lib/types";
import { assignmentsFor, teamFor, flagFor, sessionsFor, weekRange, type DatedAssignment, type DatedSession, type Outline, type Result, type RunOutline, type TeamMember } from "@/lib/mock/courseContent";
import { useRun } from "@/lib/edits";
import { openStored, useHandIns } from "@/lib/submissions";
import { useSession } from "./Session";
import { VideoFrame, WatchButton } from "./VideoPlayer";
import { videoEmbed } from "@/lib/video";
import { AssignmentList, GradesTable, courseResult, type WorkItem } from "./CourseWork";
import HandIn from "./HandIn";
import { appToday } from "@/lib/mock/data";
import { dayMonth, daysUntil, dueLabel, shortDate, time, weekdayDate } from "@/lib/format";
import CourseShell from "./CourseShell";
import CourseImage from "./CourseImage";
import { shownTeam, useCourseTeam } from "@/lib/team";
import ExpandAll from "./ExpandAll";
import ReminderToggle from "./ReminderToggle";
import { Card, Pill, SectionTitle, ToConfirmFlag } from "./ui";

/* ---------------- small pieces ---------------- */

/** A "To confirm" flag, or nothing when that part of the course is real KBU information. */
function Flag({ id }: { id?: string }) {
  return id ? <ToConfirmFlag id={id} /> : null;
}

/** The top of a course's Home: a calm title, then the course picture across the full width (Canvas-style). */
function Banner({ course, data, outline }: { course: Course; data: StudentData; outline?: Outline }) {
  return (
    <section className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-heather-600">
          {course.code} · {course.termLabel} · {data.student.batch}
        </p>
        <h1 className="mt-1.5 font-display text-3xl font-semibold leading-tight text-aub-950 sm:text-4xl">{course.title}</h1>
        {outline && <p className="mt-2 text-[15px] text-heather-700">{outline.requirement}</p>}
        <div className="mt-4">
          <StatusPill course={course} outline={outline} />
        </div>
      </div>
      <div className="overflow-hidden rounded-2xl bg-heather-100">
        <CourseImage course={course} kind="banner" sky="#f6eee4" className="aspect-[6/1] h-auto w-full sm:aspect-[5/1]" />
      </div>
    </section>
  );
}

function StatusPill({ course, outline }: { course: Course; outline?: Outline }) {
  const base = "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold";
  if (course.status === "past")
    return (
      <span className={`${base} bg-heather-100 text-aub-900`}>
        <Lock className="h-4 w-4" /> Finished · read-only
      </span>
    );
  if (course.status === "upcoming")
    return (
      <span className={`${base} bg-peach-100 text-aub-900`}>
        <CalendarClock className="h-4 w-4" /> Preview · opens {course.opens ? weekdayDate(course.opens) : "soon"}
      </span>
    );
  const done = outline ? sessionsFor(course, outline).filter((s) => s.state === "done").length : 0;
  return (
    <span className={`${base} bg-ok-50 text-ok-700`}>
      <CircleCheck className="h-4 w-4" /> In progress · {done} {done === 1 ? "session" : "sessions"} done
    </span>
  );
}

function ModePill({ s }: { s: DatedSession }) {
  return s.mode === "in-person" ? (
    <span className="inline-flex items-center gap-1 text-rose-700">
      <MapPin className="h-3.5 w-3.5" /> {s.place ?? "In person at KBU"}
    </span>
  ) : s.place ? (
    <span className="inline-flex items-center gap-1">
      <Laptop className="h-3.5 w-3.5" /> {s.place}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1">
      <Laptop className="h-3.5 w-3.5" /> Online (Zoom)
    </span>
  );
}

function When({ s }: { s: DatedSession }) {
  return (
    <>
      {weekdayDate(s.when)}
      {!s.ownTime && (
        <>
          {" "}
          · {time(s.when)} – {time(s.ends)}
        </>
      )}
    </>
  );
}

/** A button that isn't working yet in the prototype. */
function Later({ children, icon }: { children: ReactNode; icon?: ReactNode }) {
  return (
    <span
      aria-disabled="true"
      title="Comes in a later step"
      className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg border border-heather-200 bg-white px-3 py-1.5 text-sm font-semibold text-heather-500"
    >
      {icon}
      {children}
    </span>
  );
}

/** Open a reading: its link, or the file the teaching team uploaded. */
function OpenReading({ r, small }: { r: { link?: string; file?: string; filePath?: string; title?: string }; small?: boolean }) {
  if (r.link && videoEmbed(r.link))
    return (
      <WatchButton
        link={r.link}
        title={r.title ?? "Video"}
        className={`inline-flex items-center gap-1 font-semibold text-heather-700 underline ${small ? "" : "rounded-lg border border-heather-200 bg-white px-3 py-1.5 text-sm no-underline hover:bg-heather-50"}`}
      >
        <PlayCircle className={small ? "h-3 w-3" : "h-4 w-4"} /> Watch
      </WatchButton>
    );
  if (r.link)
    return (
      <a
        href={r.link}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center gap-1 font-semibold text-heather-700 underline ${small ? "" : "rounded-lg border border-heather-200 bg-white px-3 py-1.5 text-sm no-underline hover:bg-heather-50"}`}
      >
        <ExternalLink className={small ? "h-3 w-3" : "h-4 w-4"} /> Open
      </a>
    );
  if (r.filePath)
    return (
      <button
        type="button"
        onClick={() => void openStored("course-files", r.filePath!).then((e) => e && window.alert(e))}
        className={`inline-flex items-center gap-1 font-semibold text-heather-700 underline ${small ? "" : "rounded-lg border border-heather-200 bg-white px-3 py-1.5 text-sm no-underline hover:bg-heather-50"}`}
      >
        <FileText className={small ? "h-3 w-3" : "h-4 w-4"} /> {r.file ?? "Open"}
      </button>
    );
  if (r.file)
    return (
      <span title="Prototype: the file itself isn't stored" className={`inline-flex items-center gap-1 font-semibold text-heather-700 ${small ? "" : "rounded-lg border border-heather-200 bg-white px-3 py-1.5 text-sm"}`}>
        <FileText className={small ? "h-3 w-3" : "h-4 w-4"} /> {r.file}
      </span>
    );
  return small ? null : <Later icon={<Download className="h-4 w-4" />}>Open</Later>;
}

/** Who a run's changes are "for": the student's batch, or "this run" for an audit student. */
const runLabel = (data: StudentData) => (data.student.batch === "Audit student" ? "this run" : data.student.batch);

function Avatar({ m, size = "md" }: { m: TeamMember; size?: "md" | "lg" }) {
  const s = size === "lg" ? "h-16 w-16 text-xl" : "h-11 w-11 text-sm";
  // eslint-disable-next-line @next/next/no-img-element
  if (m.photo) return <img src={m.photo} alt={m.name ?? m.role} className={`shrink-0 rounded-full object-cover ring-2 ring-white ${s}`} />;
  return <span className={`grid shrink-0 place-items-center rounded-full bg-heather-100 font-display font-semibold text-heather-700 ring-2 ring-white ${s}`}>{m.initials}</span>;
}

function NoOutline({ what }: { what: string }) {
  return (
    <Card className="p-8 text-center">
      <ClipboardList className="mx-auto h-8 w-8 text-rose-500" />
      <h2 className="mt-3 text-xl font-semibold">{what} not added yet</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-heather-700">
        The faculty adds the outline before the course opens. In the prototype, only <strong>Course 1: Context of Education</strong> (both batches) and Batch 1&apos;s <strong>End Term</strong> have a sample outline.
      </p>
    </Card>
  );
}

/* ---------------- Home ---------------- */

/** One big, friendly door on a course's Home: where to go next. */
function StartTile({ href, icon, title, hint }: { href: string; icon: ReactNode; title: string; hint: string }) {
  return (
    <Link
      href={href}
      className="group flex items-start gap-3 rounded-2xl bg-white p-5 ring-1 ring-heather-100 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-heather-200"
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-700">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 font-semibold text-aub-950">
          {title} <ChevronRight className="h-4 w-4 text-heather-400 transition group-hover:translate-x-0.5" />
        </span>
        <span className="mt-0.5 block text-sm text-heather-700">{hint}</span>
      </span>
    </Link>
  );
}

export function CourseHome({ course, data }: { course: Course; data: StudentData }) {
  const { outline, announcements, edits, results } = useRun(course);
  const hand = useHandIns();
  const today = appToday();
  const sessions = outline ? sessionsFor(course, outline) : [];
  const assignments = outline ? assignmentsFor(course, outline) : [];
  const team = shownTeam(teamFor(course, outline), useCourseTeam(course.id));
  const next = sessions.find((s) => s.state === "next");
  const last = sessions[sessions.length - 1];
  const doneCount = sessions.filter((s) => s.state === "done").length;
  const base = `/courses/${course.id}`;
  const past = course.status === "past";
  const dueSoon = assignments.filter((a) => a.state === "open" && a.handIn !== false && a.id !== "journal").slice(0, 3);
  const latest = announcements[0];
  const teachers = team.filter((m) => m.role !== "Visiting Resource Person");
  // A finished course: the grade and the teaching team's comments, straight on Home.
  const result = past && outline ? courseResult(workItems(course, outline, results)) : null;

  // Shown in the right-hand column on a computer, and straight under the title on a phone.
  const sideCards = (
    <>
      {sessions.length > 0 && (
        <Card className="p-5">
          <SectionTitle icon={<CalendarClock className="h-4 w-4 text-rose-500" />} action={outline && <Flag id={flagFor(outline, "schedule")} />}>
            {next ? (course.status === "upcoming" ? "First session" : "Next session") : "Last session"}
          </SectionTitle>
          {(() => {
            const s = next ?? last;
            return (
              <Link href={`${base}/sessions#session-${s.n}`} className="block rounded-xl bg-cream-100 p-3 hover:bg-cream-200">
                <span className="text-xs font-bold uppercase tracking-wider text-heather-600">Session {s.n}</span>
                <span className="mt-0.5 block font-semibold leading-snug">{s.title}</span>
                <span className="mt-1 block text-xs text-heather-700">
                  <When s={s} />
                </span>
                <span className="mt-0.5 block text-xs text-heather-700">
                  <ModePill s={s} />
                </span>
              </Link>
            );
          })()}
          {next && edits?.zoom?.link && (
            <div className="mt-3">
              <JoinZoom s={next} zoom={edits.zoom} />
            </div>
          )}
          {next && (next.before.readings.length > 0 || next.before.tasks.length > 0) && (
            <div className="mt-4">
              <p className="text-xs font-bold uppercase tracking-wider text-heather-600">Before this session</p>
              <ul className="mt-1.5 space-y-1.5 text-sm">
                {next.before.readings.map((r, i) => (
                  <li key={r.title + i} className="flex gap-2">
                    <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                    <span className="min-w-0">
                      <span className="font-semibold leading-snug">{r.title}</span>
                      {r.minutes ? <span className="text-heather-700"> · about {r.minutes} min</span> : null}
                    </span>
                  </li>
                ))}
                {next.before.tasks.map((t) => (
                  <li key={t} className="flex gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
              <Link href={`${base}/sessions#session-${next.n}`} className="mt-2 inline-block py-1 text-sm font-semibold text-rose-700 hover:underline">
                Open the session plan
              </Link>
            </div>
          )}
          <div className={`mt-4 ${course.status === "upcoming" ? "hidden" : ""}`}>
            <div className="flex justify-between text-xs font-semibold text-heather-700">
              <span>Sessions</span>
              <span>
                {doneCount} of {sessions.length} done
              </span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-heather-100">
              <div className="h-full rounded-full bg-rose-500" style={{ width: `${(doneCount / sessions.length) * 100}%` }} />
            </div>
          </div>
        </Card>
      )}
      {result && (result.overall != null || result.feedback.length > 0) && (
        <Card className="p-5">
          <SectionTitle icon={<GraduationCap className="h-4 w-4 text-rose-500" />}>Your result</SectionTitle>
          <Link href={`${base}/grades`} className="group block rounded-xl bg-cream-100 p-4 hover:bg-cream-200">
            {result.overall != null && <span className="block font-display text-4xl font-semibold text-aub-950">{result.overall}%</span>}
            {result.feedback.length > 0 && (
              <span className="mt-1 block text-sm text-aub-900">
                {result.feedback.length === 1 ? "1 comment" : `${result.feedback.length} comments`} from your teaching team
              </span>
            )}
            <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-rose-700 group-hover:underline">
              Read your feedback <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        </Card>
      )}
      {assignments.length > 0 && !past && (
        <Card className="p-5">
          <SectionTitle icon={<ClipboardList className="h-4 w-4 text-rose-500" />} action={outline && <Flag id={flagFor(outline, "assessment")} />}>
            Coming up
          </SectionTitle>
          {dueSoon.length > 0 ? (
            <ul className="divide-y divide-heather-100">
              {dueSoon.map((a) => {
                const handed = !!hand[`${course.id}/${a.id}`];
                const days = daysUntil(a.due, today);
                const urgent = !handed && days <= 2;
                return (
                  <li key={a.id}>
                    <Link href={`${base}/assignments/${a.id}`} className="group block py-2.5">
                      <span className="block text-sm font-semibold leading-snug group-hover:underline">{a.title}</span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <span className={urgent ? "font-semibold text-due-600" : "text-heather-700"}>
                          {days >= 0 && days <= 7 ? `${dueLabel(a.due, today)} · ` : "Due "}
                          {weekdayDate(a.due)}, {time(a.due)}
                        </span>
                        {handed && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-ok-50 px-2 py-0.5 font-semibold text-ok-700">
                            <CircleCheck className="h-3 w-3" /> Handed in
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-heather-700">Nothing due right now.</p>
          )}
          <Link href={`${base}/assignments`} className="mt-2 inline-block text-sm font-semibold text-heather-700 hover:underline">
            All assignments
          </Link>
          <div className="mt-4 border-t border-heather-100 pt-4">
            <ReminderToggle course={course} compact />
          </div>
        </Card>
      )}
    </>
  );

  return (
    <CourseShell course={course} active="" pageLabel="Home" side={<div className="hidden space-y-5 lg:block">{sideCards}</div>}>
      <div className="space-y-8">
        <Banner course={course} data={data} outline={outline} />

        {course.status === "upcoming" && (
          <p className="rounded-xl bg-peach-100 px-4 py-3 text-sm text-aub-900">
            <strong>You can look around now.</strong> The course opens on {course.opens ? shortDate(course.opens) : "its first day"}; do the reading for Session 1
            before then.
          </p>
        )}
        {outline?.changes && (
          <p className="flex gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-aub-900">
            <Pencil className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
            <span>
              <strong>This run of the course: </strong>
              {outline.changes.note}
            </span>
          </p>
        )}
        {past && last && (
          <p className="rounded-xl bg-heather-50 px-4 py-3 text-sm text-aub-900">
            This course finished on {shortDate(last.when)}. Everything stays open to read, but nothing can be changed or handed in.
            <ToConfirmFlag id="batch1-dates-2026" />
          </p>
        )}

        {/* Phone: the session, deadlines (or the result) come first; on a computer they are in the right column */}
        <div className="grid gap-4 sm:grid-cols-2 lg:hidden">{sideCards}</div>

        {/* Where to go: one big door per part of the course */}
        <section>
          <h2 className="mb-3 text-lg font-semibold text-aub-950">Start here</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <StartTile
              href={`${base}/sessions`}
              icon={<Presentation className="h-5 w-5" />}
              title="Sessions"
              hint={sessions.length ? `${sessions.length} sessions, week by week` : "The plan for each class"}
            />
            <StartTile href={`${base}/readings`} icon={<BookOpen className="h-5 w-5" />} title="Readings" hint="What to read before each session" />
            <StartTile
              href={`${base}/assignments`}
              icon={<ClipboardList className="h-5 w-5" />}
              title={past ? "Your work" : "Assignments"}
              hint={past ? "What you handed in" : "What to hand in, and when"}
            />
            <StartTile href={`${base}/teaching-team`} icon={<Users className="h-5 w-5" />} title="Teaching Team" hint="Who teaches you, and office hours" />
          </div>
        </section>

        {latest && (
          <section>
            <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-aub-950">
              <Megaphone className="h-5 w-5 text-rose-500" /> Latest announcement
            </h2>
            <Card className="p-5">
              <p className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-semibold">{latest.title}</span>
                <span className="text-xs text-heather-600">Teaching Assistant (TA) · {dayMonth(latest.at)}</span>
              </p>
              {latest.body && <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-aub-900">{latest.body}</p>}
              {announcements.length > 1 && (
                <details className="mt-3 border-t border-heather-100 pt-3">
                  <summary className="cursor-pointer text-sm font-semibold text-heather-700">Earlier announcements ({announcements.length - 1})</summary>
                  <ul className="mt-3 space-y-3">
                    {announcements.slice(1).map((a) => (
                      <li key={a.id}>
                        <p className="text-sm font-semibold">
                          {a.title} <span className="font-normal text-heather-600">· {dayMonth(a.at)}</span>
                        </p>
                        {a.body && <p className="mt-0.5 whitespace-pre-line text-sm text-aub-900">{a.body}</p>}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </Card>
          </section>
        )}

        {edits?.video && videoEmbed(edits.video.link) && (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-aub-950">{edits.video.title || "Welcome to the course"}</h2>
            <div className="overflow-hidden rounded-2xl ring-1 ring-heather-100">
              <VideoFrame link={edits.video.link} title={edits.video.title || "Welcome to the course"} />
            </div>
          </section>
        )}

        {/* Course information: a simple table, like a printed course sheet */}
        <section>
          <h2 className="mb-3 text-lg font-semibold text-aub-950">Course information</h2>
          <Card className="overflow-hidden">
            <dl className="divide-y divide-heather-100 text-[15px]">
              {[
                ["Programme", "MEL · Master of Arts (M.A.) in Educational Leadership"],
                [
                  "Term",
                  `${course.termLabel}${course.starts && sessions.length > 0 ? ` · ${dayMonth(course.starts)} – ${shortDate(weekRange(course, 6).to)}` : ""}`,
                ],
                ...(outline
                  ? [
                      [
                        "Credits",
                        outline.credits.kbu ? `${outline.credits.kbu} KBU credits (about ${outline.credits.ugc} UGC credits)` : "Optional, no credits",
                      ],
                      ["Meets", outline.meets],
                    ]
                  : []),
                ["Teaching team", teachers.map((m) => (m.name ? `${m.role}: ${m.name}` : m.role)).join(" · ")],
              ].map(([k, v]) => (
                <div key={k} className="grid gap-1 px-5 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                  <dt className="font-semibold text-heather-700">{k}</dt>
                  <dd className="text-aub-900">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
          {outline ? (
            <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-aub-900">{outline.description}</p>
          ) : (
            <p className="mt-5 text-sm text-heather-700">The course description appears here once the faculty adds the outline.</p>
          )}
          {outline && (
            <Link href={`${base}/syllabus`} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-rose-700 hover:underline">
              <FileText className="h-4 w-4" /> Read the full syllabus
            </Link>
          )}
        </section>

        {/* Help, kept to one calm line */}
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-heather-100 pt-5 text-sm text-heather-700">
          <LifeBuoy className="h-4 w-4 text-heather-500" /> Need help? Ask your TA first.
          <Link href={`/courses/${data.onboardingId}/support`} className="font-semibold underline">
            Support & Contacts
          </Link>
          ·
          <Link href={`/courses/${data.onboardingId}/access-barrier`} className="font-semibold underline">
            Report an Access Barrier
          </Link>
        </p>
      </div>
    </CourseShell>
  );
}

/* ---------------- Sessions ---------------- */

/** The "Join on Zoom" button (course Home and Sessions): only for an online session with a fixed time. */
function JoinZoom({ s, zoom }: { s: DatedSession; zoom?: { link: string; passcode?: string } }) {
  if (!zoom?.link || s.mode === "in-person" || s.ownTime) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <a
        href={zoom.link}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-lg bg-aub-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-aub-800"
      >
        <Video className="h-4 w-4" /> Join on Zoom
      </a>
      {zoom.passcode && <span className="text-xs text-heather-700">Passcode: {zoom.passcode}</span>}
    </div>
  );
}

function SessionCard({ s, past, changedFor, zoom }: { s: DatedSession; past: boolean; changedFor?: string; zoom?: { link: string; passcode?: string } }) {
  const done = s.state === "done";
  return (
    <details id={`session-${s.n}`} open={s.state === "next"} className="group scroll-mt-6 rounded-xl bg-white ring-1 ring-heather-100 open:ring-heather-200 target:ring-2 target:ring-rose-500">
      <summary className="flex cursor-pointer list-none items-start gap-4 p-4 [&::-webkit-details-marker]:hidden">
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold ${
            done ? "bg-ok-50 text-ok-700" : s.state === "next" ? "bg-rose-700 text-white" : "bg-aub-950 text-white"
          }`}
        >
          {done ? <CircleCheck className="h-5 w-5" /> : s.n}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-heather-600">Session {s.n}</span>
            {s.state === "next" && <Pill tone="rose">Next</Pill>}
            {done && !past && <Pill tone="ok">Done</Pill>}
            {changedFor && <Pill tone="rose">Changed for {changedFor}</Pill>}
          </span>
          <span className="mt-0.5 block text-[17px] font-semibold leading-snug">{s.title}</span>
          <span className="mt-1 flex flex-wrap gap-x-3 text-sm text-heather-700">
            <span>
              <When s={s} />
            </span>
            <ModePill s={s} />
          </span>
        </span>
        <span className="mt-2 text-heather-400 transition group-open:rotate-180" aria-hidden="true">
          ▾
        </span>
      </summary>
      <div className="border-t border-heather-100 px-4 pb-5 pt-4 sm:pl-[4.5rem]">
        {s.state === "next" && zoom?.link && (
          <div className="mb-4">
            <JoinZoom s={s} zoom={zoom} />
          </div>
        )}
        {s.question && <p className="mb-4 font-display text-lg italic text-heather-700">“{s.question}”</p>}
        <div className="grid gap-5 lg:grid-cols-3">
          <div>
            <h4 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-aub-950">
              <BookOpen className="h-4 w-4 text-rose-500" /> Before class
            </h4>
            {s.before.readings.length === 0 && s.before.tasks.length === 0 && <p className="text-sm text-heather-600">Nothing to prepare.</p>}
            <ul className="space-y-2">
              {s.before.readings.map((r, i) => (
                <li key={r.title + i} className="rounded-lg bg-cream-100 p-2.5 text-sm">
                  <span className="block font-semibold leading-snug">{r.title}</span>
                  <span className="block text-xs text-heather-700">{r.source}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-heather-600">
                    <Pill>{r.kind}</Pill>
                    {r.minutes ? (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> about {r.minutes} min
                      </span>
                    ) : null}
                    <OpenReading r={r} small />
                  </span>
                </li>
              ))}
              {s.before.tasks.map((t) => (
                <li key={t} className="flex gap-2 text-sm">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className={s.inClass.length ? "" : "hidden"}>
            <h4 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-aub-950">
              <Users className="h-4 w-4 text-rose-500" /> In class
            </h4>
            <ul className="space-y-1.5">
              {s.inClass.map((t) => (
                <li key={t} className="flex gap-2 text-sm">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-heather-400" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className={s.after ? "" : "hidden"}>
            <h4 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-aub-950">
              <NotebookPen className="h-4 w-4 text-rose-500" /> After class: journal
            </h4>
            <p className="rounded-lg border-l-4 border-rose-400 bg-peach-100/60 p-3 text-sm">{s.after}</p>
          </div>
        </div>
      </div>
    </details>
  );
}

export function SessionsView({ course, data }: { course: Course; data: StudentData }) {
  const { outline, edits, results } = useRun(course);
  const hand = useHandIns();
  return (
    <CourseShell course={course} active="sessions" pageLabel="Sessions">
      {!outline ? (
        <NoOutline what="Sessions" />
      ) : (
        (() => {
          const sessions = sessionsFor(course, outline, appToday());
          const past = course.status === "past";
          const weeks = Array.from(new Set(sessions.map((s) => s.week)));
          const today = appToday();
          // Each deadline goes in the week it falls in (or the nearest week with sessions), so students see it on the timeline.
          const dueByWeek = new Map<number, DatedAssignment[]>();
          for (const a of assignmentsFor(course, outline)) {
            if (a.handIn === false || a.id === "journal") continue;
            const day = a.due.slice(0, 10);
            const inWeek = weeks.find((w) => {
              const r = weekRange(course, w);
              return day >= r.from && day <= r.to;
            });
            const before = weeks.filter((w) => weekRange(course, w).from <= day);
            const w = inWeek ?? (before.length ? before[before.length - 1] : weeks[0]);
            dueByWeek.set(w, [...(dueByWeek.get(w) ?? []), a]);
          }
          return (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h1 className="flex items-center gap-2 text-3xl font-semibold">
                    Sessions <Flag id={flagFor(outline, "outline")} />
                  </h1>
                  <p className="mt-1 text-sm text-heather-700">
                    One part per class: what to prepare before, and what happens in class. {outline.meets}.
                  </p>
                </div>
                <ExpandAll target="session-list" />
              </div>
              <div id="session-list" className="space-y-7">
                {weeks.map((w) => {
                  const r = weekRange(course, w);
                  const theme = outline.themes.find((t) => w >= t.from && w <= t.to);
                  return (
                    <section key={w}>
                      <h2 className="mb-2.5 flex flex-wrap items-baseline gap-x-3 text-lg font-semibold">
                        {w === 0 ? "Before Week 1" : `Week ${w}`}
                        <span className="font-sans text-sm font-normal text-heather-600">
                          {dayMonth(r.from)} – {dayMonth(r.to)}
                          {theme && <> · {theme.title}</>}
                        </span>
                      </h2>
                      <div className="space-y-3">
                        {sessions
                          .filter((s) => s.week === w)
                          .map((s) => (
                            <SessionCard
                              key={s.n}
                              s={s}
                              past={past}
                              zoom={course.status === "past" ? undefined : edits?.zoom}
                              changedFor={outline.changedSessions.includes(s.n) ? runLabel(data) : undefined}
                            />
                          ))}
                        {(dueByWeek.get(w) ?? []).map((a) => {
                          const handed = !!hand[`${course.id}/${a.id}`] || !!results[a.id]?.file;
                          const d = daysUntil(a.due, today);
                          const urgent = !past && !handed && a.state === "open" && d <= 2;
                          return (
                            <Link
                              key={a.id}
                              href={`/courses/${course.id}/assignments/${a.id}`}
                              className="flex items-center gap-3 rounded-xl border border-dashed border-heather-200 bg-cream-50 px-4 py-3 hover:bg-cream-100"
                            >
                              <ClipboardList className={`h-5 w-5 shrink-0 ${urgent ? "text-due-600" : "text-rose-500"}`} />
                              <span className="min-w-0 flex-1 text-sm">
                                <span className="font-semibold text-aub-950">Due: {a.title}</span>
                                <span className={`block text-xs ${urgent ? "font-semibold text-due-600" : "text-heather-700"}`}>
                                  {!past && !handed && d >= 0 && d <= 7 ? `${dueLabel(a.due, today)} · ` : ""}
                                  {weekdayDate(a.due)}, {time(a.due)}
                                </span>
                              </span>
                              {handed && (
                                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ok-50 px-2 py-0.5 text-xs font-semibold text-ok-700">
                                  <CircleCheck className="h-3 w-3" /> Handed in
                                </span>
                              )}
                            </Link>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            </div>
          );
        })()
      )}
    </CourseShell>
  );
}

/* ---------------- Syllabus ---------------- */

export function SyllabusView({ course }: { course: Course }) {
  const { outline } = useRun(course);
  if (!outline)
    return (
      <CourseShell course={course} active="syllabus" pageLabel="Syllabus">
        <NoOutline what="Syllabus" />
      </CourseShell>
    );
  const sessions = sessionsFor(course, outline);
  const assignments = assignmentsFor(course, outline);
  const total = assignments.reduce((n, a) => n + a.weight, 0);
  const H = ({ id, children }: { id?: string; children: ReactNode }) => (
    <h2 id={id} className="mb-3 scroll-mt-6 text-xl font-semibold">
      {children}
    </h2>
  );
  return (
    <CourseShell course={course} active="syllabus" pageLabel="Syllabus">
      <article className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-rose-700">
              {course.code} · {course.termLabel}
            </p>
            <h1 className="text-3xl font-semibold">Syllabus</h1>
            <p className="mt-1 text-sm text-heather-700">
              {outline.version ?? (outline.syllabusUpdated && `Last updated ${shortDate(outline.syllabusUpdated)}`)}. The teaching team may change it; changes are announced in class.
            </p>
          </div>
          <Later icon={<Download className="h-4 w-4" />}>Download PDF</Later>
        </div>

        <Card className="p-6">
          <H>
            About the course <Flag id={flagFor(outline, "outline")} />
          </H>
          <p className="text-[15px] leading-relaxed">{outline.description}</p>
          <h3 className="mb-2 mt-5 font-semibold">{outline.outcomesTitle ?? "By the end, you will be able to"}</h3>
          <ol className="list-decimal space-y-1.5 pl-5 text-[15px] marker:font-semibold marker:text-rose-700">
            {outline.outcomes.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ol>
        </Card>

        <Card className="p-6">
          <H>
            Schedule <Flag id={flagFor(outline, "schedule")} />
          </H>
          <p className="mb-3 text-sm text-heather-700">{outline.meets}.</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] text-sm">
              <thead>
                <tr className="border-b border-heather-200 text-left text-xs uppercase tracking-wider text-heather-600">
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Session</th>
                  <th className="py-2">Where</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => (
                  <tr key={s.n} className="border-b border-heather-100 last:border-0">
                    <td className="py-2 pr-3 font-semibold text-heather-600">{s.n}</td>
                    <td className="whitespace-nowrap py-2 pr-3">{weekdayDate(s.when)}</td>
                    <td className="py-2 pr-3">
                      <Link href={`/courses/${course.id}/sessions#session-${s.n}`} className="font-semibold hover:underline">
                        {s.title}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap py-2 text-heather-700">
                      <ModePill s={s} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-6">
          <H id="assessment">
            How you are assessed <Flag id={flagFor(outline, "assessment")} />
          </H>
          <div className={`mb-4 h-3 overflow-hidden rounded-full ${total > 0 ? "flex" : "hidden"}`} aria-hidden="true">
            {assignments.map((a, i) => (
              <span key={a.id} style={{ width: `${a.weight}%` }} className={["bg-aub-950", "bg-heather-500", "bg-rose-500", "bg-peach-200"][i % 4]} />
            ))}
          </div>
          <ul className="divide-y divide-heather-100">
            {assignments.map((a, i) => (
              <li key={a.id} className="flex gap-4 py-3">
                <span className={`mt-1 h-3 w-3 shrink-0 rounded-full ${["bg-aub-950", "bg-heather-500", "bg-rose-500", "bg-peach-200"][i % 4]}`} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {a.title} {a.length && <span className="font-normal text-heather-600">· {a.length}</span>}
                  </p>
                  <p className="text-sm text-heather-700">{a.what}</p>
                  <p className="mt-0.5 text-xs font-semibold text-heather-600">
                    {a.id === "journal" || a.handIn === false ? "Throughout the course" : `Due ${weekdayDate(a.due)}, ${time(a.due)}`}
                  </p>
                </div>
                <span className="whitespace-nowrap font-display text-2xl font-semibold text-aub-950">{a.graded === "complete" ? "Complete" : a.weightTbd ? "TBD" : `${a.weight}%`}</span>
              </li>
            ))}
          </ul>
          {total > 0 && <p className="mt-2 border-t border-heather-200 pt-2 text-right text-sm font-semibold">Total {total}%</p>}
        </Card>

        <Card className={`p-6 ${outline.policies.length ? "" : "hidden"}`}>
          <H>
            Course policies <Flag id={flagFor(outline, "policies")} />
          </H>
          <dl className="grid gap-4 sm:grid-cols-2">
            {outline.policies.map((p) => (
              <div key={p.title} className="rounded-lg bg-cream-100 p-4">
                <dt className="font-semibold">{p.title}</dt>
                <dd className="mt-1 text-sm text-aub-900">{p.text}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </article>
    </CourseShell>
  );
}

/* ---------------- Teaching team ---------------- */

const WHO_TO_ASK = [
  ["Ideas in the course, readings, your final paper", "Instructor"],
  ["Deadlines, assignments, your journal, more time", "Teaching Assistant (TA)"],
  ["Zoom, Google Drive or KBU Learn problems", "Teaching Assistant (TA), then the programme office"],
  ["Fees, documents, anything outside the course", "Programme office (Support & Contacts)"],
];

export function TeamView({ course, data }: { course: Course; data: StudentData }) {
  const team = shownTeam(teamFor(course, useRun(course).outline), useCourseTeam(course.id));
  return (
    <CourseShell course={course} active="teaching-team" pageLabel="Teaching Team">
      <div className="space-y-6">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-semibold">
            Teaching Team <ToConfirmFlag id="teaching-team" />
          </h1>
          <p className="mt-1 text-sm text-heather-700">Who teaches this course, when to find them, and who to ask about what.</p>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {team.map((m) => (
            <Card key={m.key ?? m.role} className="p-5">
              <div className="flex items-center gap-4">
                <Avatar m={m} size="lg" />
                <div>
                  <p className="text-lg font-semibold leading-snug">{m.role}</p>
                  {m.name ? <p className="text-base text-aub-900">{m.name}</p> : <p className="text-sm italic text-heather-600">Name to be confirmed</p>}
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm text-aub-900">{m.about}</p>
              <p className="mt-3 flex items-start gap-2 text-sm">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                <span>
                  <strong>Office hours:</strong> {m.officeHours}
                </span>
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {m.helpsWith.map((h) => (
                  <Pill key={h} tone="cream">
                    {h}
                  </Pill>
                ))}
              </div>
              {m.role !== "Visiting Resource Person" && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <Later icon={<CalendarClock className="h-4 w-4" />}>Book office hours</Later>
                  <Later icon={<MessageSquare className="h-4 w-4" />}>Message</Later>
                </div>
              )}
            </Card>
          ))}
        </div>
        <Card className="p-5">
          <SectionTitle icon={<LifeBuoy className="h-4 w-4 text-rose-500" />}>Who to ask</SectionTitle>
          <dl className="divide-y divide-heather-100 text-sm">
            {WHO_TO_ASK.map(([q, who]) => (
              <div key={q} className="grid gap-1 py-2.5 sm:grid-cols-2">
                <dt>{q}</dt>
                <dd className="font-semibold">{who}</dd>
              </div>
            ))}
          </dl>
          <Link href={`/courses/${data.onboardingId}/support`} className="mt-2 inline-block text-sm font-semibold text-heather-700 underline">
            All support and contacts
          </Link>
        </Card>
      </div>
    </CourseShell>
  );
}

/* ---------------- Assignments, Readings, Grades ---------------- */

function workItems(course: Course, outline: RunOutline, results: Record<string, Result>): WorkItem[] {
  return assignmentsFor(course, outline).map((a: DatedAssignment) => ({
    id: a.id,
    title: a.title,
    weight: a.weight,
    weightTbd: !!a.weightTbd,
    due: a.due,
    graded: a.graded ?? "percent",
    handIn: a.handIn !== false,
    throughout: a.handIn === false || a.id === "journal",
    changed: outline.changedAssignments.includes(a.id),
    result: results[a.id] ?? {},
  }));
}

function PageHead({ title, flag, children }: { title: string; flag?: string; children?: ReactNode }) {
  return (
    <div>
      <h1 className="flex items-center gap-2 text-3xl font-semibold">
        {title} {flag && <ToConfirmFlag id={flag} />}
      </h1>
      {children && <p className="mt-1 text-sm text-heather-700">{children}</p>}
    </div>
  );
}

export function AssignmentsView({ course, data }: { course: Course; data: StudentData }) {
  const { outline, results } = useRun(course);
  return (
    <CourseShell course={course} active="assignments" pageLabel="Assignments">
      {!outline ? (
        <NoOutline what="Assignments" />
      ) : (
        <div className="space-y-5">
          <PageHead title="Assignments" flag={flagFor(outline, "assessment")}>
            Everything you hand in for this course. Open one to read what to do and upload your file.
          </PageHead>
          <ReminderToggle course={course} />
          <AssignmentList courseId={course.id} items={workItems(course, outline, results)} course={course.status} today={appToday()} batch={runLabel(data)} />
        </div>
      )}
    </CourseShell>
  );
}

export function AssignmentView({ course, data, assignmentId }: { course: Course; data: StudentData; assignmentId: string }) {
  const { outline, results } = useRun(course);
  const hand = useHandIns();
  const a = outline && assignmentsFor(course, outline).find((x) => x.id === assignmentId);
  if (!outline || !a)
    return (
      <CourseShell course={course} active="assignments" pageLabel="Assignment">
        <NoOutline what="This assignment" />
      </CourseShell>
    );
  const result = results[a.id] ?? {};
  const percent = (a.graded ?? "percent") === "percent";
  const throughout = a.handIn === false || a.id === "journal";
  const state = course.status === "upcoming" ? "notYet" : a.state === "done" ? "closed" : "open";
  const changed = outline.changedAssignments.includes(a.id);
  const handedIn = !!hand[`${course.id}/${a.id}`] || !!result.file;
  const days = daysUntil(a.due, appToday());
  const showRelative = !throughout && course.status === "current" && a.state === "open" && !handedIn && days >= 0 && days <= 7;
  return (
    <CourseShell course={course} active="assignments" pageLabel={a.title}>
      <div className="space-y-5">
        <Link href={`/courses/${course.id}/assignments`} className="text-sm font-semibold text-heather-700 hover:underline">
          ← All assignments
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-semibold">{a.title}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-heather-700">
              {showRelative && <span className={`font-semibold ${days <= 2 ? "text-due-600" : "text-rose-700"}`}>{dueLabel(a.due, appToday())} ·</span>}
              <span>{throughout ? "Throughout the course" : `${course.status === "past" ? "Was due" : "Due"} ${weekdayDate(a.due)}, ${time(a.due)}`}</span>
              <span>· {!percent ? "No marks: done or not yet" : a.weightTbd ? "Weight to be decided" : `${a.weight}% of the course grade`}</span>
              {a.length && <span>· {a.length}</span>}
              <Flag id={flagFor(outline, "assessment")} />
              {changed && <Pill tone="rose">Changed for {runLabel(data)}</Pill>}
            </p>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
          <Card className="p-5">
            <SectionTitle icon={<FileText className="h-4 w-4 text-rose-500" />}>What to do</SectionTitle>
            <p className="text-[15px] leading-relaxed text-aub-900">{a.what}</p>
            {a.criteria && (
              <>
                <h3 className="mb-2 mt-5 text-sm font-bold">What the teaching team looks for</h3>
                <ul className="space-y-1.5 text-sm">
                  {a.criteria.map((c) => (
                    <li key={c} className="flex gap-2">
                      <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-heather-400" /> {c}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {course.status !== "past" && (
              <p className="mt-5 border-t border-heather-100 pt-3 text-sm text-heather-700">
                Questions? Ask your TA at office hours. Need more time? Ask your TA <strong>before</strong> the due date.
              </p>
            )}
          </Card>

          {/* Phone: your work (hand-in, grade) first, then the brief; computer: on the right */}
          <div className="order-first space-y-4 lg:order-none">
            {a.handIn === false ? (
              <Card className="p-5 text-sm text-heather-700">
                <SectionTitle icon={<ClipboardList className="h-4 w-4 text-rose-500" />}>Nothing to upload</SectionTitle>
                {a.id === "journal" ? "Write your entries in your KBU journal; your TA reads them there." : "This is marked from what you do in the sessions."}
              </Card>
            ) : (
              <Card className="p-5">
                <SectionTitle icon={<ClipboardList className="h-4 w-4 text-rose-500" />} action={<ToConfirmFlag id="hand-in" />}>
                  Your work
                </SectionTitle>
                <HandIn storeKey={`${course.id}/${a.id}`} state={state} due={a.due} dueLabel={`${weekdayDate(a.due)}, ${time(a.due)}`} earlier={result.file} />
              </Card>
            )}
            {(result.score != null || result.complete || result.feedback) && (
              <Card className="p-5">
                <SectionTitle icon={<MessageSquare className="h-4 w-4 text-rose-500" />}>Grade and feedback</SectionTitle>
                <p className="font-display text-4xl font-semibold">{result.score != null ? `${result.score}%` : "Complete"}</p>
                {result.feedback && <p className="mt-3 border-l-4 border-rose-400 pl-3 text-sm leading-relaxed text-aub-900">{result.feedback}</p>}
                <p className="mt-2 text-xs text-heather-600">
                  {result.by}
                  {result.returned && ` · ${shortDate(result.returned)}`}
                </p>
              </Card>
            )}
          </div>
        </div>
      </div>
    </CourseShell>
  );
}

export function ReadingsView({ course, data }: { course: Course; data: StudentData }) {
  const { outline } = useRun(course);
  if (!outline)
    return (
      <CourseShell course={course} active="readings" pageLabel="Readings">
        <NoOutline what="Readings" />
      </CourseShell>
    );
  const sessions = sessionsFor(course, outline).filter((s) => s.before.readings.length);
  const total = sessions.reduce((n, s) => n + s.before.readings.reduce((m, r) => m + (r.minutes ?? 0), 0), 0);
  const count = sessions.reduce((n, s) => n + s.before.readings.length, 0);
  return (
    <CourseShell course={course} active="readings" pageLabel="Readings">
      <div className="space-y-5">
        <PageHead title="Readings" flag={flagFor(outline, "outline")}>
          {count} readings and videos{total ? `, about ${Math.round(total / 60)} hours in all` : ""}. Read or watch each one before its session.
        </PageHead>
        <ol className="space-y-4">
          {sessions.map((s) => (
            <li key={s.n}>
              <Card className="p-5">
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                  <Link href={`/courses/${course.id}/sessions#session-${s.n}`} className="font-semibold hover:underline">
                    <span className="text-xs font-bold uppercase tracking-wider text-heather-500">Session {s.n} · </span>
                    {s.title}
                  </Link>
                  <span className="flex items-center gap-2 text-xs text-heather-700">
                    {outline.changedSessions.includes(s.n) && <Pill tone="rose">Changed for {runLabel(data)}</Pill>}
                    Read before {weekdayDate(s.when)}
                  </span>
                </div>
                <ul className="space-y-2">
                  {s.before.readings.map((r) => (
                    <li key={r.title + r.source} className="flex flex-wrap items-center gap-3 rounded-lg bg-cream-100 p-3">
                      <BookOpen className="h-5 w-5 shrink-0 text-heather-600" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold leading-snug">{r.title}</p>
                        <p className="text-xs text-heather-700">
                          {r.source} · {r.kind}
                          {r.minutes ? ` · about ${r.minutes} min` : ""}
                        </p>
                      </div>
                      <OpenReading r={r} />
                    </li>
                  ))}
                </ul>
              </Card>
            </li>
          ))}
        </ol>
        <p className="text-xs text-heather-600">The TA adds a link or file to each reading. Readings are for your own study only.</p>
      </div>
    </CourseShell>
  );
}

export function GradesView({ course }: { course: Course }) {
  const { outline, results } = useRun(course);
  const { auditing } = useSession();
  return (
    <CourseShell course={course} active="grades" pageLabel="Grades">
      {auditing.includes(course.id) ? (
        <Card className="p-8 text-center">
          <Eye className="mx-auto h-8 w-8 text-rose-500" />
          <h2 className="mt-3 text-xl font-semibold">You&apos;re auditing this course</h2>
          <p className="mt-1 text-sm text-heather-700">Audit students read and take part, but don&apos;t hand in work and aren&apos;t graded.</p>
        </Card>
      ) : !outline ? (
        <NoOutline what="Grades" />
      ) : (
        <div className="space-y-5">
          <PageHead title="Grades" flag={flagFor(outline, "assessment")}>
            Your grades and feedback for this course. Only you and your teaching team can see them.
          </PageHead>
          <GradesTable courseId={course.id} items={workItems(course, outline, results)} course={course.status} today={appToday()} />
        </div>
      )}
    </CourseShell>
  );
}
