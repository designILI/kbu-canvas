"use client";
// Onboarding toolkit: tabs down the left, a short explainer and the things to do on the right
// (the HGSE "Onboarding" page pattern, in KBU's content). Tabs are links (#orientation, #fees…).
// Sources: MEL Orientation Plan 2026, MEL Calendar, kbu.edu.in. Placeholders carry a To confirm flag.
import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarRange,
  Check,
  CircleAlert,
  FileText,
  FolderOpen,
  IndianRupee,
  MapPin,
  MonitorSmartphone,
  NotebookPen,
  Users,
} from "lucide-react";
import type { CalendarEvent, Task, Term } from "@/lib/types";
import { useTasks } from "@/lib/ticks";
import { daysUntil, dueLabel, shortDate, time, weekdayDate } from "@/lib/format";
import { ToConfirmFlag } from "./ui";

type Props = { tasks: Task[]; events: CalendarEvent[]; terms: Term[]; today: string; checklist: string; finished: boolean };

type Tab = { id: string; label: string; icon: typeof Users; title: string; intro: string; tasks: string[]; confirm?: string[]; body: (p: Props) => ReactNode };

/* ---------- small pieces ---------- */

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl bg-white p-5 ring-1 ring-heather-100">
      <h3 className="mb-2 text-base font-semibold">{title}</h3>
      <div className="space-y-2 text-[15px] leading-relaxed text-aub-900">{children}</div>
    </section>
  );
}

function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul className="space-y-1.5">
      {items.map((it, i) => (
        <li key={i} className="flex gap-2.5">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
          <span>{it}</span>
        </li>
      ))}
    </ul>
  );
}

/* ---------- the tabs ---------- */

const TABS: Tab[] = [
  {
    id: "orientation",
    label: "Orientation",
    icon: Users,
    title: "Orientation",
    intro: "Six sessions over two weeks to set you up for success: online evenings and in-person mornings at KBU.",
    tasks: ["t12", "t13"],
    body: ({ events, finished }) => {
      const days = events.filter((e) => e.title.startsWith("Orientation Day"));
      return (
        <>
          <section className="overflow-hidden rounded-xl bg-white ring-1 ring-heather-100">
            <h3 className="flex items-center gap-2 bg-heather-50 px-5 py-2.5 text-base font-semibold">
              {finished ? "Your orientation days" : "Your six days"} {days[0]?.confirm && <ToConfirmFlag id={days[0].confirm} />}
            </h3>
            <ol className="divide-y divide-heather-100">
              {days.map((d, i) => {
                const [, topic] = d.title.split(": ");
                const inPerson = d.where.startsWith("In person");
                return (
                  <li key={d.id} className="flex gap-4 px-5 py-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-aub-950 font-display text-sm font-semibold text-white">{i + 1}</span>
                    <div className="min-w-0">
                      <p className="font-semibold leading-snug">{topic}</p>
                      <p className="text-sm text-heather-700">
                        {weekdayDate(d.when)} · {time(d.when)} ·{" "}
                        <span className={`font-semibold ${inPerson ? "text-rose-700" : "text-heather-700"}`}>{d.where}</span>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
          <Block title="What happens">
            <Bullets
              items={[
                "Day 1: a morning-meeting style welcome, then you draw your classroom (or a key place you work) and talk about what you see. Your first reflection journal entry comes from this.",
                "Day 2: the MEL programme: its goals, how courses work, field work in your own classroom, Work-Integrated Learning, the calendar, and what you hope to learn.",
                "Day 3 (in person): expectations, strengths and challenges, and how the cohort can support each other.",
                "Day 4: a model class (an article discussion) and an introduction to portfolio assessment.",
                "Day 5: how to succeed: reading, writing, discussion and note-taking, if and when to use AI, and Google Docs.",
                "Day 6 (in person): building your cohort, balancing work and study, and who to talk to for support.",
              ]}
            />
          </Block>
          <Block title="Bring with you">
            <Bullets items={["Your laptop, charged, for online days", "Paper and coloured pens for Day 1's drawing", "Questions about the programme for Day 2"]} />
          </Block>
        </>
      );
    },
  },
  {
    id: "online-classes",
    label: "Online classes",
    icon: MonitorSmartphone,
    title: "How to take part in online classes",
    intro: "Most MEL sessions are online in the evening (India time). These habits keep every class running smoothly.",
    tasks: ["t7", "t13"],
    body: () => (
      <>
        <Block title="On Zoom">
          <Bullets
            items={[
              "Join from a laptop or desktop, not a phone.",
              "Keep your video on and your microphone muted unless you are speaking.",
              "Use emoji reactions to respond without interrupting.",
              "Breakout rooms are used often.",
              "Sessions are recorded.",
            ]}
          />
        </Block>
        <Block title="If the internet fails">
          <Bullets
            items={[
              "Keep a second data connection ready (for example Airtel, Jio or Vi), so you have a backup if one network goes down.",
              "If you can't get online at all, call someone in the class and join by phone.",
            ]}
          />
        </Block>
        <Block title="Your space">
          <Bullets
            items={[
              "Keep your laptop charged or plugged in.",
              "Tell family and friends your class hours.",
              "Make yourself comfortable, with water, tea or a snack nearby.",
            ]}
          />
        </Block>
      </>
    ),
  },
  {
    id: "journal",
    label: "Journal & portfolio",
    icon: NotebookPen,
    title: "Reflection journal & portfolio",
    intro: "Your reflection journal starts on Orientation Day 1 and runs through every course. It becomes your portfolio.",
    tasks: ["t10", "t12"],
    confirm: ["portfolio"],
    body: () => (
      <>
        <Block title="Your journal">
          <Bullets
            items={[
              "Your first entry is written on Day 1: ten minutes on what you know about yourself as a teacher.",
              "Write each entry as a document in your KBU folder in Google Drive.",
              "Keep writing after each class: what you learned, what you tried in your own classroom, what happened.",
              "Your Work-Integrated Learning (the learning you do in your own job) is recorded here.",
            ]}
          />
        </Block>
        <Block title="Your portfolio">
          <Bullets
            items={[
              "Introduced on Orientation Day 4, with examples: its purpose, why it matters and how it is used.",
              "You build it from your journal and your course work during the year.",
              "At the end of Year 1, the course Year End Reflections & Portfolio brings it together.",
            ]}
          />
        </Block>
      </>
    ),
  },
  {
    id: "google",
    label: "KBU Google account",
    icon: FolderOpen,
    title: "Your KBU Google account and Drive",
    intro: "Your KBU email is where all university messages go, and your KBU Drive is where your coursework lives.",
    tasks: ["t2", "t12"],
    confirm: ["google-workspace"],
    body: () => (
      <>
        <Block title="Set up">
          <Bullets
            items={[
              "Activate your KBU account from the welcome email and sign in once to email and to Drive.",
              "Make a folder named “MEL – your name” in your KBU Drive.",
              "Check your KBU email at least every two days.",
            ]}
          />
        </Block>
        <Block title="Google Docs">
          <p>Orientation Day 5 includes a hands-on session: everyone sets up and practises with Google Docs.</p>
        </Block>
      </>
    ),
  },
  {
    id: "documents",
    label: "Documents & ABC ID",
    icon: FileText,
    title: "Documents and your ABC ID",
    intro: "KBU needs copies of your certificates, and an ABC ID so your credits are recorded.",
    tasks: ["t4", "t5", "t6"],
    confirm: ["documents", "abc-id"],
    body: () => (
      <>
        <Block title="Documents to upload">
          <Bullets
            items={["Bachelor's degree certificate", "Class 10 marksheet", "Class 12 marksheet", "Each one as a clear PDF. Bring the originals to orientation."]}
          />
        </Block>
        <Block title="ABC ID (Academic Bank of Credits)">
          <Bullets
            items={[
              "Create your ABC ID through DigiLocker.",
              "Share the ID with the KBU office.",
              "The office links it to KBU, so the credits you earn in MEL are recorded.",
            ]}
          />
        </Block>
      </>
    ),
  },
  {
    id: "fees",
    label: "Fees & scholarships",
    icon: IndianRupee,
    title: "Fees and scholarships",
    intro: "Fees support instruction, workshops, research supervision, and digital and physical learning resources.",
    tasks: ["t11", "t8"],
    confirm: ["fees-schedule"],
    body: () => (
      <>
        <section className="overflow-hidden rounded-xl bg-white ring-1 ring-heather-100">
          <h3 className="bg-heather-50 px-5 py-2.5 text-base font-semibold">MEL fees (from kbu.edu.in)</h3>
          <table className="w-full text-[15px]">
            <tbody className="divide-y divide-heather-100">
              {[
                ["Tuition (Year 1)", "₹5,05,000"],
                ["Resource fees (Year 1)", "₹65,000"],
                ["Admission (one time)", "₹30,000"],
              ].map(([k, v]) => (
                <tr key={k}>
                  <td className="px-5 py-2.5">{k}</td>
                  <td className="whitespace-nowrap px-5 py-2.5 text-right font-semibold tabular-nums">{v}</td>
                </tr>
              ))}
              <tr className="bg-cream-100">
                <td className="px-5 py-2.5 font-semibold">Total programme fees payable</td>
                <td className="whitespace-nowrap px-5 py-2.5 text-right font-display text-lg font-semibold tabular-nums">₹6,00,000</td>
              </tr>
            </tbody>
          </table>
        </section>
        <Block title="Paying">
          <p>
            Pay the first instalment by 31 Dec and keep the receipt. The Accounts office ticks the task when the payment arrives.{" "}
            <ToConfirmFlag id="fees-schedule" />
          </p>
        </Block>
        <Block title="Scholarships">
          <p>
            Financial aid is available through the <strong>Founding Scholarship</strong> and the <strong>Teaching Fellowship Scholarship</strong>. Each
            application is reviewed holistically. Questions: <span className="font-semibold">info@kbu.edu.in</span>
          </p>
        </Block>
      </>
    ),
  },
  {
    id: "calendar",
    label: "Your KBU year",
    icon: CalendarRange,
    title: "How the KBU year works",
    intro: "Six terms of six weeks from February to November, with an optional J Term in January and End Term in December.",
    tasks: [],
    body: ({ terms }) => (
      <>
        <section className="overflow-hidden rounded-xl bg-white ring-1 ring-heather-100">
          <h3 className="bg-heather-50 px-5 py-2.5 text-base font-semibold">2027 dates</h3>
          <table className="w-full text-[15px]">
            <tbody className="divide-y divide-heather-100">
              {terms
                .filter((t) => t.id.startsWith("2027"))
                .map((t) => (
                  <tr key={t.id}>
                    <td className="px-5 py-2.5 font-semibold">
                      {t.label.split(" · ")[1]}
                      {t.optional && <span className="ml-2 rounded-full bg-cream-200 px-2 py-0.5 text-xs font-semibold text-aub-800">optional</span>}
                    </td>
                    <td className="whitespace-nowrap px-5 py-2.5 text-right tabular-nums text-heather-700">
                      {shortDate(t.starts).replace(/ \d{4}$/, "")} – {shortDate(t.ends)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </section>
        <Block title="Good to know">
          <Bullets
            items={[
              "Each term holds one or more courses; there is a break week between terms and a summer break before Term 4.",
              "Term 6 runs over Dussehra and Diwali (the Puja term), so some weeks have no classes.",
              "Some faculty teach from the USA, so evening class times (India time) are set with both time zones in mind.",
            ]}
          />
        </Block>
      </>
    ),
  },
  {
    id: "getting-here",
    label: "Getting to KBU",
    icon: MapPin,
    title: "Getting to KBU",
    intro: "In-person days are at KBU's home on the Taktse Estate, looking out towards Khangchendzonga.",
    tasks: [],
    confirm: ["travel"],
    body: () => (
      <>
        <Block title="Address">
          <p>
            Khangchendzonga Buddhist University
            <br />
            Taktse Estate, Penlong Tintek Road
            <br />
            Pangthang, East Sikkim 737103
          </p>
          <p>
            <a className="font-semibold text-heather-700 underline" href="https://www.google.com/maps/search/?api=1&query=Taktse+Estate+Pangthang+East+Sikkim" target="_blank" rel="noreferrer">
              Open in Google Maps
            </a>
          </p>
        </Block>
        <Block title="Travel">
          <p>
            Nearest airports: Pakyong and Bagdogra. Nearest railway station: New Jalpaiguri (NJP). From there by road to Gangtok and on to Pangthang.{" "}
            <ToConfirmFlag id="travel" />
          </p>
        </Block>
        <Block title="Contact">
          <p>
            Email <span className="font-semibold">info@kbu.edu.in</span> · Phone <span className="whitespace-nowrap font-semibold">+91 74783 19561</span>
          </p>
        </Block>
      </>
    ),
  },
];

/* ---------- related tasks ---------- */

function RelatedTasks({ ids, tasks, today, checklist }: { ids: string[]; tasks: Task[]; today: string; checklist: string }) {
  const rows = useTasks(tasks).filter((t) => ids.some((id) => t.id === id || t.id === `b1-${id}`));
  if (!rows.length) return null;
  return (
    <section className="rounded-xl bg-cream-100 p-5">
      <h3 className="mb-2 text-base font-semibold">On your checklist</h3>
      <ul className="space-y-2">
        {rows.map((t) => {
          const late = !t.isDone && daysUntil(t.due, today) < 0;
          return (
            <li key={t.id}>
              <a href={`${checklist}#task-${t.id}`} className="flex items-center gap-3 rounded-lg bg-white px-3 py-2.5 ring-1 ring-heather-100 hover:ring-rose-200">
                <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md ${t.isDone ? "bg-ok-600 text-white" : late ? "bg-due-50 text-due-600" : "border-2 border-heather-300"}`}>
                  {t.isDone ? <Check className="h-4 w-4" /> : late ? <CircleAlert className="h-4 w-4" /> : null}
                </span>
                <span className="min-w-0 flex-1 text-sm font-semibold">{t.title}</span>
                <span className={`whitespace-nowrap text-xs font-semibold ${t.isDone ? "text-ok-700" : late ? "text-due-600" : "text-heather-700"}`}>
                  {t.isDone ? "Done" : dueLabel(t.due, today)}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ---------- the page ---------- */

export default function OnboardingToolkit(props: Props) {
  const [active, setActive] = useState(TABS[0].id);

  useEffect(() => {
    const apply = () => {
      const h = location.hash.replace(/^#/, "");
      setActive(TABS.some((t) => t.id === h) ? h : TABS[0].id);
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, []);

  const i = TABS.findIndex((t) => t.id === active);
  const tab = TABS[i];
  const prev = TABS[i - 1];
  const next = TABS[i + 1];

  return (
    <div className="space-y-5">
      <section className="rounded-2xl bg-aub-950 p-6 text-white">
        <h1 className="text-3xl font-semibold">Onboarding</h1>
        <p className="mt-1 text-sm text-heather-200">
          Everything to get set up, one topic at a time. Use it with <a href={props.checklist} className="font-semibold text-rose-200 underline">Your Checklist</a>.
        </p>
      </section>

      <div className="flex flex-col gap-5 md:flex-row">
        <nav aria-label="Onboarding topics" className="shrink-0 md:w-56">
          <ul className="flex gap-1.5 overflow-x-auto pb-1 md:flex-col md:overflow-visible md:pb-0">
            {TABS.map(({ id, label, icon: Icon }) => (
              <li key={id} className="shrink-0">
                <a
                  href={`#${id}`}
                  aria-current={active === id ? "page" : undefined}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold ring-1 ${
                    active === id ? "bg-aub-950 text-white ring-aub-950" : "bg-white text-aub-900 ring-heather-100 hover:ring-rose-200"
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active === id ? "text-rose-200" : "text-heather-600"}`} />
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 flex-1 space-y-4">
          <header className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-rose-100 text-rose-700">
              <tab.icon className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-2xl font-semibold">
                {tab.title} {tab.confirm?.map((c) => <ToConfirmFlag key={c} id={c} />)}
              </h2>
              <p className="text-sm text-heather-700">{tab.intro}</p>
            </div>
          </header>
          {tab.body(props)}
          <RelatedTasks ids={tab.tasks} tasks={props.tasks} today={props.today} checklist={props.checklist} />
          <div className="flex items-center justify-between pt-2">
            {prev ? (
              <a href={`#${prev.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-heather-200 bg-white px-3 py-2 text-sm font-semibold hover:bg-heather-50">
                <ArrowLeft className="h-4 w-4" /> {prev.label}
              </a>
            ) : (
              <span />
            )}
            {next && (
              <a href={`#${next.id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-aub-950 px-3 py-2 text-sm font-semibold text-white hover:bg-aub-800">
                {next.label} <ArrowRight className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
