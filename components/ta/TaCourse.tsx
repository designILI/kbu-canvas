"use client";
// The teaching team's side of one course run (one batch). Five tabs: Overview, Sessions, Assignments,
// Announcements, Grading. Changes go through lib/edits.ts: on this device in the prototype, to the
// database (for every student of the batch) once it is switched on.
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import {
  ArrowLeft,
  CalendarClock,
  CircleCheck,
  ClipboardCheck,
  Eye,
  EyeOff,
  FileText,
  LayoutList,
  Megaphone,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  Video,
  Laptop,
  Mail,
  Send,
  Image as ImageIcon,
  FolderOpen,
} from "lucide-react";
import type { Course } from "@/lib/types";
import {
  applyEdits,
  assignmentsFor,
  outlineFor,
  resultsFor,
  sessionsFor,
  type Assignment,
  type AssignmentEdit,
  type DatedAssignment,
  type DatedSession,
  type Mode,
  type Reading,
  type RunOutline,
  type SessionEdit,
  type SessionPlan,
} from "@/lib/mock/courseContent";
import { appToday } from "@/lib/mock/data";
import { rosterFor, placeholderHandedIn, type RosterEntry } from "@/lib/mock/roster";
import { resetEdits, saveEdits, useEditsError, useRunEdits } from "@/lib/edits";
import { discardUnsaved, useHasUnsaved, useUnsaved } from "@/lib/unsaved";
import { openStored, uploadCourseFile, useAllHandIns, useHandIns } from "@/lib/submissions";
import { db } from "@/lib/supabase/client";
import { useSession } from "../Session";
import { VideoFrame } from "../VideoPlayer";
import { sendMessage, useMessages } from "@/lib/messages";
import { videoEmbed } from "@/lib/video";
import { dateTime, dayMonth, lateBy, shortDate, time, weekdayDate } from "@/lib/format";
import { Btn, ConfirmButton, Field, PreviewButton, inputCls, toLines } from "./bits";
import CourseLook from "./CourseLook";
import { MaterialsTab } from "../Materials";

type Tab = "overview" | "look" | "sessions" | "materials" | "assignments" | "announcements" | "messages" | "grading";
const TABS: { id: Tab; label: string; icon: ReactNode }[] = [
  { id: "overview", label: "Overview", icon: <LayoutList className="h-4 w-4" /> },
  { id: "look", label: "Pictures & team", icon: <ImageIcon className="h-4 w-4" /> },
  { id: "sessions", label: "Sessions & readings", icon: <CalendarClock className="h-4 w-4" /> },
  { id: "materials", label: "Materials", icon: <FolderOpen className="h-4 w-4" /> },
  { id: "assignments", label: "Assignments", icon: <FileText className="h-4 w-4" /> },
  { id: "announcements", label: "Announcements", icon: <Megaphone className="h-4 w-4" /> },
  { id: "messages", label: "Message students", icon: <Mail className="h-4 w-4" /> },
  { id: "grading", label: "Grading", icon: <ClipboardCheck className="h-4 w-4" /> },
];

// The open tab lives in the address (#sessions …) so links and Back work.
function subscribeHash(fn: () => void) {
  window.addEventListener("hashchange", fn);
  return () => window.removeEventListener("hashchange", fn);
}
function useTab(): Tab {
  const h = useSyncExternalStore(subscribeHash, () => window.location.hash.slice(1), () => "");
  return (TABS.some((t) => t.id === h) ? h : "overview") as Tab;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const nowIso = () => new Date().toISOString();

export default function TaCourse({ course, batch }: { course: Course; batch: string }) {
  const tab = useTab();
  const edits = useRunEdits(course.id);
  const base = outlineFor(course)!;
  const outline = applyEdits(base, edits);
  const [flash, setFlash] = useState<string | null>(null);
  const session = useSession();
  const problem = useEditsError();
  const saved = (msg = session.live ? "Saved: students see it now" : "Saved on this device") => {
    setFlash(msg);
    window.setTimeout(() => setFlash(null), 2500);
  };
  // Leaving a tab (or the page) with a form not saved: ask first, in the page.
  const unsaved = useHasUnsaved();
  const [pending, setPending] = useState<{ tab?: Tab; href?: string } | null>(null);
  useEffect(() => setFlash(null), [tab]);
  useEffect(() => {
    if (!unsaved) return;
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!el || el.target === "_blank" || el.origin !== location.origin) return;
      if (el.pathname === location.pathname && el.hash) return; // the tab links handle themselves
      e.preventDefault();
      e.stopPropagation();
      setPending({ href: el.href });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [unsaved]);
  const go = (t: Tab) => {
    if (t === tab) return;
    if (unsaved) setPending({ tab: t });
    else window.location.hash = t;
  };
  const leave = () => {
    const p = pending;
    setPending(null);
    discardUnsaved();
    if (p?.tab) window.location.hash = p.tab;
    else if (p?.href) window.location.href = p.href;
  };
  // Courses without their own code use the term as the code: don't say the term twice.
  const eyebrow = [course.termLabel.includes(course.code) ? null : course.code, batch, course.termLabel].filter(Boolean).join(" · ");

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-6 py-6 lg:px-8">
      <Link href="/ta" className="inline-flex items-center gap-1 text-sm font-semibold text-heather-700 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Your courses
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-heather-600">
            {eyebrow} · {course.status === "past" ? "finished" : course.status === "upcoming" ? "not open yet" : "running now"}
          </p>
          <h1 className="text-3xl font-semibold">{course.title}</h1>
        </div>
        <PreviewButton course={course} batch={batch} icon={<Eye className="h-4 w-4" />} />
      </div>

      {/* Phone: one menu for the eight parts (a sideways strip hid Grading off-screen) */}
      <label className="block md:hidden">
        <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-heather-600">Part of the course</span>
        <select
          value={tab}
          onChange={(e) => go(e.target.value as Tab)}
          className="min-h-12 w-full rounded-lg border border-heather-200 bg-white px-3 text-base font-semibold text-aub-950"
        >
          {TABS.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </label>
      <nav className="hidden flex-wrap gap-x-1 border-b border-heather-200 md:flex" aria-label="Course tools">
        {TABS.map((t) => (
          <a
            key={t.id}
            href={`#${t.id}`}
            onClick={(e) => {
              e.preventDefault();
              go(t.id);
            }}
            aria-current={tab === t.id ? "page" : undefined}
            className={`-mb-px inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-3 text-sm font-semibold ${
              tab === t.id ? "border-rose-500 text-aub-950" : "border-transparent text-heather-600 hover:text-aub-950"
            }`}
          >
            {t.icon}
            {t.label}
          </a>
        ))}
      </nav>

      {pending && (
        <div role="alertdialog" aria-label="Leave without saving?" className="rounded-xl bg-peach-100 p-4 text-sm text-aub-950 ring-1 ring-due-600/30">
          <p>
            <strong>You have changes that aren&apos;t saved.</strong> Leave them, or stay and save first?
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Btn kind="plain" onClick={() => setPending(null)}>
              Stay and save
            </Btn>
            <Btn kind="danger" onClick={leave}>
              Leave without saving
            </Btn>
          </div>
        </div>
      )}
      {problem && (
        <p role="alert" className="rounded-lg bg-due-50 p-3 text-sm font-semibold text-due-600">
          {problem}
        </p>
      )}
      {/* Phone: at the top, so it never covers the buttons; computer: bottom centre */}
      {flash && !problem && (
        <p role="status" className="fixed left-1/2 top-3 z-50 -translate-x-1/2 rounded-full bg-ok-600 px-4 py-2 text-sm font-semibold text-white shadow-lg md:bottom-5 md:top-auto">
          <CircleCheck className="mr-1.5 inline h-4 w-4" />
          {flash}
        </p>
      )}

      {tab === "overview" && <Overview course={course} batch={batch} outline={outline} onSaved={saved} />}
      {tab === "look" && <CourseLook course={course} onSaved={saved} />}
      {tab === "sessions" && <Sessions course={course} base={base} outline={outline} onSaved={saved} />}
      {tab === "materials" && <MaterialsTab course={course} onSaved={saved} />}
      {tab === "assignments" && <Assignments course={course} base={base} outline={outline} onSaved={saved} />}
      {tab === "announcements" && <Announcements course={course} onSaved={saved} />}
      {tab === "messages" && <Messages course={course} batch={batch} onSaved={saved} />}
      {tab === "grading" && <Grading course={course} batch={batch} outline={outline} onSaved={saved} />}
    </div>
  );
}

/* ---------------- Overview ---------------- */

function Overview({ course, batch, outline, onSaved }: { course: Course; batch: string; outline: RunOutline; onSaved: (m?: string) => void }) {
  const edits = useRunEdits(course.id);
  const { live } = useSession();
  const [note, setNote] = useState(edits?.note ?? outline.changes?.note ?? "");
  useUnsaved(note !== (edits?.note ?? outline.changes?.note ?? ""));
  const sessions = sessionsFor(course, outline);
  const changed = Object.keys(edits?.sessions ?? {}).length + Object.keys(edits?.assignments ?? {}).length;
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-5">
        <section className="rounded-xl bg-white p-5 ring-1 ring-heather-100">
          <h2 className="font-semibold">This run of the course</h2>
          <p className="mt-1 text-sm text-heather-700">
            The course has a standard outline from the faculty. What you change here applies only to <strong>{batch}</strong>&apos;s run; other batches
            and the standard outline stay as they are. Students see &ldquo;Changed for {batch}&rdquo; where their run differs.
          </p>
          <Field label="Note to students about this run" hint="Shown at the top of the course Home. Leave empty for none." className="mt-4">
            <textarea className={inputCls} rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Changed after Batch 1's feedback: …" />
          </Field>
          <div className="mt-3">
            <Btn
              icon={<Save className="h-4 w-4" />}
              onClick={() => {
                saveEdits(course.id, (e) => ({ ...e, note: note.trim() || undefined }));
                onSaved();
              }}
            >
              Save note
            </Btn>
          </div>
        </section>
        <WelcomeVideo course={course} onSaved={onSaved} />
        <ZoomLink course={course} onSaved={onSaved} />
        <section className="grid gap-3 sm:grid-cols-3">
          {[
            ["Sessions", sessions.length, "#sessions"],
            ["Assignments", outline.assignments.length, "#assignments"],
            ["Your changes", changed, "#sessions"],
          ].map(([label, n, href]) => (
            <a key={label} href={href as string} className="rounded-xl bg-white p-4 ring-1 ring-heather-100 hover:ring-rose-200">
              <p className="text-xs font-bold uppercase tracking-wider text-heather-600">{label}</p>
              <p className="font-display text-3xl font-semibold">{n}</p>
            </a>
          ))}
        </section>
      </div>
      <aside className="space-y-4">
        <section className="rounded-xl bg-white p-5 ring-1 ring-heather-100">
          <h2 className="font-semibold">See it as a student</h2>
          <div className="mt-3 flex flex-col gap-2">
            <PreviewButton course={course} batch={batch} label="Course Home" />
            <PreviewButton course={course} batch={batch} label="Sessions" path="/sessions" />
            <PreviewButton course={course} batch={batch} label="Assignments" path="/assignments" />
          </div>
          <p className="mt-3 text-xs text-heather-600">This switches the prototype to {batch}. Switch back with &ldquo;Teaching Assistant&rdquo; at the top.</p>
        </section>
        <section className="rounded-xl bg-white p-5 ring-1 ring-heather-100">
          <h2 className="font-semibold">Start again</h2>
          <p className="mt-1 text-sm text-heather-700">
            {live
              ? "Undo every change to this course: sessions, assignments and announcements. Grades stay."
              : "Undo everything you changed in this course on this device: sessions, assignments, announcements and grades."}
          </p>
          <div className="mt-3">
            <ConfirmButton
              icon={<RotateCcw className="h-4 w-4" />}
              question={live ? "Undo every change to this course, for all students? Released grades stay." : "Undo all your changes to this course on this device?"}
              confirmLabel="Undo all"
              onConfirm={() => {
                resetEdits(course.id);
                setNote(outlineFor(course)?.changes?.note ?? "");
                onSaved("All changes undone");
              }}
            >
              Undo all my changes
            </ConfirmButton>
          </div>
        </section>
      </aside>
    </div>
  );
}

/* ---------------- Sessions ---------------- */

const KINDS: Reading["kind"][] = ["Article", "Book chapter", "Case", "Video", "Report", "Policy", "Essay", "Note", "Poem", "Data", "Website"];

type SessionDraft = {
  title: string;
  date: string;
  from: string;
  to: string;
  mode: Mode;
  place: string;
  ownTime: boolean;
  question: string;
  readings: Reading[];
  tasks: string;
  inClass: string;
  after: string;
};

const draftOf = (s: DatedSession): SessionDraft => ({
  title: s.title,
  date: s.when.slice(0, 10),
  from: s.when.slice(11, 16),
  to: s.ends.slice(11, 16),
  mode: s.mode,
  place: s.place ?? "",
  ownTime: !!s.ownTime,
  question: s.question ?? "",
  readings: s.before.readings.map((r) => ({ ...r })),
  tasks: s.before.tasks.join("\n"),
  inClass: s.inClass.join("\n"),
  after: s.after,
});

/** Turn a filled-in form into the fields of a session. */
function planOf(d: SessionDraft): Partial<SessionPlan> {
  return {
    title: d.title.trim() || "Untitled session",
    date: d.date,
    from: d.from,
    to: d.to,
    mode: d.mode,
    place: d.place.trim() || undefined,
    ownTime: d.ownTime || undefined,
    question: d.question.trim() || undefined,
    before: { readings: d.readings.filter((r) => r.title.trim()), tasks: toLines(d.tasks) },
    inClass: toLines(d.inClass),
    after: d.after.trim(),
  };
}

function Sessions({ course, base, outline, onSaved }: { course: Course; base: RunOutline; outline: RunOutline; onSaved: (m?: string) => void }) {
  const edits = useRunEdits(course.id);
  const [editing, setEditing] = useState<number | null>(null);
  const sessions = sessionsFor(course, outline);
  const baseDated = sessionsFor(course, base);
  const hidden = Object.entries(edits?.sessions ?? {}).filter(([, x]) => x.hidden);

  function save(n: number, d: SessionDraft) {
    const plan = planOf(d);
    const b = baseDated.find((s) => s.n === n);
    saveEdits(course.id, (e) => {
      const sessions = { ...(e.sessions ?? {}) };
      if (!b) {
        sessions[n] = { ...sessions[n], ...plan, added: true };
      } else {
        // Keep only what differs from the standard outline (so "Changed for …" is honest).
        const from: Record<string, unknown> = { ...b, date: b.when.slice(0, 10), from: b.when.slice(11, 16), to: b.ends.slice(11, 16) };
        const diff: SessionEdit = {};
        for (const [k, v] of Object.entries(plan)) if (!same(v, from[k])) (diff as Record<string, unknown>)[k] = v;
        if (Object.keys(diff).length) sessions[String(n)] = diff;
        else delete sessions[String(n)];
      }
      return { ...e, sessions };
    });
    setEditing(null);
    onSaved();
  }

  function add() {
    const all = [...base.sessions.map((s) => s.n), ...Object.keys(edits?.sessions ?? {}).map(Number)];
    const n = Math.max(0, ...all) + 1;
    const last = sessions[sessions.length - 1];
    saveEdits(course.id, (e) => ({
      ...e,
      sessions: { ...e.sessions, [n]: { added: true, title: "New session", week: last?.week ?? 1, day: 5, date: last ? last.when.slice(0, 10) : undefined, mode: "online" } },
    }));
    setEditing(n);
  }

  function setHidden(n: number, on: boolean) {
    saveEdits(course.id, (e) => {
      const sessions = { ...(e.sessions ?? {}) };
      const cur = { ...(sessions[n] ?? {}) };
      if (on) cur.hidden = true;
      else delete cur.hidden;
      if (Object.keys(cur).length) sessions[n] = cur;
      else delete sessions[n];
      return { ...e, sessions };
    });
    onSaved(on ? "Hidden from students" : "Shown to students again");
  }

  function undo(n: number) {
    saveEdits(course.id, (e) => {
      const sessions = { ...(e.sessions ?? {}) };
      delete sessions[n];
      return { ...e, sessions };
    });
    setEditing(null);
    onSaved("Back to the standard outline");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-heather-700">Change dates and times, what to read or watch, tasks and the in-class plan. Add a link or a file to each reading.</p>
        <Btn icon={<Plus className="h-4 w-4" />} onClick={add}>
          Add a session
        </Btn>
      </div>
      <ol className="space-y-3">
        {sessions.map((s) => {
          const e = edits?.sessions?.[s.n];
          const isAdded = !!e?.added;
          return (
            <li key={s.n} className="rounded-xl bg-white ring-1 ring-heather-100">
              <div className="flex flex-wrap items-center gap-3 p-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-aub-950 text-sm font-bold text-white">{s.n}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-snug">
                    {s.title}{" "}
                    {e && <span className="ml-1 rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">{isAdded ? "Added by you" : "Changed by you"}</span>}
                  </p>
                  <p className="text-xs text-heather-700">
                    {weekdayDate(s.when)}
                    {!s.ownTime && ` · ${time(s.when)} – ${time(s.ends)}`} · {s.place ?? (s.mode === "online" ? "Online (Zoom)" : "In person at KBU")} ·{" "}
                    {s.before.readings.length} reading{s.before.readings.length === 1 ? "" : "s"}
                  </p>
                </div>
                {editing !== s.n && (
                  <div className="flex flex-wrap gap-2">
                    <Btn kind="plain" onClick={() => setEditing(s.n)}>
                      Edit
                    </Btn>
                    {e && !isAdded && (
                      <Btn kind="plain" icon={<RotateCcw className="h-4 w-4" />} onClick={() => undo(s.n)}>
                        Undo
                      </Btn>
                    )}
                    {isAdded ? (
                      <Btn kind="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => undo(s.n)}>
                        Delete
                      </Btn>
                    ) : (
                      <Btn kind="plain" icon={<EyeOff className="h-4 w-4" />} onClick={() => setHidden(s.n, true)}>
                        Hide
                      </Btn>
                    )}
                  </div>
                )}
              </div>
              {editing === s.n && <SessionForm course={course} s={s} onCancel={() => setEditing(null)} onSave={(d) => save(s.n, d)} />}
            </li>
          );
        })}
      </ol>
      {hidden.length > 0 && (
        <section className="rounded-xl border border-dashed border-heather-200 p-4">
          <h3 className="text-sm font-bold text-heather-700">Hidden from students</h3>
          <ul className="mt-2 space-y-2">
            {hidden.map(([n]) => {
              const b = base.sessions.find((s) => s.n === Number(n));
              return (
                <li key={n} className="flex items-center justify-between gap-3 text-sm">
                  <span>
                    Session {n}: {b?.title ?? "Session"}
                  </span>
                  <Btn kind="plain" icon={<Eye className="h-4 w-4" />} onClick={() => setHidden(Number(n), false)}>
                    Show again
                  </Btn>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function SessionForm({ course, s, onSave, onCancel }: { course: Course; s: DatedSession; onSave: (d: SessionDraft) => void; onCancel: () => void }) {
  const { live } = useSession();
  const [d, setD] = useState<SessionDraft>(() => draftOf(s));
  const [upErr, setUpErr] = useState<Record<number, string>>({});
  useUnsaved(JSON.stringify(d) !== JSON.stringify(draftOf(s)));
  const set = <K extends keyof SessionDraft>(k: K, v: SessionDraft[K]) => setD((x) => ({ ...x, [k]: v }));
  const setReading = (i: number, patch: Partial<Reading>) => setD((x) => ({ ...x, readings: x.readings.map((r, j) => (j === i ? { ...r, ...patch } : r)) }));
  return (
    <form
      className="space-y-5 border-t border-heather-100 bg-cream-50 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(d);
      }}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Title" className="md:col-span-2">
          <input className={inputCls} value={d.title} onChange={(e) => set("title", e.target.value)} required />
        </Field>
        <Field label="Date">
          <input type="date" className={inputCls} value={d.date} onChange={(e) => set("date", e.target.value)} required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="From">
            <input type="time" className={inputCls} value={d.from} disabled={d.ownTime} onChange={(e) => set("from", e.target.value)} />
          </Field>
          <Field label="To">
            <input type="time" className={inputCls} value={d.to} disabled={d.ownTime} onChange={(e) => set("to", e.target.value)} />
          </Field>
        </div>
        <Field label="Where">
          <select className={inputCls} value={d.mode} onChange={(e) => set("mode", e.target.value as Mode)}>
            <option value="online">Online</option>
            <option value="in-person">In person</option>
          </select>
        </Field>
        <Field label="Place (optional)" hint="e.g. Zoom, Room 2 at KBU, With your subgroup">
          <input className={inputCls} value={d.place} onChange={(e) => set("place", e.target.value)} />
        </Field>
        <label className="flex items-center gap-2 text-sm md:col-span-2">
          <input type="checkbox" checked={d.ownTime} onChange={(e) => set("ownTime", e.target.checked)} className="h-4 w-4 accent-aub-950" />
          No fixed time (students choose when, e.g. an online module or subgroup)
        </label>
        <Field label="Question for the session (optional)" className="md:col-span-2">
          <input className={inputCls} value={d.question} onChange={(e) => set("question", e.target.value)} />
        </Field>
      </div>

      <fieldset>
        <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-heather-600">Readings and videos</legend>
        <ul className="space-y-3">
          {d.readings.map((r, i) => (
            <li key={i} className="grid gap-2 rounded-lg bg-white p-3 ring-1 ring-heather-100 md:grid-cols-[2fr_1.4fr_8rem_6rem_auto]">
              <input className={inputCls} placeholder="Title" aria-label="Reading title" value={r.title} onChange={(e) => setReading(i, { title: e.target.value })} />
              <input className={inputCls} placeholder="Author, year" aria-label="Author or source" value={r.source} onChange={(e) => setReading(i, { source: e.target.value })} />
              <select className={inputCls} aria-label="Type" value={r.kind} onChange={(e) => setReading(i, { kind: e.target.value as Reading["kind"] })}>
                {KINDS.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
              <input
                className={inputCls}
                type="number"
                min={0}
                placeholder="min"
                aria-label="Minutes"
                value={r.minutes ?? ""}
                onChange={(e) => setReading(i, { minutes: e.target.value ? Number(e.target.value) : undefined })}
              />
              <button
                type="button"
                onClick={() => setD((x) => ({ ...x, readings: x.readings.filter((_, j) => j !== i) }))}
                className="grid place-items-center rounded-lg px-2 text-heather-600 hover:bg-due-50 hover:text-due-600"
                aria-label="Remove this reading"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <input
                className={`${inputCls} md:col-span-3`}
                type="url"
                placeholder="Link (https://…)"
                aria-label="Link"
                value={r.link ?? ""}
                onChange={(e) => setReading(i, { link: e.target.value || undefined })}
              />
              <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-heather-300 bg-white px-2 py-2 text-xs font-semibold text-heather-700 hover:bg-heather-50 md:col-span-2">
                <Upload className="h-3.5 w-3.5" />
                <span className="truncate">{r.file ?? "Upload a file"}</span>
                {upErr[i] && (
                  <span role="alert" className="sr-only">
                    {upErr[i]}
                  </span>
                )}
                <input
                  type="file"
                  className="sr-only"
                  aria-label="Upload a file for this reading"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    if (!live) return setReading(i, { file: f.name });
                    setReading(i, { file: "Uploading…" });
                    setUpErr((x) => ({ ...x, [i]: "" }));
                    const r = await uploadCourseFile(course.id, f);
                    setReading(i, r.path ? { file: f.name, filePath: r.path } : { file: undefined, filePath: undefined });
                    // On failure the reading says so (instead of a browser pop-up).
                    if (r.error) setUpErr((x) => ({ ...x, [i]: r.error! }));
                  }}
                />
              </label>
              {upErr[i] && <p className="text-sm font-semibold text-due-600 md:col-span-full">{upErr[i]}</p>}
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setD((x) => ({ ...x, readings: [...x.readings, { title: "", source: "", kind: "Article" }] }))}
          className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-heather-700 hover:underline"
        >
          <Plus className="h-4 w-4" /> Add a reading or video
        </button>
      </fieldset>

      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Before class: tasks" hint="One per line">
          <textarea className={inputCls} rows={4} value={d.tasks} onChange={(e) => set("tasks", e.target.value)} />
        </Field>
        <Field label="In class" hint="One per line">
          <textarea className={inputCls} rows={4} value={d.inClass} onChange={(e) => set("inClass", e.target.value)} />
        </Field>
        <Field label="After class: journal prompt" hint="Optional">
          <textarea className={inputCls} rows={4} value={d.after} onChange={(e) => set("after", e.target.value)} />
        </Field>
      </div>
      <div className="flex flex-wrap gap-2">
        <Btn type="submit" icon={<Save className="h-4 w-4" />}>
          Save session
        </Btn>
        <Btn kind="plain" onClick={onCancel}>
          Cancel
        </Btn>
      </div>
    </form>
  );
}

/* ---------------- Assignments ---------------- */

type AssignmentDraft = {
  title: string;
  what: string;
  dueDate: string;
  dueTime: string;
  weight: string;
  weightTbd: boolean;
  graded: "percent" | "complete";
  handIn: boolean;
  length: string;
  criteria: string;
};

const aDraftOf = (a: DatedAssignment): AssignmentDraft => ({
  title: a.title,
  what: a.what,
  dueDate: a.due.slice(0, 10),
  dueTime: a.due.slice(11, 16),
  weight: String(a.weight),
  weightTbd: !!a.weightTbd,
  graded: a.graded ?? "percent",
  handIn: a.handIn !== false,
  length: a.length ?? "",
  criteria: (a.criteria ?? []).join("\n"),
});

function aPlanOf(d: AssignmentDraft): Partial<Assignment> {
  return {
    title: d.title.trim() || "Untitled assignment",
    what: d.what.trim(),
    dueDate: d.dueDate,
    dueTime: d.dueTime && d.dueTime !== "23:59" ? d.dueTime : undefined,
    weight: d.graded === "complete" ? 0 : Math.max(0, Math.min(100, Number(d.weight) || 0)),
    weightTbd: d.graded === "percent" && d.weightTbd ? true : undefined,
    graded: d.graded,
    handIn: d.handIn ? undefined : false,
    length: d.length.trim() || undefined,
    criteria: toLines(d.criteria).length ? toLines(d.criteria) : undefined,
  };
}

function Assignments({ course, base, outline, onSaved }: { course: Course; base: RunOutline; outline: RunOutline; onSaved: (m?: string) => void }) {
  const edits = useRunEdits(course.id);
  const [editing, setEditing] = useState<string | null>(null);
  const list = assignmentsFor(course, outline);
  const baseDated = assignmentsFor(course, base);
  const total = list.filter((a) => (a.graded ?? "percent") === "percent" && !a.weightTbd).reduce((n, a) => n + a.weight, 0);
  const anyPercent = list.some((a) => (a.graded ?? "percent") === "percent" && !a.weightTbd);
  const hidden = Object.entries(edits?.assignments ?? {}).filter(([, x]) => x.hidden);

  function save(id: string, d: AssignmentDraft) {
    const plan = aPlanOf(d);
    const b = baseDated.find((a) => a.id === id);
    saveEdits(course.id, (e) => {
      const assignments = { ...(e.assignments ?? {}) };
      if (!b) assignments[id] = { ...assignments[id], ...plan, added: true };
      else {
        const from: Record<string, unknown> = { ...b, dueDate: b.due.slice(0, 10) };
        const diff: AssignmentEdit = {};
        for (const [k, v] of Object.entries(plan)) if (!same(v, from[k])) (diff as Record<string, unknown>)[k] = v;
        if (Object.keys(diff).length) assignments[id] = diff;
        else delete assignments[id];
      }
      return { ...e, assignments };
    });
    setEditing(null);
    onSaved();
  }

  function add() {
    const id = `new-${Date.now().toString(36)}`;
    const lastDue = list[list.length - 1]?.due.slice(0, 10);
    saveEdits(course.id, (e) => ({ ...e, assignments: { ...e.assignments, [id]: { added: true, title: "New assignment", what: "", weight: 0, dueWeek: 6, dueDate: lastDue } } }));
    setEditing(id);
  }

  /** Added by the TA: delete it. From the outline: hide it (hide=true) or show it again (hide=false). */
  function remove(id: string, isAdded: boolean, hide: boolean) {
    saveEdits(course.id, (e) => {
      const assignments = { ...(e.assignments ?? {}) };
      const cur = { ...(assignments[id] ?? {}) };
      if (isAdded) delete assignments[id];
      else {
        if (hide) cur.hidden = true;
        else delete cur.hidden;
        if (Object.keys(cur).length) assignments[id] = cur;
        else delete assignments[id];
      }
      return { ...e, assignments };
    });
    setEditing(null);
    onSaved(isAdded ? "Deleted" : hide ? "Hidden from students" : "Shown to students again");
  }

  function undo(id: string) {
    saveEdits(course.id, (e) => {
      const assignments = { ...(e.assignments ?? {}) };
      delete assignments[id];
      return { ...e, assignments };
    });
    onSaved("Back to the standard outline");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-heather-700">
          Due dates, weights, instructions and what you look for.{" "}
          {anyPercent && (
            <strong className={total === 100 ? "text-ok-700" : "text-due-600"}>
              Weights add up to {total}%{total === 100 ? "" : " (should be 100%)"}
            </strong>
          )}
        </p>
        <Btn icon={<Plus className="h-4 w-4" />} onClick={add}>
          Add an assignment
        </Btn>
      </div>
      <ul className="space-y-3">
        {list.map((a) => {
          const e = edits?.assignments?.[a.id];
          const isAdded = !!e?.added;
          return (
            <li key={a.id} className="rounded-xl bg-white ring-1 ring-heather-100">
              <div className="flex flex-wrap items-center gap-3 p-4">
                <FileText className="h-5 w-5 shrink-0 text-heather-600" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {a.title}{" "}
                    {e && <span className="ml-1 rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">{isAdded ? "Added by you" : "Changed by you"}</span>}
                  </p>
                  <p className="text-xs text-heather-700">
                    Due {shortDate(a.due)} · {a.graded === "complete" ? "Complete / not yet" : a.weightTbd ? "weight to be decided" : `${a.weight}%`} ·{" "}
                    {a.handIn === false ? "nothing to upload" : "students upload a file"}
                  </p>
                </div>
                {editing !== a.id && (
                  <div className="flex flex-wrap gap-2">
                    <Btn kind="plain" onClick={() => setEditing(a.id)}>
                      Edit
                    </Btn>
                    {e && !isAdded && (
                      <Btn kind="plain" icon={<RotateCcw className="h-4 w-4" />} onClick={() => undo(a.id)}>
                        Undo
                      </Btn>
                    )}
                    {isAdded ? (
                      <Btn kind="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => remove(a.id, true, true)}>
                        Delete
                      </Btn>
                    ) : (
                      <Btn kind="plain" icon={<EyeOff className="h-4 w-4" />} onClick={() => remove(a.id, false, true)}>
                        Hide
                      </Btn>
                    )}
                  </div>
                )}
              </div>
              {editing === a.id && <AssignmentForm a={a} onCancel={() => setEditing(null)} onSave={(d) => save(a.id, d)} />}
            </li>
          );
        })}
      </ul>
      {hidden.length > 0 && (
        <section className="rounded-xl border border-dashed border-heather-200 p-4">
          <h3 className="text-sm font-bold text-heather-700">Hidden from students</h3>
          <ul className="mt-2 space-y-2">
            {hidden.map(([id]) => (
              <li key={id} className="flex items-center justify-between gap-3 text-sm">
                <span>{base.assignments.find((a) => a.id === id)?.title ?? id}</span>
                <Btn kind="plain" icon={<Eye className="h-4 w-4" />} onClick={() => remove(id, false, false)}>
                  Show again
                </Btn>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function AssignmentForm({ a, onSave, onCancel }: { a: DatedAssignment; onSave: (d: AssignmentDraft) => void; onCancel: () => void }) {
  const [d, setD] = useState<AssignmentDraft>(() => aDraftOf(a));
  useUnsaved(JSON.stringify(d) !== JSON.stringify(aDraftOf(a)));
  const set = <K extends keyof AssignmentDraft>(k: K, v: AssignmentDraft[K]) => setD((x) => ({ ...x, [k]: v }));
  return (
    <form
      className="space-y-4 border-t border-heather-100 bg-cream-50 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(d);
      }}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Title" className="md:col-span-2">
          <input className={inputCls} value={d.title} onChange={(e) => set("title", e.target.value)} required />
        </Field>
        <Field label="What to do" className="md:col-span-2">
          <textarea className={inputCls} rows={3} value={d.what} onChange={(e) => set("what", e.target.value)} />
        </Field>
        <div className="grid grid-cols-[1fr_9rem] gap-3">
          <Field label="Due date">
            <input type="date" className={inputCls} value={d.dueDate} onChange={(e) => set("dueDate", e.target.value)} required />
          </Field>
          <Field label="Time" hint="India time. Students get a reminder 30 min before.">
            <input type="time" className={inputCls} value={d.dueTime} onChange={(e) => set("dueTime", e.target.value)} required />
          </Field>
        </div>
        <Field label="Marked as">
          <select className={inputCls} value={d.graded} onChange={(e) => set("graded", e.target.value as AssignmentDraft["graded"])}>
            <option value="percent">A grade (%)</option>
            <option value="complete">Complete / not yet</option>
          </select>
        </Field>
        {d.graded === "percent" && (
          <div className="grid grid-cols-[8rem_1fr] items-end gap-3">
            <Field label="Weight %">
              <input type="number" min={0} max={100} className={inputCls} value={d.weight} disabled={d.weightTbd} onChange={(e) => set("weight", e.target.value)} />
            </Field>
            <label className="flex items-center gap-2 pb-2 text-sm">
              <input type="checkbox" checked={d.weightTbd} onChange={(e) => set("weightTbd", e.target.checked)} className="h-4 w-4 accent-aub-950" />
              Not decided yet
            </label>
          </div>
        )}
        <Field label="Length (optional)" hint="e.g. 2,500 words">
          <input className={inputCls} value={d.length} onChange={(e) => set("length", e.target.value)} />
        </Field>
        <label className="flex items-center gap-2 text-sm md:col-span-2">
          <input type="checkbox" checked={d.handIn} onChange={(e) => set("handIn", e.target.checked)} className="h-4 w-4 accent-aub-950" />
          Students upload a file
        </label>
        <Field label="What you look for (optional)" hint="One per line" className="md:col-span-2">
          <textarea className={inputCls} rows={3} value={d.criteria} onChange={(e) => set("criteria", e.target.value)} />
        </Field>
      </div>
      <div className="flex flex-wrap gap-2">
        <Btn type="submit" icon={<Save className="h-4 w-4" />}>
          Save assignment
        </Btn>
        <Btn kind="plain" onClick={onCancel}>
          Cancel
        </Btn>
      </div>
    </form>
  );
}

/* ---------------- Announcements ---------------- */

function Announcements({ course, onSaved }: { course: Course; onSaved: (m?: string) => void }) {
  const edits = useRunEdits(course.id);
  const list = [...(edits?.announcements ?? [])].sort((a, b) => b.at.localeCompare(a.at));
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  useUnsaved(!!title.trim() || !!body.trim());
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
      <form
        className="space-y-3 rounded-xl bg-white p-5 ring-1 ring-heather-100"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          saveEdits(course.id, (x) => ({ ...x, announcements: [...(x.announcements ?? []), { id: Date.now().toString(36), title: title.trim(), body: body.trim(), at: nowIso() }] }));
          setTitle("");
          setBody("");
          onSaved("Posted: students see it on the course Home");
        }}
      >
        <h2 className="font-semibold">New announcement</h2>
        <Field label="Headline">
          <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Session 3 moves to 7 pm" required />
        </Field>
        <Field label="Details (optional)">
          <textarea className={inputCls} rows={4} value={body} onChange={(e) => setBody(e.target.value)} />
        </Field>
        <Btn type="submit" icon={<Megaphone className="h-4 w-4" />}>
          Post
        </Btn>
      </form>
      <section>
        <h2 className="mb-3 font-semibold">Posted</h2>
        {list.length === 0 ? (
          <p className="rounded-xl bg-white p-5 text-sm text-heather-600 ring-1 ring-heather-100">Nothing yet.</p>
        ) : (
          <ul className="space-y-3">
            {list.map((a) => (
              <li key={a.id} className="rounded-xl bg-white p-4 ring-1 ring-heather-100">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{a.title}</p>
                    <p className="text-xs text-heather-600">{dayMonth(a.at)}</p>
                  </div>
                  <ConfirmButton
                    iconOnly
                    icon={<Trash2 className="h-4 w-4" />}
                    question={<>Delete “{a.title}”? Students won&apos;t see it any more.</>}
                    confirmLabel="Delete"
                    onConfirm={() => {
                      saveEdits(course.id, (x) => ({ ...x, announcements: (x.announcements ?? []).filter((y) => y.id !== a.id) }));
                      onSaved("Announcement deleted");
                    }}
                  >
                    Delete this announcement
                  </ConfirmButton>
                </div>
                {a.body && <p className="mt-2 whitespace-pre-line text-sm text-aub-900">{a.body}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/* ---------------- Email students ---------------- */

function Messages({ course, batch, onSaved }: { course: Course; batch: string; onSaved: (m?: string) => void }) {
  const session = useSession();
  const roster = useRoster(course, batch);
  const people = roster.list.filter((r) => !r.waiting);
  const students = people.filter((r) => !r.auditing);
  const auditors = people.filter((r) => r.auditing);
  const waiting = roster.list.filter((r) => r.waiting).length;
  const { messages } = useMessages();
  const sent = messages.filter((m) => m.courseId === course.id);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  useUnsaved(!!subject.trim() || !!body.trim());
  const [whole, setWhole] = useState(true);
  const [withAuditors, setWithAuditors] = useState(true);
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const role = session.teaches[course.id] === "instructor" || (session.admin && !session.teaches[course.id]) ? "instructor" : "ta";
  const name = (id?: string) => people.find((p) => p.id === id)?.label ?? "someone";
  const count = whole ? students.length + (withAuditors ? auditors.length : 0) : picked.length;

  async function send() {
    setBusy(true);
    const r = await sendMessage(course.id, { subject, body, to: whole ? null : picked, includeAuditors: withAuditors, senderRole: role, senderName: role === "instructor" ? "Instructor" : "Teaching Assistant" });
    setBusy(false);
    if (r.error) return setErr(r.error);
    setErr(null);
    setSubject("");
    setBody("");
    setPicked([]);
    onSaved(
      r.emailed === "sent"
        ? `Sent and emailed to ${r.count} ${r.count === 1 ? "person" : "people"}`
        : r.emailed === "failed"
          ? "Sent in the app, but the emails didn't go out"
          : session.live
            ? "Sent: they see it in their Inbox (email comes once it is set up)"
            : "Sent (prototype: saved on this device)",
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
      <section className="space-y-4 rounded-xl bg-white p-5 ring-1 ring-heather-100">
        <h2 className="font-semibold">Write to students</h2>
        <fieldset>
          <legend className="mb-1 text-xs font-bold uppercase tracking-wider text-heather-600">To</legend>
          <div className="flex flex-wrap gap-2">
            {[
              [true, "Whole class"],
              [false, "Choose people"],
            ].map(([v, label]) => (
              <label key={String(v)} className={`cursor-pointer rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${whole === v ? "bg-aub-950 text-white ring-aub-950" : "bg-white ring-heather-200 hover:bg-heather-50"}`}>
                <input type="radio" name="to" className="sr-only" checked={whole === v} onChange={() => setWhole(v as boolean)} />
                {label as string}
              </label>
            ))}
          </div>
          {whole ? (
            <div className="mt-3 space-y-1 text-sm">
              <p className="text-heather-700">
                {students.length} student{students.length === 1 ? "" : "s"} of {batch}
                {waiting > 0 && ` (${waiting} more haven't signed in yet and won't get it)`}.
              </p>
              <label className="flex items-center gap-2 font-semibold">
                <input type="checkbox" checked={withAuditors} onChange={(e) => setWithAuditors(e.target.checked)} className="h-4 w-4 accent-aub-950" />
                Include audit students ({auditors.length})
              </label>
            </div>
          ) : (
            <ul className="mt-3 max-h-64 space-y-1 overflow-y-auto rounded-lg bg-cream-50 p-2 text-sm ring-1 ring-heather-100">
              {people.map((p) => (
                <li key={p.id}>
                  <label className="flex items-center gap-2 rounded px-2 py-1 hover:bg-white">
                    <input
                      type="checkbox"
                      checked={picked.includes(p.id)}
                      onChange={(e) => setPicked((x) => (e.target.checked ? [...x, p.id] : x.filter((y) => y !== p.id)))}
                      className="h-4 w-4 accent-aub-950"
                    />
                    {p.label}
                    {p.auditing && <span className="rounded-full bg-heather-100 px-2 text-xs text-heather-700">audit</span>}
                  </label>
                </li>
              ))}
              {!people.length && <li className="px-2 py-1 text-heather-600">No one in this course has signed in yet.</li>}
            </ul>
          )}
        </fieldset>
        <Field label="Subject">
          <input className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} placeholder="e.g. Reading for Thursday" />
        </Field>
        <Field label="Message">
          <textarea className={inputCls} rows={7} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write as you would in an email." />
        </Field>
        {err && (
          <p role="alert" className="text-sm font-semibold text-due-600">
            {err}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void send()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-aub-950 px-4 py-2 text-sm font-semibold text-white hover:bg-aub-800 disabled:opacity-60"
          >
            <Send className="h-4 w-4" /> {busy ? "Sending…" : `Send to ${count} ${count === 1 ? "person" : "people"}`}
          </button>
          <span className="text-xs text-heather-600">They read it in their Inbox in KBU Canvas{session.live ? ", and by email once email is set up" : ""}.</span>
        </div>
      </section>

      <aside className="space-y-3">
        <h2 className="font-semibold">Sent in this course</h2>
        {sent.length === 0 && <p className="text-sm text-heather-600">Nothing sent yet.</p>}
        <ul className="space-y-2">
          {sent.map((m) => (
            <li key={m.id} className="rounded-xl bg-white p-4 text-sm ring-1 ring-heather-100">
              <p className="font-semibold">{m.subject}</p>
              <p className="text-xs text-heather-600">
                {dayMonth(m.sentAt)} ·{" "}
                {m.toWholeClass
                  ? `Whole class${m.includeAuditors ? " + audit students" : ", not audit students"}`
                  : m.to
                    ? m.to.map(name).join(", ")
                    : `${m.recipients ?? "?"} chosen`}
                {m.recipients != null && m.toWholeClass && ` · ${m.recipients} people`}
                {m.emailed && " · emailed"}
              </p>
              <p className="mt-1 line-clamp-2 text-heather-700">{m.body}</p>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

/* ---------------- Welcome video ---------------- */

function WelcomeVideo({ course, onSaved }: { course: Course; onSaved: (m?: string) => void }) {
  const edits = useRunEdits(course.id);
  const [link, setLink] = useState(edits?.video?.link ?? "");
  const [title, setTitle] = useState(edits?.video?.title ?? "");
  useUnsaved(link !== (edits?.video?.link ?? "") || title !== (edits?.video?.title ?? ""));
  const [err, setErr] = useState<string | null>(null);
  const ok = !!videoEmbed(link);
  return (
    <section className="rounded-xl bg-white p-5 ring-1 ring-heather-100">
      <h2 className="flex items-center gap-2 font-semibold">
        <Video className="h-4 w-4 text-rose-500" /> Welcome video
      </h2>
      <p className="mt-1 text-sm text-heather-700">
        Upload the video to KBU&apos;s YouTube channel as <strong>Unlisted</strong> (only people with the link can see it), then paste its link here. It plays on the
        course Home. Video links in a session&apos;s readings play the same way. (Panopto, Vimeo and Google Drive links work too.)
      </p>
      <div className="mt-3 grid gap-3 md:grid-cols-[1fr_16rem]">
        <Field label="Video link">
          <input className={inputCls} type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://youtu.be/…" />
        </Field>
        <Field label="Title">
          <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Welcome to the course" />
        </Field>
      </div>
      {link && ok && (
        <div className="mt-3 max-w-md">
          <VideoFrame link={link} title={title || "Welcome video"} />
        </div>
      )}
      {err && (
        <p role="alert" className="mt-2 text-sm font-semibold text-due-600">
          {err}
        </p>
      )}
      <div className="mt-3 flex gap-2">
        <Btn
          icon={<Save className="h-4 w-4" />}
          onClick={() => {
            if (link && !ok) return setErr("This link can't be played in the page. Paste the share link from Panopto, YouTube, Vimeo or Google Drive.");
            setErr(null);
            saveEdits(course.id, (e) => ({ ...e, video: link ? { link: link.trim(), title: title.trim() || undefined } : undefined }));
            onSaved(link ? undefined : "Video removed");
          }}
        >
          Save video
        </Btn>
      </div>
    </section>
  );
}

/* ---------------- Zoom link ---------------- */

/** Accepts a normal https meeting link (Zoom, or Google Meet / Teams if the course uses those). */
function meetingLinkProblem(link: string): string | null {
  let u: URL;
  try {
    u = new URL(link);
  } catch {
    return "This doesn't look like a link. Copy the whole invite link from Zoom, starting with https://";
  }
  if (u.protocol !== "https:") return "The link should start with https://";
  return null;
}

function ZoomLink({ course, onSaved }: { course: Course; onSaved: (m?: string) => void }) {
  const edits = useRunEdits(course.id);
  const [link, setLink] = useState(edits?.zoom?.link ?? "");
  const [passcode, setPasscode] = useState(edits?.zoom?.passcode ?? "");
  useUnsaved(link !== (edits?.zoom?.link ?? "") || passcode !== (edits?.zoom?.passcode ?? ""));
  const [err, setErr] = useState<string | null>(null);
  return (
    <section className="rounded-xl bg-white p-5 ring-1 ring-heather-100">
      <h2 className="flex items-center gap-2 font-semibold">
        <Laptop className="h-4 w-4 text-rose-500" /> Zoom link
      </h2>
      <p className="mt-1 text-sm text-heather-700">
        Paste the course&apos;s Zoom invite link (one link for all the online sessions). Students then see a <strong>Join on Zoom</strong> button for the next
        online session on the course Home. Only students and staff of this course see it.
      </p>
      <div className="mt-3 grid gap-3 md:grid-cols-[1fr_12rem]">
        <Field label="Zoom invite link">
          <input className={inputCls} type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://us02web.zoom.us/j/…" />
        </Field>
        <Field label="Passcode (if any)" hint="Shown next to the button">
          <input className={inputCls} value={passcode} onChange={(e) => setPasscode(e.target.value)} placeholder="e.g. 123456" />
        </Field>
      </div>
      {err && (
        <p role="alert" className="mt-2 text-sm font-semibold text-due-600">
          {err}
        </p>
      )}
      <div className="mt-3 flex gap-2">
        <Btn
          icon={<Save className="h-4 w-4" />}
          onClick={() => {
            const l = link.trim();
            const problem = l ? meetingLinkProblem(l) : null;
            if (problem) return setErr(problem);
            setErr(null);
            saveEdits(course.id, (e) => ({ ...e, zoom: l ? { link: l, passcode: passcode.trim() || undefined } : undefined }));
            onSaved(l ? undefined : "Zoom link removed");
          }}
        >
          Save Zoom link
        </Btn>
      </div>
    </section>
  );
}

/* ---------------- Grading ---------------- */

/** The class list: sample students in the prototype; with the database, the batch's real students. */
function useRoster(course: Course, batch: string): { list: RosterEntry[]; error: string | null } {
  const { live } = useSession();
  const [state, setState] = useState<{ list: RosterEntry[]; error: string | null; for: string } | null>(null);
  useEffect(() => {
    if (!live) return;
    let on = true;
    void db()
      .rpc("course_roster", { c: course.id })
      .then(({ data, error }) => {
        if (!on) return;
        const rows = (data ?? []) as { user_id: string | null; full_name: string; email: string; waiting: boolean; auditing?: boolean }[];
        setState({
          for: course.id,
          error: error ? "Couldn't load the class list." : null,
          list: rows.map((r, i) => ({ id: r.user_id ?? `waiting-${i}`, label: r.full_name || r.email, sample: false, waiting: r.waiting, auditing: !!r.auditing })),
        });
      });
    return () => {
      on = false;
    };
  }, [live, course.id]);
  if (!live) return { list: rosterFor(batch), error: null };
  return state?.for === course.id ? state : { list: [], error: null };
}

function Grading({ course, batch, outline, onSaved }: { course: Course; batch: string; outline: RunOutline; onSaved: (m?: string) => void }) {
  const edits = useRunEdits(course.id);
  const hand = useHandIns();
  const every = useAllHandIns();
  const session = useSession();
  const live = session.live;
  const by = session.teaches[course.id] === "instructor" || (session.admin && !session.teaches[course.id]) ? "Instructor" : "Teaching Assistant (TA)";
  const list = assignmentsFor(course, outline);
  const today = appToday();
  // Open on the assignment most recently due (the one most likely waiting to be graded), else the first.
  const [pick, setPick] = useState(() => [...list].filter((x) => Date.parse(x.due) <= Date.parse(today)).pop()?.id ?? list[0]?.id);
  const a = list.find((x) => x.id === pick) ?? list[0];
  const results = live ? {} : resultsFor(course);
  const fullRoster = useRoster(course, batch);
  const roster = { ...fullRoster, list: fullRoster.list.filter((r) => !r.auditing) };
  const auditors = fullRoster.list.filter((r) => r.auditing);
  const [openErr, setOpenErr] = useState<string | null>(null);
  const [onlyToGrade, setOnlyToGrade] = useState(false);
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [confirmRelease, setConfirmRelease] = useState(false);
  if (!a) return <p className="text-sm text-heather-600">No assignments yet.</p>;

  // What each student has for an assignment: handed in? graded?
  const info = (x: (typeof list)[number], st: RosterEntry, si: number) => {
    const xi = list.indexOf(x);
    const isDue = Date.parse(x.due) < Date.parse(today);
    const mine = live ? every[`${course.id}/${x.id}/${st.id}`] : st.sample ? hand[`${course.id}/${x.id}`] : undefined;
    const earlier = st.sample ? results[x.id]?.file : undefined;
    const file = mine ? { name: mine.name, at: mine.at } : earlier;
    const placeholder = !live && !st.sample && x.handIn !== false && course.status !== "upcoming" && (isDue || course.status === "past") && placeholderHandedIn(si, xi);
    const saved = edits?.grades?.[x.id]?.[st.id];
    const prior = st.sample ? results[x.id] : undefined;
    const graded = !!saved || prior?.score != null || !!prior?.complete;
    // Nothing to upload (journal, participation): ready to grade once it's due (or the course has finished).
    const handed = !!file || !!placeholder || (x.handIn === false && course.status !== "upcoming" && (isDue || course.status === "past"));
    return { mine, file, placeholder, saved, prior, graded, handed, isDue };
  };
  const toGrade = (x: (typeof list)[number]) => roster.list.filter((st, si) => !st.waiting && info(x, st, si).handed && !info(x, st, si).graded).length;

  const percent = (a.graded ?? "percent") === "percent";
  const rows = roster.list.map((st, si) => ({ st, si, ...info(a, st, si) }));
  const gradedCount = rows.filter((r) => r.graded).length;
  const waitingCount = rows.filter((r) => !r.st.waiting && r.handed && !r.graded).length;
  const shown = onlyToGrade ? rows.filter((r) => !r.st.waiting && r.handed && !r.graded) : rows;
  // Released: students see their grades. Sample grades already in the prototype's finished courses count as released.
  const released = (edits?.released ?? []).includes(a.id) || (!live && (results[a.id]?.score != null || !!results[a.id]?.complete));
  const nextAfter = (id: string) => {
    const at = shown.findIndex((r) => r.st.id === id);
    return shown.slice(at + 1).find((r) => !r.st.waiting && r.handed && !r.graded)?.st.id ?? null;
  };

  async function release() {
    setConfirmRelease(false);
    const err = await saveEdits(course.id, (e) => ({ ...e, released: [...new Set([...(e.released ?? []), a.id])] }));
    if (!err) onSaved(`Grades released: students see their grade and feedback for ${a.title}`);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Assignment to grade">
        {list.map((x) => {
          const n = toGrade(x);
          return (
            <button
              key={x.id}
              type="button"
              role="tab"
              aria-selected={x.id === a.id}
              onClick={() => {
                setPick(x.id);
                setOpenRow(null);
                setConfirmRelease(false);
              }}
              className={`min-h-11 rounded-full px-4 py-2 text-sm font-semibold ${x.id === a.id ? "bg-aub-950 text-white" : "bg-white text-aub-900 ring-1 ring-heather-200 hover:bg-heather-50"}`}
            >
              {x.title}
              {n > 0 && <span className={`ml-2 rounded-full px-1.5 py-px text-xs ${x.id === a.id ? "bg-white/20" : "bg-rose-100 text-rose-700"}`}>{n} to grade</span>}
            </button>
          );
        })}
      </div>

      <p className="text-sm text-heather-700">
        {a.handIn === false ? "Nothing to upload: grade from the sessions." : `Due ${weekdayDate(a.due)}, ${time(a.due)} (India time). Hand-in times are recorded by KBU Canvas.`}{" "}
        {course.status === "upcoming" && "The course hasn't opened, so nothing is handed in yet. "}
        {!live && (
          <>
            Only <strong>Sample Student</strong> is a real prototype student. The numbered students are placeholders.
          </>
        )}
      </p>

      {a.criteria?.length ? (
        <details open className="rounded-xl bg-cream-50 p-4 text-sm ring-1 ring-cream-200">
          <summary className="cursor-pointer font-semibold text-aub-950">What you look for{percent && !a.weightTbd ? ` · ${a.weight}% of the course grade` : ""}</summary>
          <ul className="mt-2 space-y-1">
            {a.criteria.map((c) => (
              <li key={c} className="flex gap-2 text-aub-900">
                <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-heather-600" /> {c}
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {/* Release: grades stay hidden from students until the teaching team releases the assignment */}
      {released ? (
        <p className="flex items-center gap-2 rounded-xl bg-ok-50 px-4 py-3 text-sm text-ok-700 ring-1 ring-ok-600/20">
          <Eye className="h-4 w-4 shrink-0" /> Released: each student sees their own grade and feedback. Grades you save now show straight away.
        </p>
      ) : (
        <div className="rounded-xl bg-peach-100 px-4 py-3 text-sm text-aub-900 ring-1 ring-due-600/20">
          <p className="flex items-center gap-2">
            <EyeOff className="h-4 w-4 shrink-0 text-due-600" />
            <span>
              <strong>Hidden from students.</strong> Grade everyone first; students see their grades only when you release them.
            </span>
          </p>
          {!confirmRelease ? (
            <button
              type="button"
              disabled={gradedCount === 0}
              onClick={() => setConfirmRelease(true)}
              className="mt-3 min-h-11 rounded-lg bg-aub-950 px-4 py-2 font-semibold text-white hover:bg-aub-800 disabled:opacity-40"
            >
              Release grades to students
            </button>
          ) : (
            <div role="alertdialog" aria-label="Release grades?" className="mt-3 rounded-lg bg-white p-3 ring-1 ring-heather-200">
              <p>
                Release {gradedCount} {gradedCount === 1 ? "grade" : "grades"} for <strong>{a.title}</strong>? Each student sees their own grade and feedback now.
                {waitingCount > 0 && ` ${waitingCount} hand-in${waitingCount > 1 ? "s are" : " is"} not graded yet; those show once you grade them.`}
              </p>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => void release()} className="min-h-11 rounded-lg bg-aub-950 px-4 py-2 font-semibold text-white hover:bg-aub-800">
                  Release
                </button>
                <button type="button" onClick={() => setConfirmRelease(false)} className="min-h-11 rounded-lg px-4 py-2 font-semibold text-heather-700 hover:bg-heather-50">
                  Not yet
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-aub-950">
          {gradedCount} of {rows.filter((r) => !r.st.waiting).length} graded
          {waitingCount > 0 && <span className="text-rose-700"> · {waitingCount} to grade</span>}
        </p>
        <div className="flex rounded-lg bg-heather-50 p-1 text-sm font-semibold" role="group" aria-label="Show">
          {[
            [false, "Everyone"],
            [true, "To grade"],
          ].map(([v, label]) => (
            <button
              key={String(v)}
              type="button"
              aria-pressed={onlyToGrade === v}
              onClick={() => setOnlyToGrade(v as boolean)}
              className={`min-h-10 rounded-md px-3 ${onlyToGrade === v ? "bg-white text-aub-950 shadow-sm" : "text-heather-700"}`}
            >
              {label as string}
            </button>
          ))}
        </div>
      </div>

      {(roster.error || openErr) && (
        <p role="alert" className="rounded-lg bg-due-50 p-3 text-sm font-semibold text-due-600">
          {roster.error ?? openErr}
        </p>
      )}
      <div className="overflow-hidden rounded-xl bg-white ring-1 ring-heather-100">
        {live && roster.list.length === 0 && !roster.error && <p className="p-4 text-sm text-heather-600">No students in {batch} yet. The programme office adds them under People.</p>}
        {onlyToGrade && shown.length === 0 && <p className="p-4 text-sm text-ok-700">Nothing left to grade for this assignment.</p>}
        <ul className="divide-y divide-heather-100">
          {shown.map(({ st, mine, file, placeholder, saved, prior, graded, handed, isDue }) => (
            <GradeRow
              key={`${a.id}-${st.id}`}
              label={st.label}
              sample={st.sample}
              waiting={!!st.waiting}
              percent={percent}
              open={openRow === st.id}
              onToggle={() => setOpenRow((o) => (o === st.id ? null : st.id))}
              hasNext={!!nextAfter(st.id)}
              status={
                st.waiting
                  ? "Hasn't signed in yet"
                  : a.handIn === false
                    ? "Nothing to upload"
                    : file
                      ? `Handed in${lateBy(file.at, a.due) ? ` ${lateBy(file.at, a.due).toUpperCase()}` : ""}: ${file.name} · ${dateTime(file.at)}`
                      : placeholder
                        ? "Handed in (placeholder)"
                        : course.status === "upcoming" || !isDue
                          ? "Not handed in yet"
                          : "Missing"
              }
              onOpen={mine?.path ? () => void openStored("handins", mine.path!).then(setOpenErr) : undefined}
              handed={handed && a.handIn !== false}
              initial={{ score: saved?.score ?? prior?.score, complete: saved?.complete ?? prior?.complete, feedback: saved?.feedback ?? prior?.feedback ?? "" }}
              graded={graded}
              onSave={async (g, next) => {
                const err = await saveEdits(course.id, (e) => ({
                  ...e,
                  grades: { ...e.grades, [a.id]: { ...(e.grades?.[a.id] ?? {}), [st.id]: { ...g, by, returned: nowIso() } } },
                }));
                if (err) return err;
                onSaved(released ? `Grade saved: ${st.label} can see it` : "Grade saved: hidden from students until you release grades");
                setOpenRow(next ? nextAfter(st.id) : null);
                return null;
              }}
            />
          ))}
        </ul>
      </div>
      {auditors.length > 0 && (
        <p className="text-sm text-heather-700">
          <strong>Auditing (not graded):</strong> {auditors.map((r) => r.label + (r.waiting ? " (hasn't signed in yet)" : "")).join(", ")}
        </p>
      )}
      {!live && <p className="text-xs text-heather-600">Real class lists come with logins (to confirm).</p>}
    </div>
  );
}

function GradeRow({
  label,
  sample,
  waiting,
  onOpen,
  percent,
  status,
  handed,
  initial,
  graded,
  open,
  onToggle,
  hasNext,
  onSave,
}: {
  label: string;
  sample: boolean;
  waiting: boolean;
  onOpen?: () => void;
  percent: boolean;
  status: string;
  handed: boolean;
  initial: { score?: number; complete?: boolean; feedback: string };
  graded: boolean;
  open: boolean;
  onToggle: () => void;
  hasNext: boolean;
  /** Saves; resolves to an error message (the form stays open with it) or null. `next`: open the next one to grade. */
  onSave: (g: { score?: number; complete?: boolean; feedback?: string }, next: boolean) => Promise<string | null>;
}) {
  const [score, setScore] = useState(initial.score != null ? String(initial.score) : "");
  const [complete, setComplete] = useState(!!initial.complete);
  const [feedback, setFeedback] = useState(initial.feedback);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const rowRef = useRef<HTMLLIElement>(null);
  useUnsaved(open && (score !== (initial.score != null ? String(initial.score) : "") || complete !== !!initial.complete || feedback !== initial.feedback));
  useEffect(() => {
    if (!open) return;
    rowRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    rowRef.current?.querySelector<HTMLElement>("input, textarea")?.focus({ preventScroll: true });
  }, [open]);

  async function submit(next: boolean) {
    let g: { score?: number; complete?: boolean; feedback?: string };
    if (percent) {
      const n = Number(score);
      if (score === "" || !Number.isFinite(n) || n < 0 || n > 100) return setErr("Enter a grade from 0 to 100.");
      g = { score: Math.round(n), feedback: feedback.trim() || undefined };
    } else g = { complete, feedback: feedback.trim() || undefined };
    setErr(null);
    setBusy(true);
    const problem = await onSave(g, next);
    setBusy(false);
    // The form stays open (with what was typed) if the save didn't go through.
    if (problem) setErr(`${problem} Your grade and feedback are still here: try again.`);
  }

  return (
    <li ref={rowRef} className={`scroll-mt-20 ${sample ? "bg-rose-50/40" : ""}`}>
      <div className="flex flex-wrap items-center gap-3 px-4 py-3">
        <div className="min-w-0 flex-1 basis-48">
          <p className="font-semibold">
            {label} {sample && <span className="ml-1 rounded-full bg-rose-100 px-2 py-0.5 text-xs text-rose-700">prototype student</span>}
          </p>
          <p className={`text-xs ${handed ? "text-ok-700" : status === "Missing" ? "text-due-600" : "text-heather-600"}`}>
            {status}
            {onOpen && (
              <button type="button" onClick={onOpen} className="ml-2 py-1 font-semibold text-heather-700 underline">
                Open file
              </button>
            )}
          </p>
        </div>
        <span className="font-display text-lg font-semibold">{initial.score != null ? `${initial.score}%` : initial.complete ? "Complete" : graded ? "Graded" : "–"}</span>
        {!waiting && (
          <Btn kind={open || graded ? "plain" : "primary"} onClick={onToggle}>
            {open ? "Close" : graded ? "Change" : "Grade"}
          </Btn>
        )}
      </div>
      {open && (
        <form
          noValidate
          className="grid gap-3 border-t border-heather-100 bg-cream-50 px-4 py-4 md:grid-cols-[10rem_1fr] md:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(false);
          }}
        >
          {percent ? (
            <Field label="Grade %">
              <input type="number" inputMode="numeric" min={0} max={100} className={inputCls} value={score} onChange={(e) => setScore(e.target.value)} />
            </Field>
          ) : (
            <label className="flex min-h-11 items-center gap-2 pb-2 text-sm font-semibold">
              <input type="checkbox" checked={complete} onChange={(e) => setComplete(e.target.checked)} className="h-5 w-5 accent-aub-950" />
              Complete
            </label>
          )}
          <Field label="Feedback to the student">
            <textarea className={inputCls} rows={3} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="What went well, and one thing to work on" />
          </Field>
          {err && (
            <p role="alert" className="text-sm font-semibold text-due-600 md:col-span-2">
              {err}
            </p>
          )}
          <div className="flex flex-wrap gap-2 md:col-span-2">
            <Btn type="submit" icon={<Save className="h-4 w-4" />} disabled={busy}>
              {busy ? "Saving…" : "Save"}
            </Btn>
            {hasNext && (
              <Btn kind="plain" disabled={busy} onClick={() => void submit(true)}>
                Save and next
              </Btn>
            )}
          </div>
        </form>
      )}
    </li>
  );
}
