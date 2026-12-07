"use client";
// The first-time tour: a few calm screens, each with a simple picture and one or two sentences.
// It opens by itself the first time someone reaches their start page (remembered on this device),
// and can be taken again from Help. Two tours: one for students, one for the teaching team.
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CircleCheck,
  CircleHelp,
  CircleUserRound,
  ClipboardCheck,
  FileText,
  Inbox,
  LayoutDashboard,
  Megaphone,
  MousePointerClick,
  Paperclip,
  PlayCircle,
  X,
} from "lucide-react";
import MountainBand from "./MountainBand";
import { useSession } from "./Session";
import { db } from "@/lib/supabase/client";

export type TourKind = "student" | "teaching";
type Step = { title: string; text: string; picture: ReactNode };

const seenKey = (kind: TourKind) => `kbu_tour_${kind}_v1`;

/* ---------- small drawings used in the pictures ---------- */

function Stage({ children }: { children: ReactNode }) {
  return <div className="relative grid h-52 place-items-center overflow-hidden rounded-2xl bg-cream-100 sm:h-56">{children}</div>;
}

function MiniCard({ palette, title, pointer }: { palette: number; title: string; pointer?: boolean }) {
  return (
    <div className={`relative w-28 overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-heather-100 ${pointer ? "-translate-y-1 ring-2 ring-rose-400" : ""}`}>
      <MountainBand palette={palette} className="h-14 w-full" />
      <div className="space-y-1.5 p-2.5">
        <p className="text-[11px] font-semibold leading-tight text-aub-950">{title}</p>
        <div className="h-1.5 w-12 rounded bg-heather-100" />
      </div>
      {pointer && <MousePointerClick className="absolute bottom-2 right-2 h-6 w-6 text-rose-700" />}
    </div>
  );
}

function RailPicture() {
  const items = [
    { icon: <LayoutDashboard className="h-4 w-4" />, label: "Dashboard", on: true },
    { icon: <BookOpen className="h-4 w-4" />, label: "Courses" },
    { icon: <CalendarDays className="h-4 w-4" />, label: "Calendar" },
    { icon: <Inbox className="h-4 w-4" />, label: "Inbox" },
    { icon: <CircleHelp className="h-4 w-4" />, label: "Help" },
  ];
  return (
    <Stage>
      <div className="flex h-full w-full">
        <div className="flex w-20 flex-col items-center justify-center gap-0.5 bg-aub-950 py-2">
          {items.map((i) => (
            <span
              key={i.label}
              className={`flex w-16 flex-col items-center gap-0.5 rounded-md py-0.5 text-[9px] font-semibold ${i.on ? "bg-white/15 text-white" : "text-heather-200"}`}
            >
              <span className={i.on ? "text-rose-400" : ""}>{i.icon}</span>
              {i.label}
            </span>
          ))}
        </div>
        <div className="flex flex-1 flex-col justify-center gap-3 px-6">
          <div className="h-3 w-32 rounded bg-heather-200" />
          <div className="h-2 w-44 rounded bg-heather-100" />
          <div className="mt-2 flex gap-2">
            <div className="h-14 w-20 rounded-lg bg-white ring-1 ring-heather-100" />
            <div className="h-14 w-20 rounded-lg bg-white ring-1 ring-heather-100" />
          </div>
        </div>
      </div>
    </Stage>
  );
}

function MenuPicture() {
  const menu = ["Home", "Sessions", "Syllabus", "Readings", "Assignments", "Grades", "Teaching Team"];
  return (
    <Stage>
      <div className="flex gap-4">
        <ul className="w-32 space-y-0.5 rounded-xl bg-white p-2 shadow-sm ring-1 ring-heather-100">
          {menu.map((m, i) => (
            <li
              key={m}
              className={`rounded border-l-[3px] px-2 py-0.5 text-[11px] ${i === 0 ? "border-rose-500 bg-rose-50 font-bold text-aub-950" : "border-transparent text-heather-700"}`}
            >
              {m}
            </li>
          ))}
        </ul>
        <div className="hidden w-36 space-y-2 sm:block">
          <div className="h-3 w-28 rounded bg-heather-200" />
          <MountainBand palette={2} className="h-12 w-full rounded-lg" />
          <div className="grid grid-cols-2 gap-1.5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-7 rounded-md bg-white ring-1 ring-heather-100" />
            ))}
          </div>
        </div>
      </div>
    </Stage>
  );
}

function TodoPicture() {
  const rows = [
    { t: "Read the Student Handbook", d: "Due in 5 days", late: false },
    { t: "School context map", d: "Due Sun, 28 Feb", late: false },
    { t: "Pre-arrival survey", d: "2 days late", late: true },
  ];
  return (
    <Stage>
      <div className="w-64 rounded-xl bg-white p-3 shadow-sm ring-1 ring-heather-100">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-aub-950">
          <ClipboardCheck className="h-3.5 w-3.5 text-rose-500" /> To Do
        </p>
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.t} className="flex items-start gap-2">
              <span className={`mt-0.5 h-3 w-3 shrink-0 rounded-full ${r.late ? "bg-due-600" : "bg-heather-200"}`} />
              <span>
                <span className="block text-[11px] font-semibold leading-tight text-aub-950">{r.t}</span>
                <span className={`block text-[10px] ${r.late ? "font-semibold text-due-600" : "text-heather-600"}`}>{r.d}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Stage>
  );
}

function HandInPicture() {
  return (
    <Stage>
      <div className="flex items-center gap-3">
        <span className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-aub-950 shadow-sm ring-1 ring-heather-100">
          <Paperclip className="h-4 w-4 text-heather-600" /> my-essay.pdf
        </span>
        <ArrowRight className="h-5 w-5 text-heather-400" />
        <span className="rounded-lg bg-aub-950 px-3 py-2 text-xs font-semibold text-white">Hand in</span>
        <ArrowRight className="h-5 w-5 text-heather-400" />
        <CircleCheck className="h-9 w-9 text-ok-600" />
      </div>
    </Stage>
  );
}

function HelpPicture() {
  return (
    <Stage>
      <div className="w-64 space-y-2">
        <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-aub-950 px-3 py-2 text-xs text-white">Where do I find this week&apos;s reading?</p>
        <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-xs text-aub-900 shadow-sm ring-1 ring-heather-100">
          Open the course, then Readings. It is under Session 3.
        </p>
        <p className="pt-1 text-center text-[11px] font-semibold text-heather-600">No question is too small.</p>
      </div>
    </Stage>
  );
}

function WelcomePicture() {
  return (
    <div className="relative h-52 overflow-hidden rounded-2xl bg-aub-950 sm:h-56">
      <MountainBand palette={0} sky="#1e0e2a" className="absolute inset-x-0 bottom-0 h-3/5 w-full opacity-90" />
      <div className="absolute left-1/2 top-8 -translate-x-1/2 rounded-xl bg-cream-50 p-2.5 shadow">
        <Image src="/brand/kbu-mark.png" alt="" width={160} height={74} className="h-10 w-auto" />
      </div>
    </div>
  );
}

function TabsPicture() {
  const tabs = [
    { l: "Overview", i: <FileText className="h-3 w-3" /> },
    { l: "Pictures & team", i: <CircleUserRound className="h-3 w-3" /> },
    { l: "Sessions & readings", i: <CalendarDays className="h-3 w-3" /> },
    { l: "Assignments", i: <ClipboardCheck className="h-3 w-3" /> },
    { l: "Announcements", i: <Megaphone className="h-3 w-3" /> },
    { l: "Email students", i: <Inbox className="h-3 w-3" /> },
    { l: "Grading", i: <CircleCheck className="h-3 w-3" /> },
  ];
  return (
    <Stage>
      <div className="flex max-w-xs flex-wrap justify-center gap-1.5 px-4">
        {tabs.map((t, n) => (
          <span
            key={t.l}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${n === 0 ? "bg-aub-950 text-white" : "bg-white text-heather-700 ring-1 ring-heather-100"}`}
          >
            {t.i} {t.l}
          </span>
        ))}
      </div>
    </Stage>
  );
}

function SameAsStudentsPicture() {
  return (
    <Stage>
      <div className="flex items-center gap-3">
        <div className="w-28 space-y-1.5 rounded-xl bg-white p-3 shadow-sm ring-1 ring-heather-100">
          <p className="text-[10px] font-bold uppercase tracking-wider text-heather-600">You edit</p>
          <div className="h-2 w-20 rounded bg-heather-200" />
          <div className="h-2 w-16 rounded bg-heather-100" />
          <span className="mt-1 inline-block rounded bg-aub-950 px-2 py-0.5 text-[10px] font-semibold text-white">Save</span>
        </div>
        <ArrowRight className="h-5 w-5 text-heather-400" />
        <div className="w-28 space-y-1.5 rounded-xl bg-white p-3 shadow-sm ring-1 ring-heather-100">
          <p className="text-[10px] font-bold uppercase tracking-wider text-heather-600">Students see</p>
          <div className="h-2 w-20 rounded bg-heather-200" />
          <div className="h-2 w-16 rounded bg-heather-100" />
          <PlayCircle className="mt-1 h-4 w-4 text-rose-500" />
        </div>
      </div>
    </Stage>
  );
}

/* ---------- the two tours ---------- */

const STUDENT: Step[] = [
  {
    title: "Welcome to KBU Canvas",
    text: "Everything for your MEL courses is in one place: classes, readings, hand-ins and messages. This tour takes about a minute.",
    picture: <WelcomePicture />,
  },
  {
    title: "The dark bar takes you anywhere",
    text: "On a computer it is on the left; on a phone it is at the top. Dashboard is your start page.",
    picture: <RailPicture />,
  },
  {
    title: "Each card is one course",
    text: "Tap a card to open the course. You can look inside a course before it starts.",
    picture: (
      <Stage>
        <div className="flex gap-3">
          <MiniCard palette={1} title="MEL Onboarding" />
          <MiniCard palette={2} title="Education in Local, National and Global Perspectives" pointer />
          <span className="hidden sm:block">
            <MiniCard palette={4} title="School Leadership 1" />
          </span>
        </div>
      </Stage>
    ),
  },
  {
    title: "Every course works the same way",
    text: "Start on the course's Home. The menu takes you to Sessions, Readings, Assignments, Grades and the Teaching Team.",
    picture: <MenuPicture />,
  },
  {
    title: "Your To Do list",
    text: "On the dashboard, To Do shows what is due next. Red means it is late.",
    picture: <TodoPicture />,
  },
  {
    title: "Handing in work",
    text: "Open Assignments, choose the task, add your file and press Hand in. Only you and your teaching team can see it.",
    picture: <HandInPicture />,
  },
  {
    title: "Stuck? Ask.",
    text: "Ask your Teaching Assistant (TA) first. Help, in the dark bar, has quick answers and this tour again.",
    picture: <HelpPicture />,
  },
];

const TEACHING: Step[] = [
  {
    title: "Welcome to the teaching view",
    text: "Here you look after the courses you teach. This tour takes about a minute.",
    picture: <WelcomePicture />,
  },
  {
    title: "Each card is a course you teach",
    text: "Open a card to change that course.",
    picture: (
      <Stage>
        <div className="flex gap-3">
          <MiniCard palette={2} title="Education in Local, National and Global Perspectives" pointer />
          <MiniCard palette={4} title="School Leadership 1" />
        </div>
      </Stage>
    ),
  },
  {
    title: "One tab for each job",
    text: "Inside a course, the tabs along the top let you change the overview, pictures, sessions and readings, assignments and announcements, email students, and grade.",
    picture: <TabsPicture />,
  },
  {
    title: "Students see what you save",
    text: "When you press Save, the course pages change for your students straight away. Sample text is marked To confirm until you replace it.",
    picture: <SameAsStudentsPicture />,
  },
  {
    title: "Grading",
    text: "Open Grading to read what students handed in, then give a mark and feedback. Students see them on their Grades page.",
    picture: <HandInPicture />,
  },
  {
    title: "Need a hand?",
    text: "Help, in the dark bar, has this tour again. For anything else, ask the Admin.",
    picture: <HelpPicture />,
  },
];

/* ---------- the tour window ---------- */

function TourWindow({ kind, onClose }: { kind: TourKind; onClose: () => void }) {
  const steps = kind === "student" ? STUDENT : TEACHING;
  const [i, setI] = useState(0);
  const nextBtn = useRef<HTMLButtonElement>(null);
  const step = steps[i];
  const last = i === steps.length - 1;

  useEffect(() => {
    nextBtn.current?.focus();
  }, [i]);
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setI((n) => Math.min(n + 1, steps.length - 1));
      if (e.key === "ArrowLeft") setI((n) => Math.max(n - 1, 0));
    };
    window.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener("keydown", key);
    };
  }, [onClose, steps.length]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-aub-950/60 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        className="relative w-full max-w-lg rounded-3xl bg-white p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close the tour"
          className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-heather-700 hover:bg-heather-50"
        >
          <X className="h-5 w-5" />
        </button>
        {step.picture}
        <p className="mt-5 text-xs font-bold uppercase tracking-wider text-heather-600">
          {i + 1} of {steps.length}
        </p>
        <h2 id="tour-title" className="mt-1 font-display text-2xl font-semibold leading-tight text-aub-950">
          {step.title}
        </h2>
        <p className="mt-2 min-h-[3rem] text-[15px] leading-relaxed text-aub-900">{step.text}</p>

        <div className="mt-5 flex items-center justify-center gap-1.5" aria-hidden>
          {steps.map((s, n) => (
            <button
              key={s.title}
              type="button"
              tabIndex={-1}
              onClick={() => setI(n)}
              className={`h-2 rounded-full transition-all ${n === i ? "w-6 bg-rose-500" : "w-2 bg-heather-200 hover:bg-heather-400"}`}
            />
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          {i === 0 ? (
            <button type="button" onClick={onClose} className="rounded-lg px-3 py-2.5 text-sm font-semibold text-heather-700 hover:bg-heather-50">
              Skip the tour
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setI(i - 1)}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-heather-700 hover:bg-heather-50"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
          )}
          <button
            ref={nextBtn}
            type="button"
            onClick={() => (last ? onClose() : setI(i + 1))}
            className="inline-flex items-center gap-2 rounded-lg bg-aub-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-aub-800"
          >
            {last ? "Start" : "Next"} {!last && <ArrowRight className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * The tour. With `auto`, it opens by itself the first time: once per account (profiles.tours_seen, 0010), so a
 * new phone doesn't show it again. Prototype, or before 0010: once per device.
 * With `button`, it shows a button that opens it again.
 */
export default function Tour({ kind, auto = false, button }: { kind: TourKind; auto?: boolean; button?: string }) {
  const [open, setOpen] = useState(false);
  const { live, userId } = useSession();

  useEffect(() => {
    if (!auto) return;
    let here = true;
    try {
      here = !!localStorage.getItem(seenKey(kind));
    } catch {}
    let stop = false;
    let t: ReturnType<typeof setTimeout> | undefined;
    const show = () => {
      if (!stop) t = setTimeout(() => setOpen(true), 400);
    };
    if (!live || !userId) {
      if (!here) show();
    } else {
      void db()
        .from("profiles")
        .select("tours_seen")
        .eq("id", userId)
        .maybeSingle()
        .then(({ data, error }) => {
          if (error) return void (!here && show()); // before 0010: this device only
          if (((data?.tours_seen as string[] | undefined) ?? []).includes(kind)) return;
          if (here) return void db().rpc("mark_tour_seen", { p_tour: kind }); // seen on this device before: remember it with the account
          show();
        });
    }
    return () => {
      stop = true;
      if (t) clearTimeout(t);
    };
  }, [auto, kind, live, userId]);

  const close = useCallback(() => {
    try {
      localStorage.setItem(seenKey(kind), new Date().toISOString());
    } catch {}
    if (live && userId) void db().rpc("mark_tour_seen", { p_tour: kind });
    setOpen(false);
  }, [kind, live, userId]);

  return (
    <>
      {button && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-aub-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-aub-800"
        >
          <PlayCircle className="h-4 w-4" /> {button}
        </button>
      )}
      {open && <TourWindow kind={kind} onClose={close} />}
    </>
  );
}
