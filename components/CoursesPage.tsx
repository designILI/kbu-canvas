"use client";
// The Courses page (rail → Courses): every course of the person's own, and "More learning at KBU": workshops,
// professional development, integrated learning and independent courses they can join (lib/learning.ts).
import Link from "next/link";
import { useEffect, useState } from "react";
import { Award, BookOpen, CalendarDays, Check, Clock, ExternalLink, MapPin, Settings2, Star, Users } from "lucide-react";
import type { Course } from "@/lib/types";
import {
  KIND_LABEL,
  KIND_PLURAL,
  isFinished,
  startLiveOfferings,
  useOfferings,
  loadInterestList,
  setInterest,
  startLiveInterests,
  useInterests,
  type InterestRow,
  type Offering,
  type OfferingKind,
} from "@/lib/learning";
import { dayMonth, daysUntil } from "@/lib/format";
import CourseImage from "./CourseImage";
import { useSession } from "./Session";
import { ToConfirmFlag } from "./ui";

type Tab = "mine" | "more";
const KIND_TONE: Record<OfferingKind, string> = {
  workshop: "bg-rose-50 text-rose-700",
  pd: "bg-heather-100 text-aub-900",
  integrated: "bg-cream-100 text-aub-900",
  independent: "bg-ok-50 text-ok-700",
};

/** What people see in More learning: not drafts, not finished ones (the programme office manages those). */
export function useShownOfferings(today: string): Offering[] | null {
  const { live } = useSession();
  useEffect(() => {
    if (live) startLiveOfferings();
  }, [live]);
  const all = useOfferings();
  return all && all.filter((o) => o.status !== "draft" && !isFinished(o, today)).sort((a, b) => a.starts.localeCompare(b.starts));
}

export default function CoursesPage({
  courses,
  today,
  teaching,
  batch = null,
}: {
  courses: Course[];
  today: string;
  teaching: boolean;
  /** The student's batch ("b1" / "b2"), for offerings only one batch can join; null for staff and audit students. */
  batch?: "b1" | "b2" | null;
}) {
  const [tab, setTab] = useState<Tab>("mine");
  const offerings = useShownOfferings(today);
  useEffect(() => {
    if (location.hash === "#more") setTab("more");
  }, []);
  const show = (t: Tab) => {
    setTab(t);
    history.replaceState(null, "", t === "more" ? "#more" : location.pathname);
  };
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-6 py-6">
      <div>
        <h1 className="text-3xl font-semibold">Courses</h1>
        <p className="mt-1 text-sm text-heather-700">
          {teaching ? "The courses you teach, and more learning at KBU." : "All your courses, and more learning at KBU you can join."}
        </p>
      </div>
      <div className="flex gap-1 rounded-xl bg-heather-50 p-1 ring-1 ring-heather-100 sm:inline-flex" role="tablist">
        {(
          [
            ["mine", teaching ? "Courses you teach" : "My courses", courses.length],
            ["more", "More learning", offerings?.length ?? 0],
          ] as const
        ).map(([t, label, n]) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => show(t)}
            className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition sm:flex-none ${tab === t ? "bg-white text-aub-950 shadow-sm ring-1 ring-heather-200" : "text-heather-700 hover:text-aub-950"}`}
          >
            {label} <span className="ml-1 text-xs font-bold text-heather-600">{n}</span>
          </button>
        ))}
      </div>
      {tab === "mine" ? <MyCourses courses={courses} today={today} /> : <MoreLearning today={today} offerings={offerings} batch={teaching ? null : batch} staff={teaching} />}
    </div>
  );
}

/* ---------------- My courses ---------------- */

function MyCourses({ courses, today }: { courses: Course[]; today: string }) {
  const groups = [
    { title: "Now", list: courses.filter((c) => c.status === "current") },
    { title: "Coming up", list: courses.filter((c) => c.status === "upcoming") },
    { title: "Finished", list: courses.filter((c) => c.status === "past") },
  ].filter((g) => g.list.length);
  if (!courses.length) return <p className="rounded-xl bg-white p-6 text-sm text-heather-700 ring-1 ring-heather-100">No courses yet.</p>;
  return (
    <div className="space-y-6">
      {groups.map((g) => (
        <section key={g.title}>
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-heather-600">
            {g.title} · {g.list.length}
          </h2>
          <ul className="divide-y divide-heather-100 overflow-hidden rounded-xl bg-white ring-1 ring-heather-100">
            {g.list.map((c) => (
              <li key={c.id}>
                <Link href={`/courses/${c.id}`} className={`group flex items-center gap-4 p-3 hover:bg-heather-50 ${c.status === "past" ? "opacity-80" : ""}`}>
                  <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg sm:h-14 sm:w-24">
                    <CourseImage course={c} kind="card" className="h-full w-full" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-heather-100 px-1.5 py-px text-[11px] font-bold tracking-wide text-aub-950">{c.code}</span>
                      <span className="text-xs font-semibold text-heather-600">{c.termLabel}</span>
                      {c.credits ? <span className="text-xs font-semibold text-heather-600">· {c.credits} credits</span> : null}
                    </span>
                    <span className="mt-0.5 block font-semibold leading-snug text-aub-950 group-hover:underline">{c.title}</span>
                    {c.faculty?.length ? <span className="block truncate text-xs text-heather-600">{c.faculty.join(", ")}</span> : null}
                    {/* Phone: the status under the title (on a computer it sits on the right) */}
                    <span className="mt-0.5 block text-xs font-semibold text-heather-700 sm:hidden">
                      {c.status === "upcoming" && c.opens
                        ? daysUntil(c.opens, today) > 0
                          ? `Opens ${dayMonth(c.opens)} · in ${daysUntil(c.opens, today)} days`
                          : "Opening soon"
                        : c.status === "past"
                          ? "Finished"
                          : "Open now"}
                    </span>
                  </span>
                  <span className="hidden shrink-0 text-xs font-semibold text-heather-700 sm:block">
                    {c.status === "upcoming" && c.opens
                      ? daysUntil(c.opens, today) > 0
                        ? `Opens ${dayMonth(c.opens)}`
                        : "Opening soon"
                      : c.status === "past"
                        ? "Finished"
                        : "Open now"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/* ---------------- More learning at KBU ---------------- */

function MoreLearning({ today, offerings, batch, staff }: { today: string; offerings: Offering[] | null; batch: "b1" | "b2" | null; staff: boolean }) {
  const { live, userId, admin } = useSession();
  const marks = useInterests();
  const [kind, setKind] = useState<OfferingKind | "all" | "mine">("all");
  const [msg, setMsg] = useState<string | null>(null);
  const [who, setWho] = useState<InterestRow[] | null>(null);
  useEffect(() => {
    if (live && userId) startLiveInterests(userId);
  }, [live, userId]);
  useEffect(() => {
    if (live && admin) void loadInterestList().then(setWho);
  }, [live, admin, marks]);

  const list = (offerings ?? []).filter((o) => (kind === "all" ? true : kind === "mine" ? marks.includes(o.id) : o.kind === kind));
  const canManage = !live || admin;
  const chips: [typeof kind, string][] = [
    ["all", "All"],
    ...(Object.keys(KIND_PLURAL) as OfferingKind[]).map((k) => [k, KIND_PLURAL[k]] as [OfferingKind, string]),
    ["mine", `My interests${marks.length ? ` · ${marks.length}` : ""}`],
  ];

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-cream-50 p-4 text-sm text-aub-900 ring-1 ring-cream-200">
        <p className="flex flex-wrap items-center gap-2 font-semibold">
          <Award className="h-4 w-4 text-rose-500" /> Workshops, professional development and courses you can join, many for credit.
        </p>
        <p className="mt-1 text-heather-700">Tap <b>I&apos;m interested</b> and the programme office will contact you with details and how to sign up.</p>
        {canManage && (
          <Link href="/courses/manage" className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-aub-950 ring-1 ring-heather-200 hover:bg-heather-50">
            <Settings2 className="h-4 w-4" /> Manage this list{!live && " (programme office)"}
          </Link>
        )}
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Show">
        {chips.map(([k, label]) => (
          <button
            key={k}
            type="button"
            aria-pressed={kind === k}
            onClick={() => setKind(k)}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold ring-1 transition ${kind === k ? "bg-aub-950 text-white ring-aub-950" : "bg-white text-heather-700 ring-heather-200 hover:bg-heather-50"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {msg && (
        <p role="alert" className="text-sm font-semibold text-due-600">
          {msg}
        </p>
      )}

      {offerings === null ? (
        <p className="text-sm text-heather-600">Opening…</p>
      ) : list.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-sm text-heather-700 ring-1 ring-heather-100">
          {kind === "mine" ? "Nothing marked yet. Tap I'm interested on anything you'd like to join." : "Nothing here at the moment. New workshops and courses appear here when the programme office adds them."}
        </p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {list.map((o) => {
            const on = marks.includes(o.id);
            const days = daysUntil(o.starts, today);
            const people = who?.filter((w) => w.offering === o.id) ?? [];
            return (
              <li key={o.id} className="flex flex-col rounded-xl bg-white p-5 shadow-[0_1px_3px_rgba(30,14,42,0.06)] ring-1 ring-heather-100">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${KIND_TONE[o.kind]}`}>{KIND_LABEL[o.kind]}</span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-aub-950">
                    <Award className="h-3.5 w-3.5 text-rose-500" />
                    {o.credits ? `${o.credits} credit${o.credits !== 1 ? "s" : ""}` : "Certificate, no credit"}
                  </span>
                  {o.placeholder && <ToConfirmFlag id="learning-catalogue" link={false} />}
                </div>
                <h3 className="mt-2 text-lg font-semibold leading-snug text-aub-950">{o.title}</h3>
                <p className="mt-1 text-sm text-aub-900">{o.about}</p>
                <ul className="mt-3 space-y-1 text-sm text-heather-700">
                  <li className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 shrink-0 text-rose-500" /> {o.when}
                    {days > 0 && days <= 60 && <span className="text-xs font-semibold text-rose-700">· in {days} days</span>}
                  </li>
                  <li className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 shrink-0 text-rose-500" /> {o.where}
                  </li>
                  <li className="flex items-center gap-2">
                    <Clock className="h-4 w-4 shrink-0 text-rose-500" /> {o.length}
                  </li>
                  <li className="flex items-center gap-2">
                    <Users className="h-4 w-4 shrink-0 text-rose-500" /> For: {o.who}
                  </li>
                </ul>
                {(o.howToJoin || o.link) && (
                  <p className="mt-3 text-sm text-aub-900">
                    {o.howToJoin && <span><b>How to join:</b> {o.howToJoin} </span>}
                    {o.link && (
                      <a href={o.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-aub-950 underline">
                        Sign-up form <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </p>
                )}
                <div className="mt-auto flex flex-wrap items-center gap-3 pt-4">
                  {o.onlyBatch && !staff && batch !== o.onlyBatch && !on ? (
                    <span className="rounded-lg bg-heather-50 px-3 py-2 text-sm font-semibold text-heather-700">
                      Only for {o.onlyBatch === "b1" ? "Batch 1" : "Batch 2"}
                    </span>
                  ) : o.status === "closed" && !on ? (
                    <span className="rounded-lg bg-heather-50 px-3 py-2 text-sm font-semibold text-heather-700">Not taking names now</span>
                  ) : (
                  <button
                    disabled={o.status === "closed" && !on}
                    type="button"
                    aria-pressed={on}
                    onClick={() => void setInterest(o.id, !on).then(setMsg)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition ${on ? "bg-ok-50 text-ok-700 ring-1 ring-ok-600/30" : "text-aub-950 ring-1 ring-heather-300 hover:bg-heather-50"}`}
                  >
                    {on ? <Check className="h-4 w-4" /> : <Star className="h-4 w-4" />} {on ? "Interested" : "I'm interested"}
                  </button>
                  )}
                  {on && <span className="text-xs text-heather-700">The programme office will be in touch. Changed your mind? Tap again.</span>}
                </div>
                {live && admin && who && (
                  <details className="mt-3 rounded-lg bg-heather-50 px-3 py-2 text-sm">
                    <summary className="cursor-pointer font-semibold text-aub-950">
                      {people.length} interested <span className="font-normal text-heather-600">(only the programme office sees this)</span>
                    </summary>
                    {people.length > 0 && (
                      <ul className="mt-2 space-y-1">
                        {people.map((p) => (
                          <li key={p.email}>
                            {p.name} · <a className="underline" href={`mailto:${p.email}`}>{p.email}</a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="flex items-center gap-1.5 text-xs text-heather-600">
        <BookOpen className="h-3.5 w-3.5" /> Credits count towards your record once you finish and the programme office confirms them.
      </p>
    </div>
  );
}
