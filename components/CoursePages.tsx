"use client";
// The pages of a regular (credit) course: Home, Sessions, Syllabus, Readings, Assignments, Grades, Teaching Team.
// Client components: they show the teaching team's edits made in the TA view (lib/edits.ts) on this device.
// Order follows the HGSE pattern (docs/REFERENCE-HGSE.md §6) in KBU's words.
import Link from "next/link";
import type { ReactNode } from "react";
import {
  Accessibility,
  BookOpen,
  Eye,
  CalendarClock,
  CircleCheck,
  ClipboardList,
  Clock,
  Download,
  FileText,
  ExternalLink,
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
import { openStored } from "@/lib/submissions";
import { useSession } from "./Session";
import { VideoFrame, WatchButton } from "./VideoPlayer";
import { videoEmbed } from "@/lib/video";
import { AssignmentList, GradesTable, type WorkItem } from "./CourseWork";
import HandIn from "./HandIn";
import { SAMPLE_TODAY } from "@/lib/mock/data";
import { dayMonth, shortDate, time, weekdayDate } from "@/lib/format";
import CourseShell from "./CourseShell";
import MountainBand from "./MountainBand";
import CourseImage from "./CourseImage";
import { shownTeam, useCourseTeam } from "@/lib/team";
import ExpandAll from "./ExpandAll";
import { Card, Pill, SectionTitle, ToConfirmFlag } from "./ui";

/* ---------------- small pieces ---------------- */

/** A "To confirm" flag, or nothing when that part of the course is real KBU information. */
function Flag({ id }: { id?: string }) {
  return id ? <ToConfirmFlag id={id} /> : null;
}

function Banner({ course, data, outline }: { course: Course; data: StudentData; outline?: Outline }) {
  return (
    <section className="relative overflow-hidden rounded-2xl bg-aub-950 text-white">
      <CourseImage course={course} kind="banner" fallback={false} className="h-36 w-full sm:hidden" />
      <CourseImage course={course} kind="banner" sky="#1e0e2a" className="absolute inset-y-0 right-0 hidden h-full w-2/5 sm:block" />
      <div className="absolute inset-y-0 right-[calc(40%-3rem)] hidden w-12 bg-gradient-to-r from-aub-950 to-transparent sm:block" />
      <div className="relative p-6 sm:max-w-[62%] sm:p-7">
        <span className="text-xs font-bold uppercase tracking-wider text-rose-200">
          {course.code} · {course.termLabel} · {data.student.batch}
        </span>
        <h1 className="mt-2 text-3xl font-semibold leading-tight">{course.title}</h1>
        {outline && <p className="mt-2 text-sm text-heather-200">{outline.requirement}</p>}
        <div className="mt-4">
          <StatusPill course={course} outline={outline} />
        </div>
      </div>
    </section>
  );
}

function StatusPill({ course, outline }: { course: Course; outline?: Outline }) {
  const base = "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold";
  if (course.status === "past")
    return (
      <span className={`${base} bg-white/10 text-cream-100`}>
        <Lock className="h-4 w-4" /> Finished · read-only
      </span>
    );
  if (course.status === "upcoming")
    return (
      <span className={`${base} bg-rose-500 text-white`}>
        <CalendarClock className="h-4 w-4" /> Preview · opens {course.opens ? weekdayDate(course.opens) : "soon"}
      </span>
    );
  const done = outline ? sessionsFor(course, outline).filter((s) => s.state === "done").length : 0;
  return (
    <span className={`${base} bg-ok-600 text-white`}>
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

export function CourseHome({ course, data }: { course: Course; data: StudentData }) {
  const { outline, announcements, edits } = useRun(course);
  const sessions = outline ? sessionsFor(course, outline) : [];
  const assignments = outline ? assignmentsFor(course, outline) : [];
  const team = shownTeam(teamFor(course, outline), useCourseTeam(course.id));
  const next = sessions.find((s) => s.state === "next");
  const last = sessions[sessions.length - 1];
  const doneCount = sessions.filter((s) => s.state === "done").length;
  const base = `/courses/${course.id}`;
  const past = course.status === "past";

  const side = (
    <>
      {sessions.length > 0 && (
        <Card className="p-4">
          <SectionTitle icon={<CalendarClock className="h-4 w-4 text-rose-500" />} action={outline && <Flag id={flagFor(outline, "schedule")} />}>
            {next ? (course.status === "upcoming" ? "First session" : "Next session") : "Last session"}
          </SectionTitle>
          {(() => {
            const s = next ?? last;
            return (
              <Link href={`${base}/sessions#session-${s.n}`} className="block rounded-lg bg-cream-100 p-3 hover:bg-cream-200">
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
          <div className="mt-3">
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
      {assignments.length > 0 && (
        <Card className="p-4">
          <SectionTitle icon={<ClipboardList className="h-4 w-4 text-rose-500" />} action={outline && <Flag id={flagFor(outline, "assessment")} />}>
            Assessed work
          </SectionTitle>
          <ul className="space-y-2.5">
            {assignments.map((a) => (
              <li key={a.id} className="flex items-start justify-between gap-3 text-sm">
                <span className="min-w-0">
                  <span className="block font-semibold leading-snug">{a.title}</span>
                  <span className="block text-xs text-heather-700">
                    {a.id === "journal" || a.handIn === false ? "Throughout the course" : `${past ? "Was due" : "Due"} ${weekdayDate(a.due)}`}
                  </span>
                </span>
                <Pill tone={a.state === "done" ? "ok" : "cream"}>{a.graded === "complete" ? "Complete" : a.weightTbd ? "Weight TBD" : `${a.weight}%`}</Pill>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex gap-4 text-sm font-semibold text-heather-700">
            <Link href={`${base}/assignments`} className="hover:underline">
              {past ? "Your work" : "Hand in"}
            </Link>
            <Link href={`${base}/grades`} className="hover:underline">
              Grades
            </Link>
          </div>
        </Card>
      )}
    </>
  );

  return (
    <CourseShell course={course} active="" pageLabel="Home" side={side}>
      <div className="space-y-6">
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

        {announcements.length > 0 && (
          <Card className="p-5">
            <SectionTitle icon={<Megaphone className="h-4 w-4 text-rose-500" />}>Announcements</SectionTitle>
            <ul className="space-y-3">
              {announcements.slice(0, 3).map((a) => (
                <li key={a.id} className="rounded-lg bg-cream-100 p-3">
                  <p className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-semibold">{a.title}</span>
                    <span className="text-xs text-heather-600">Teaching Assistant (TA) · {dayMonth(a.at)}</span>
                  </p>
                  {a.body && <p className="mt-1 whitespace-pre-line text-sm text-aub-900">{a.body}</p>}
                </li>
              ))}
            </ul>
          </Card>
        )}

        {/* Course information + preview video */}
        <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
          <Card className="p-5">
            <SectionTitle icon={<FileText className="h-4 w-4 text-rose-500" />}>Course information</SectionTitle>
            <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[8rem_1fr]">
              <dt className="font-semibold text-heather-700">Programme</dt>
              <dd>MEL · Master of Arts (M.A.) in Educational Leadership</dd>
              <dt className="font-semibold text-heather-700">Term</dt>
              <dd>
                {course.termLabel}
                {course.starts && sessions.length > 0 && (
                  <>
                    {" "}
                    · {dayMonth(course.starts)} – {shortDate(weekRange(course, 6).to)}
                  </>
                )}
              </dd>
              {outline && (
                <>
                  <dt className="font-semibold text-heather-700">Credits</dt>
                  <dd>
                    {outline.credits.kbu ? `${outline.credits.kbu} KBU credits (about ${outline.credits.ugc} UGC credits)` : "Optional, no credits"} <ToConfirmFlag id="course-schedule" />
                  </dd>
                  <dt className="font-semibold text-heather-700">Meets</dt>
                  <dd>{outline.meets}</dd>
                </>
              )}
              <dt className="font-semibold text-heather-700">Teaching team</dt>
              <dd>
                {team.filter((m) => m.role !== "Visiting Resource Person").map((m) => (m.name ? `${m.role}: ${m.name}` : m.role)).join(" · ")} <ToConfirmFlag id="teaching-team" />
              </dd>
            </dl>
            {outline ? (
              <p className="mt-4 border-t border-heather-100 pt-4 text-[15px] leading-relaxed text-aub-900">{outline.description}</p>
            ) : (
              <p className="mt-4 border-t border-heather-100 pt-4 text-sm text-heather-700">The course description appears here once the faculty adds the outline.</p>
            )}
          </Card>
          {edits?.video && videoEmbed(edits.video.link) ? (
            <Card className="self-start overflow-hidden p-2">
              <VideoFrame link={edits.video.link} title={edits.video.title || "Welcome to the course"} />
              <p className="px-2 pb-1 pt-3 font-semibold">{edits.video.title || "Welcome to the course"}</p>
            </Card>
          ) : (
            <Card className="self-start overflow-hidden">
              <div className="relative grid aspect-video place-items-center bg-aub-900 text-cream-100">
                <MountainBand palette={course.palette + 2} sky="#2a1838" className="absolute inset-0 h-full w-full opacity-40" />
                <PlayCircle className="relative h-12 w-12" />
              </div>
              <div className="p-4">
                <p className="flex items-center gap-2 font-semibold">
                  Watch: course preview <ToConfirmFlag id="course-video" />
                </p>
                <p className="mt-1 text-sm text-heather-700">A short welcome from the Instructor, with captions and a transcript.</p>
              </div>
            </Card>
          )}
        </div>

        {/* The course's arc */}
        {outline && (
          <section>
            <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
              {outline.themes.length ? "How the course runs" : "Week by week"} <Flag id={flagFor(outline, "outline")} />
            </h2>
            {outline.themes.length === 0 && (
              <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from(new Set(sessions.map((s) => s.week))).map((w) => {
                  const first = sessions.find((s) => s.week === w && s.mode === "online" && !s.ownTime) ?? sessions.find((s) => s.week === w)!;
                  return (
                    <li key={w} className="rounded-xl bg-white p-4 ring-1 ring-heather-100">
                      <span className="text-xs font-bold uppercase tracking-wider text-rose-700">{w === 0 ? "Before Week 1" : `Week ${w}`}</span>
                      <p className="mt-1 font-semibold leading-snug">{first.title.replace(/ \(continued\)$/, "")}</p>
                    </li>
                  );
                })}
              </ol>
            )}
            <ol className="grid gap-4 md:grid-cols-3">
              {outline.themes.map((t, i) => (
                <li key={t.title} className="rounded-xl bg-white p-4 ring-1 ring-heather-100">
                  <span className="text-xs font-bold uppercase tracking-wider text-rose-700">
                    Weeks {t.from}–{t.to}
                  </span>
                  <p className="mt-1 flex items-center gap-2 font-display text-xl font-semibold">
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-aub-950 font-sans text-sm text-white">{i + 1}</span>
                    {t.title}
                  </p>
                  <p className="mt-1.5 text-sm text-heather-700">{t.text}</p>
                </li>
              ))}
            </ol>
            <Link
              href={`${base}/sessions`}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-aub-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-aub-800"
            >
              <Presentation className="h-4 w-4" /> See all {sessions.length} sessions
            </Link>
          </section>
        )}

        {/* Syllabus */}
        <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-heather-100 text-heather-700">
            <BookOpen className="h-6 w-6" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold">Syllabus</h2>
            <p className="text-sm text-heather-700">
              {outline ? <>What you will learn, the sessions and how you are assessed. {outline.version ?? (outline.syllabusUpdated && `Last updated ${shortDate(outline.syllabusUpdated)}`)}; may change.</> : "Added with the course outline."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {outline && (
              <Link href={`${base}/syllabus`} className="rounded-lg bg-aub-950 px-3 py-1.5 text-sm font-semibold text-white hover:bg-aub-800">
                Read online
              </Link>
            )}
            <Later icon={<Download className="h-4 w-4" />}>PDF</Later>
          </div>
        </Card>

        {/* Teaching team */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              Your teaching team <ToConfirmFlag id="teaching-team" />
            </h2>
            <Link href={`${base}/teaching-team`} className="text-sm font-semibold text-heather-700 hover:underline">
              Office hours
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {team.map((m) => (
              <Card key={m.key ?? m.role} className="flex gap-3 p-4">
                <Avatar m={m} />
                <div className="min-w-0">
                  <p className="font-semibold leading-snug">{m.role}</p>
                  {m.name ? <p className="text-sm text-aub-900">{m.name}</p> : <p className="text-xs italic text-heather-600">Name to be confirmed</p>}
                  <p className="mt-1.5 text-sm text-heather-700">{m.about}</p>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* Help + accessibility */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="p-5">
            <SectionTitle icon={<LifeBuoy className="h-4 w-4 text-rose-500" />}>Need help?</SectionTitle>
            <ul className="space-y-2 text-sm">
              <li>
                <strong>About the course:</strong> ask your TA first, at office hours or by message.
              </li>
              <li>
                <strong>Zoom or Canvas not working:</strong> tell your TA; for urgent problems call the programme office, +91 74783 19561.
              </li>
              <li>
                <strong>Something else is getting in the way:</strong> see{" "}
                <Link href={`/courses/${data.onboardingId}/support`} className="font-semibold text-heather-700 underline">
                  Support & Contacts
                </Link>
                . No question is too small.
              </li>
            </ul>
          </Card>
          <Card className="p-5">
            <SectionTitle icon={<Accessibility className="h-4 w-4 text-rose-500" />}>Accessibility</SectionTitle>
            <p className="text-sm text-aub-900">
              KBU wants every student to take full part. If something in this course is hard to reach (a reading, a video, a session time), tell us and
              we will find a way.
            </p>
            <Link href={`/courses/${data.onboardingId}/access-barrier`} className="mt-3 inline-block text-sm font-semibold text-heather-700 underline">
              Report an Access Barrier
            </Link>
          </Card>
        </div>
      </div>
    </CourseShell>
  );
}

/* ---------------- Sessions ---------------- */

function SessionCard({ s, past, changedFor }: { s: DatedSession; past: boolean; changedFor?: string }) {
  const done = s.state === "done";
  return (
    <details id={`session-${s.n}`} open={s.state === "next"} className="group scroll-mt-6 rounded-xl bg-white ring-1 ring-heather-100 open:ring-heather-200 target:ring-2 target:ring-rose-500">
      <summary className="flex cursor-pointer list-none items-start gap-4 p-4 [&::-webkit-details-marker]:hidden">
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold ${
            done ? "bg-ok-50 text-ok-700" : s.state === "next" ? "bg-rose-500 text-white" : "bg-aub-950 text-white"
          }`}
        >
          {done ? <CircleCheck className="h-5 w-5" /> : s.n}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-heather-500">Session {s.n}</span>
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
  const { outline } = useRun(course);
  return (
    <CourseShell course={course} active="sessions" pageLabel="Sessions">
      {!outline ? (
        <NoOutline what="Sessions" />
      ) : (
        (() => {
          const sessions = sessionsFor(course, outline, SAMPLE_TODAY);
          const past = course.status === "past";
          const weeks = Array.from(new Set(sessions.map((s) => s.week)));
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
                            <SessionCard key={s.n} s={s} past={past} changedFor={outline.changedSessions.includes(s.n) ? runLabel(data) : undefined} />
                          ))}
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
                    {a.id === "journal" || a.handIn === false ? "Throughout the course" : `Due ${weekdayDate(a.due)}, 11:59 pm`}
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
  ["Zoom, Google Drive or Canvas problems", "Teaching Assistant (TA), then the programme office"],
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
          <AssignmentList courseId={course.id} items={workItems(course, outline, results)} course={course.status} today={SAMPLE_TODAY} batch={runLabel(data)} />
        </div>
      )}
    </CourseShell>
  );
}

export function AssignmentView({ course, data, assignmentId }: { course: Course; data: StudentData; assignmentId: string }) {
  const { outline, results } = useRun(course);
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
              <span>{throughout ? "Throughout the course" : `${course.status === "past" ? "Was due" : "Due"} ${weekdayDate(a.due)}, 11:59 pm`}</span>
              <span>· {!percent ? "Marked Complete / Not yet" : a.weightTbd ? "Weight to be decided" : `${a.weight}% of the course grade`}</span>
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
            <p className="mt-5 border-t border-heather-100 pt-3 text-sm text-heather-700">
              Questions? Ask your TA at office hours. Need more time? Ask your TA <strong>before</strong> the due date.
            </p>
          </Card>

          <div className="space-y-4">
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
                <HandIn storeKey={`${course.id}/${a.id}`} state={state} dueLabel={weekdayDate(a.due)} earlier={result.file} />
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
          <GradesTable courseId={course.id} items={workItems(course, outline, results)} course={course.status} today={SAMPLE_TODAY} />
        </div>
      )}
    </CourseShell>
  );
}
