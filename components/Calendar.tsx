"use client";
// The calendar: class sessions, due dates and events for the person's courses, on top of the KBU terms.
// Sessions and due dates include the teaching team's changes (lib/edits.ts). Month grid on laptops,
// a list on phones; "Add to my calendar" downloads everything as an .ics file (Google, Outlook, Apple).
import Link from "next/link";
import { useMemo, useState } from "react";
import { Bell, CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Clock, FileText, MapPin, Sparkles, Video } from "lucide-react";
import type { CalendarEvent, Course, Term } from "@/lib/types";
import { applyEdits, assignmentsFor, outlineFor, sessionsFor } from "@/lib/mock/courseContent";
import { useAllEdits } from "@/lib/edits";
import { useReminderCourses } from "@/lib/reminders";
import { useSession } from "./Session";
import ReminderToggle, { canRemind } from "./ReminderToggle";
import ReminderChannels from "./ReminderChannels";
import { time } from "@/lib/format";

type Kind = "session" | "due" | "event";
type Item = { id: string; kind: Kind; title: string; start: string; end?: string; allDay?: boolean; course?: Course; href?: string; where?: string };

const TZ = "Asia/Kolkata";
const ymd = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: TZ }); // YYYY-MM-DD in India time
const addDays = (d: string, n: number) => {
  const x = new Date(`${d}T12:00:00Z`);
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
};
const monthName = (y: number, m: number) => new Date(Date.UTC(y, m, 15)).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
const dayLabel = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

const CHIP = ["bg-rose-100 text-rose-700", "bg-heather-100 text-heather-700", "bg-peach-100 text-due-600", "bg-ok-50 text-ok-700", "bg-cream-200 text-aub-800", "bg-aub-950/10 text-aub-900"];
const chip = (it: Item) => (it.kind === "event" && !it.course ? "bg-aub-950 text-white" : CHIP[(it.course?.palette ?? 0) % CHIP.length]);
const ICON = { session: Video, due: FileText, event: Sparkles };

function buildItems(courses: Course[], events: CalendarEvent[], edits: ReturnType<typeof useAllEdits>): Item[] {
  const byId = new Map(courses.map((c) => [c.id, c]));
  const items: Item[] = events.map((e) => ({ id: `e-${e.id}`, kind: "event", title: e.title, start: e.when, where: e.where, course: e.courseId ? byId.get(e.courseId) : undefined }));
  for (const c of courses) {
    const base = outlineFor(c);
    if (!base) continue;
    const o = applyEdits(base, edits[c.id]);
    for (const s of sessionsFor(c, o))
      items.push({
        id: `s-${c.id}-${s.n}`,
        kind: "session",
        title: `Session ${s.n}: ${s.title}`,
        start: s.when,
        end: s.ends,
        allDay: s.ownTime,
        course: c,
        href: `/courses/${c.id}/sessions#session-${s.n}`,
        where: s.ownTime ? "In your own time (subgroup)" : (s.place ?? (s.mode === "in-person" ? "In person at KBU" : "Online (Zoom)")),
      });
    for (const a of assignmentsFor(c, o)) items.push({ id: `a-${c.id}-${a.id}`, kind: "due", title: `Due: ${a.title}`, start: a.due, course: c, href: `/courses/${c.id}/assignments/${a.id}` });
  }
  return items.sort((a, b) => a.start.localeCompare(b.start));
}

/* -------- .ics for Google / Outlook / Apple calendars -------- */
const icsTime = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, (m) => "\\" + m);
function toIcs(items: Item[], remind: string[]): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//KBU Canvas//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:KBU Canvas", "X-WR-TIMEZONE:Asia/Kolkata"];
  const stamp = icsTime(new Date().toISOString());
  for (const it of items) {
    const end = it.end ?? new Date(Date.parse(it.start) + (it.kind === "due" ? 0 : 90 * 60000)).toISOString();
    const start = it.kind === "due" ? new Date(Date.parse(it.start) - 30 * 60000).toISOString() : it.start;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${it.id}@kbu-canvas`,
      `DTSTAMP:${stamp}`,
      ...(it.allDay ? [`DTSTART;VALUE=DATE:${ymd(it.start).replace(/-/g, "")}`] : [`DTSTART:${icsTime(start)}`, `DTEND:${icsTime(end)}`]),
      `SUMMARY:${icsText((it.course ? `[${it.course.code}] ` : "") + it.title)}`,
      ...(it.where ? [`LOCATION:${icsText(it.where)}`] : []),
      // A deadline's entry starts 30 minutes before it; for courses with reminders on, an alarm rings then.
      ...(it.kind === "due" && it.course && remind.includes(it.course.id) ? ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsText(`${it.title} in 30 minutes`)}`, "TRIGGER:PT0M", "END:VALARM"] : []),
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export default function Calendar({
  courses,
  events,
  terms,
  today,
  channels = { email: false, phone: false },
}: {
  courses: Course[];
  events: CalendarEvent[];
  terms: Term[];
  today: string;
  channels?: { email: boolean; phone: boolean };
}) {
  const edits = useAllEdits();
  const remind = useReminderCourses();
  const session = useSession();
  const all = useMemo(() => buildItems(courses, events, edits), [courses, events, edits]);
  const [hidden, setHidden] = useState<string[]>([]);
  const items = all.filter((it) => !(it.course && hidden.includes(it.course.id)));
  const todayD = ymd(today);
  const [ym, setYm] = useState(() => {
    // Start on this month, or the month of the next thing if this month is empty.
    const next = all.find((i) => ymd(i.start) >= todayD);
    const d = all.some((i) => ymd(i.start).slice(0, 7) === todayD.slice(0, 7)) || !next ? todayD : ymd(next.start);
    return { y: Number(d.slice(0, 4)), m: Number(d.slice(5, 7)) - 1 };
  });
  const [picked, setPicked] = useState<string | null>(null);

  const byDay = new Map<string, Item[]>();
  for (const it of items) {
    const d = ymd(it.start);
    byDay.set(d, [...(byDay.get(d) ?? []), it]);
  }
  const first = `${ym.y}-${String(ym.m + 1).padStart(2, "0")}-01`;
  const lead = (new Date(`${first}T12:00:00Z`).getUTCDay() + 6) % 7; // Monday first
  const gridStart = addDays(first, -lead);
  const days = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const weeks = days[35].slice(0, 7) === first.slice(0, 7) ? 6 : 5;
  const termOf = (d: string) => terms.find((t) => d >= t.starts && d <= t.ends);
  const monthTerms = terms.filter((t) => t.starts.slice(0, 7) <= first.slice(0, 7) && t.ends.slice(0, 7) >= first.slice(0, 7));
  const upcoming = items.filter((i) => ymd(i.start) >= todayD).slice(0, 8);
  const shownDay = picked ?? null;
  const move = (n: number) => {
    setPicked(null);
    setYm(({ y, m }) => ({ y: y + Math.floor((m + n) / 12), m: (((m + n) % 12) + 12) % 12 }));
  };
  const withItems = courses.filter((c) => all.some((i) => i.course?.id === c.id));

  function download() {
    const blob = new Blob([toIcs(items, remind)], { type: "text/calendar" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "kbu-canvas.ics";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="flex flex-col gap-6 px-6 py-6 lg:flex-row lg:px-8">
      <div className="min-w-0 flex-1 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="flex items-center gap-2 text-3xl font-semibold">
            <CalendarDays className="h-7 w-7 text-rose-500" /> Calendar
          </h1>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => move(-1)} className="rounded-lg p-2 hover:bg-heather-50" aria-label="Previous month">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <p className="w-44 text-center font-display text-lg font-semibold">{monthName(ym.y, ym.m)}</p>
            <button type="button" onClick={() => move(1)} className="rounded-lg p-2 hover:bg-heather-50" aria-label="Next month">
              <ChevronRight className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setYm({ y: Number(todayD.slice(0, 4)), m: Number(todayD.slice(5, 7)) - 1 });
                setPicked(todayD);
              }}
              className="ml-1 rounded-lg border border-heather-200 px-3 py-1.5 text-sm font-semibold hover:bg-heather-50"
            >
              Today
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {monthTerms.map((t) => (
            <span key={t.id} className="rounded-full bg-heather-100 px-2.5 py-1 font-semibold text-heather-700">
              {t.label}
              {t.optional ? " (optional)" : ""} · {new Date(t.starts).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" })}–
              {new Date(t.ends).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" })}
            </span>
          ))}
          {!monthTerms.length && <span className="text-heather-600">Break between terms</span>}
        </div>

        {/* Month grid (laptops and tablets) */}
        <div className="hidden overflow-hidden rounded-xl bg-white ring-1 ring-heather-100 md:block">
          <div className="grid grid-cols-7 border-b border-heather-100 text-center text-xs font-bold uppercase tracking-wider text-heather-600">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d} className="py-2">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {days.slice(0, weeks * 7).map((d) => {
              const inMonth = d.slice(0, 7) === first.slice(0, 7);
              const list = byDay.get(d) ?? [];
              const t = termOf(d);
              const isToday = d === todayD;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setPicked(d === picked ? null : d)}
                  aria-label={`${dayLabel(d)}: ${list.length ? `${list.length} item${list.length > 1 ? "s" : ""}` : "nothing"}`}
                  className={`min-h-28 border-b border-r border-heather-100 p-1.5 text-left align-top hover:bg-cream-50 ${inMonth ? "" : "bg-cream-50/60 text-heather-400"} ${
                    picked === d ? "ring-2 ring-inset ring-rose-400" : ""
                  } ${t && inMonth ? "bg-heather-50/40" : ""}`}
                >
                  <span className="flex items-center justify-between">
                    <span className={`grid h-6 w-6 place-items-center rounded-full text-xs font-semibold ${isToday ? "bg-rose-500 text-white" : ""}`}>{Number(d.slice(8))}</span>
                    {t && t.starts === d && <span className="truncate rounded bg-heather-600 px-1 text-[10px] font-bold text-white">{t.label.split(" · ")[1]} starts</span>}
                  </span>
                  <span className="mt-1 block space-y-0.5">
                    {list.slice(0, 3).map((it) => (
                      <span key={it.id} className={`block truncate rounded px-1 py-0.5 text-[11px] font-semibold ${chip(it)}`} title={it.title}>
                        {it.kind === "due" ? "Due " : !it.allDay ? `${time(it.start)} ` : ""}
                        {it.course?.code && it.kind !== "event" ? `${it.course.code} ` : ""}
                        {it.kind === "due" ? it.title.replace(/^Due: /, "") : it.title.replace(/^Session \d+: /, "")}
                      </span>
                    ))}
                    {list.length > 3 && <span className="block px-1 text-[11px] font-semibold text-heather-600">+{list.length - 3} more</span>}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* The picked day, or on phones the month as a list */}
        <DayList
          title={shownDay ? dayLabel(shownDay) : `All of ${monthName(ym.y, ym.m)}`}
          items={shownDay ? (byDay.get(shownDay) ?? []) : items.filter((i) => ymd(i.start).slice(0, 7) === first.slice(0, 7))}
          showDates={!shownDay}
          className={shownDay ? "" : "md:hidden"}
          empty={shownDay ? "Nothing on this day." : "Nothing this month."}
        />
      </div>

      <aside className="shrink-0 space-y-5 lg:w-80">
        <section className="rounded-xl bg-white p-4 ring-1 ring-heather-100">
          <h2 className="mb-2 font-semibold">Coming up</h2>
          {upcoming.length ? <DayList items={upcoming} showDates compact /> : <p className="text-sm text-heather-600">Nothing coming up.</p>}
        </section>
        {withItems.length > 1 && (
          <section className="rounded-xl bg-white p-4 ring-1 ring-heather-100">
            <h2 className="mb-2 font-semibold">Show courses</h2>
            <ul className="space-y-1.5 text-sm">
              {withItems.map((c) => (
                <li key={c.id}>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={!hidden.includes(c.id)}
                      onChange={(e) => setHidden((h) => (e.target.checked ? h.filter((x) => x !== c.id) : [...h, c.id]))}
                      className="h-4 w-4 accent-aub-950"
                    />
                    <span className={`h-3 w-3 shrink-0 rounded-sm ${CHIP[c.palette % CHIP.length].split(" ")[0]}`} />
                    <span className="truncate">
                      {c.code} · {c.title}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        )}
        {courses.some((c) => canRemind(c, session.auditing, session.preview) && all.some((i) => i.kind === "due" && i.course?.id === c.id)) && (
          <section className="rounded-xl bg-white p-4 ring-1 ring-heather-100">
            <h2 className="flex items-center gap-2 font-semibold">
              <Bell className="h-4 w-4 text-rose-500" /> Deadline reminders
            </h2>
            <p className="mt-1 text-xs text-heather-600">A reminder 30 minutes before each deadline, for the courses you turn on.</p>
            <ul className="mt-3 divide-y divide-heather-100">
              {courses
                .filter((c) => canRemind(c, session.auditing, session.preview) && all.some((i) => i.kind === "due" && i.course?.id === c.id))
                .map((c) => (
                  <li key={c.id} className="py-2.5">
                    <ReminderToggle course={c} row />
                  </li>
                ))}
            </ul>
            <ReminderChannels email={channels.email} phone={channels.phone} />
          </section>
        )}
        <section className="rounded-xl bg-white p-4 text-sm ring-1 ring-heather-100">
          <button type="button" onClick={download} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-aub-950 px-3 py-2 font-semibold text-white hover:bg-aub-800">
            <CalendarPlus className="h-4 w-4" /> Add to my calendar
          </button>
          <p className="mt-2 text-xs text-heather-600">Downloads a file that Google Calendar, Outlook or your phone&apos;s calendar can import, with an alarm 30 minutes before each deadline in the courses you turned reminders on for. All times are India time (IST). Download it again when dates change.</p>
        </section>
      </aside>
    </div>
  );
}

function DayList({ title, items, showDates, compact, className = "", empty }: { title?: string; items: Item[]; showDates?: boolean; compact?: boolean; className?: string; empty?: string }) {
  return (
    <section className={className}>
      {title && <h2 className="mb-2 text-lg font-semibold">{title}</h2>}
      {items.length === 0 ? (
        <p className="rounded-xl bg-white p-4 text-sm text-heather-600 ring-1 ring-heather-100">{empty}</p>
      ) : (
        <ul className={compact ? "space-y-3" : "divide-y divide-heather-100 overflow-hidden rounded-xl bg-white ring-1 ring-heather-100"}>
          {items.map((it) => {
            const Icon = ICON[it.kind];
            const body = (
              <span className={`flex gap-3 ${compact ? "" : "p-3"}`}>
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${chip(it)}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold leading-snug">{it.title}</span>
                  <span className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-heather-700">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {showDates && `${new Date(it.start).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: TZ })}, `}
                      {it.allDay ? "any time this day" : it.kind === "due" ? `by ${time(it.start)}` : `${time(it.start)}${it.end ? `–${time(it.end)}` : ""}`}
                    </span>
                    {it.course && it.kind !== "event" && <span>{it.course.code}</span>}
                    {it.where && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {it.where}
                      </span>
                    )}
                  </span>
                </span>
              </span>
            );
            return (
              <li key={it.id}>
                {it.href ? (
                  <Link href={it.href} className={`block ${compact ? "-m-1 rounded-lg p-1" : ""} hover:bg-cream-50`}>
                    {body}
                  </Link>
                ) : (
                  body
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
