// "Get to Know KBU" in the onboarding course: the university, its values, the MEL programme, the year,
// who is who in KBU Canvas, KBU's leadership, how KBU is run, the campus and contacts. From kbu.edu.in
// (About, Governance, Campus, Contact; read 7 Dec 2026) and KBU's 2027 plan; placeholders are flagged.
import Link from "next/link";
import { BookOpen, Building2, CalendarRange, Compass, GraduationCap, Landmark, Mail, MapPin, Mountain, Phone, Users } from "lucide-react";
import type { StudentData } from "@/lib/types";
import { programme, terms } from "@/lib/mock/data";
import MountainBand from "./MountainBand";
import { Card, SectionTitle, ToConfirmFlag } from "./ui";

const VALUES = [
  { word: "Karuṇā", meaning: "Compassion", text: "Care for others as the ground of leadership." },
  { word: "Prajñā", meaning: "Wisdom", text: "Clear seeing: knowledge joined with understanding." },
  { word: "Samaya", meaning: "Sacred bond", text: "The commitment between teacher, student and community." },
  { word: "Rang sem rang ki tawa", meaning: "“Your mind, yours to observe”", text: "Reflection: noticing your own thinking and practice." },
];

const ROLES = [
  ["Student", "Takes their batch's courses: reads, joins sessions, hands in work and gets feedback and grades."],
  ["Audit student", "Follows one or more courses as an observer: reads and takes part, without hand-ins or grades."],
  ["Instructor", "Leads a course: designs the sessions, teaches, and grades with the TA."],
  ["Teaching Assistant (TA)", "Your first point of contact in a course: small groups, questions, deadlines, your journal. A TA may help on several courses."],
  ["Admin", "Looks after KBU Canvas as a whole and adds everyone to their batch and courses."],
];

const BODIES = [
  ["Board of Governors", ""],
  ["Academic Council", "Gyana Sabha"],
  ["Board of Management", ""],
  ["Council of Patrons", "Lobsang Shaba"],
  ["Board of Overseers", "Nyos Guthi"],
];

const LEADERS = [
  {
    name: "Lisa Smulyan",
    role: "Chancellor",
    text: "Henry C. and Charlotte Turner Professor of Educational Studies, Emerita, Swarthmore College; Ed.D., Harvard. Nearly four decades in teacher education and educational leadership.",
  },
  {
    name: "Peter Lauenstein Denjongpa",
    role: "Vice Chancellor",
    text: "Founder and former Head of School, Taktse International School; M.Ed., Harvard; B.A., University of Chicago. Over 15 years leading progressive K–12 education.",
  },
];
const FOUNDING_TEAM = ["Dechen Pelgi Tenzing", "Tshering Eden Bhutia", "Peter Lauenstein Denjongpa"];
const FIRST_BOARD = [
  "Tenzing Nyentsey",
  "Amit Agarwal",
  "Aranck Veer Kunzang",
  "Dawa Lahmu Yolmo",
  "Kabi Tsampo",
  "Kitsho Wangchuk",
  "Rohan Raj Pradhan",
  "Samuel Khaiba",
  "Simrin Tamhane",
];
const CAMPUS_PRINCIPLES = [
  ["Eco-conscious design", "Inspired by local building traditions, in harmony with nature."],
  ["Spaces for reflection and dialogue", "Classrooms and open courtyards that embody samaya."],
  ["Technology-enabled", "Connecting learners in Sikkim to educators and peers worldwide."],
];
const initials = (n: string) =>
  n
    .split(" ")
    .filter((w) => /^[A-Z]/.test(w))
    .map((w) => w[0])
    .slice(0, 2)
    .join("");

const METHODS = ["Case-based learning", "Studio-style workshops", "Field immersion and dialogue with practitioners", "Mentored research and leadership practice", "Reflective writing and discussion"];

const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

export default function GetToKnowKbu({ data }: { data: StudentData }) {
  const year = terms.filter((t) => t.id.startsWith("2027"));
  const teachers = data.courses
    .filter((c) => c.kind === "credit" && c.faculty?.length && c.status !== "past")
    .map((c) => ({ course: c, names: c.faculty!.join(", ") }));

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-2xl bg-aub-950 text-white">
        <MountainBand palette={3} sky="#1e0e2a" className="absolute inset-y-0 right-0 hidden h-full w-2/5 opacity-90 sm:block" />
        <div className="relative p-6 sm:max-w-[60%] sm:p-8">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-200">
            <Compass className="h-4 w-4" /> Get to Know KBU
          </p>
          <h1 className="mt-2 text-3xl font-semibold">Khangchendzonga Buddhist University</h1>
          <p className="mt-3 font-display text-lg text-cream-100">Rooted in Himalayan wisdom. Shaping leaders for a just and sustainable world.</p>
          <p className="mt-3 text-sm text-heather-200">
            A young university in Pangthang, East Sikkim. KBU began on 13 March 2026 with a Letter of Authorisation from the Education Department, Government
            of Sikkim, and is sponsored by Denjong Charities Trust (which also founded Taktse International School, Gangtok, in 2006).
          </p>
        </div>
      </section>

      <section>
        <h2 className="mb-3 flex items-center gap-2 text-xl font-semibold">
          <Mountain className="h-5 w-5 text-rose-500" /> What KBU stands for
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((v) => (
            <Card key={v.word} className="p-5">
              <p className="font-display text-xl font-semibold text-aub-950">{v.word}</p>
              <p className="text-sm font-semibold text-rose-600">{v.meaning}</p>
              <p className="mt-2 text-sm text-heather-700">{v.text}</p>
            </Card>
          ))}
        </div>
        <p className="mt-3 text-sm text-heather-700">
          KBU keeps its cohorts small on purpose, mentors students closely, balances the global and the local, and keeps study within reach through scholarships,
          donor support and post-paid contributions.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Card className="p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-rose-600">Vision</p>
            <p className="mt-1 text-sm">
              To promote knowledge, understanding and growth in all members of the community by providing reflective learning opportunities, advancing
              research, and creating innovative models in higher education.
            </p>
          </Card>
          <Card className="p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-rose-600">Mission</p>
            <p className="mt-1 text-sm">
              To deliver innovative, high-quality education that is collaborative, fosters reflective learning, cross-cultural exchange and global excellence.
            </p>
          </Card>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Card className="p-5">
          <SectionTitle icon={<GraduationCap className="h-4 w-4 text-rose-500" />}>Your programme: {programme.code}</SectionTitle>
          <p className="font-semibold">{programme.name}</p>
          <p className="mt-1 text-sm text-heather-700">Blended and two years long, for people already working in education.</p>
          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["2 years", "Year 1 foundations, Year 2 specialisation and research"],
              ["6 terms", `a year, ${programme.weeksPerTerm} weeks each`],
              [`${programme.creditsTotal}`, `KBU credits (about ${programme.ugcCreditsTotal} UGC)`],
              ["~34 hours", "of learning a week"],
            ].map(([n, l]) => (
              <div key={n} className="rounded-lg bg-cream-50 p-3 ring-1 ring-heather-100">
                <dt className="font-display text-2xl font-semibold text-aub-950">{n}</dt>
                <dd className="text-xs text-heather-700">{l}</dd>
              </div>
            ))}
          </dl>
          <ul className="mt-4 space-y-2 text-sm">
            <li>
              <strong>Work-Integrated Learning:</strong> your own job is part of the course from Year 1, recorded in your reflection journal.
            </li>
            <li>
              <strong>Year 2:</strong> advanced courses and a supervised action research thesis, in one of two strands: <em>Instructional Coaching Leadership</em> or{" "}
              <em>Higher Education Leadership</em>.
            </li>
            <li>
              <strong>Optional terms:</strong> a January Term and an End Term (December) for reading, reflection and extra credit. You have up to two extra years
              to finish if you need them.
            </li>
          </ul>
        </Card>
        <Card className="p-5">
          <SectionTitle icon={<BookOpen className="h-4 w-4 text-rose-500" />}>How you will learn</SectionTitle>
          <ul className="space-y-2 text-sm">
            {METHODS.map((m) => (
              <li key={m} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                {m}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-heather-700">Faculty include international faculty and education leaders from the region.</p>
        </Card>
      </section>

      <section>
        <h2 className="mb-1 flex items-center gap-2 text-xl font-semibold">
          <CalendarRange className="h-5 w-5 text-rose-500" /> The KBU year
        </h2>
        <p className="mb-3 text-sm text-heather-700">
          January to December: an optional J Term, six terms of six weeks with a break week between them, and an optional End Term.{" "}
          <Link href="/calendar" className="font-semibold underline">
            Open the calendar
          </Link>
        </p>
        <ol className="grid gap-2 sm:grid-cols-4 lg:grid-cols-8">
          {year.map((t) => (
            <li key={t.id} className={`rounded-lg p-3 text-sm ring-1 ${t.optional ? "bg-cream-50 ring-heather-100" : "bg-white ring-heather-200"}`}>
              <p className="font-semibold">{t.label.replace("2027 · ", "")}</p>
              <p className="text-xs text-heather-700">
                {fmt(t.starts)} – {fmt(t.ends)}
              </p>
              {t.optional && <p className="text-xs italic text-heather-500">optional</p>}
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <SectionTitle icon={<Users className="h-4 w-4 text-rose-500" />}>Who is who in KBU Canvas</SectionTitle>
          <dl className="divide-y divide-heather-100 text-sm">
            {ROLES.map(([r, t]) => (
              <div key={r} className="grid gap-1 py-2.5 sm:grid-cols-[11rem_1fr]">
                <dt className="font-semibold">{r}</dt>
                <dd className="text-heather-700">{t}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card className="p-5">
          <SectionTitle icon={<GraduationCap className="h-4 w-4 text-rose-500" />}>
            <span className="flex items-center gap-2">
              Your instructors this year <ToConfirmFlag id="teaching-team" />
            </span>
          </SectionTitle>
          {teachers.length ? (
            <ul className="divide-y divide-heather-100 text-sm">
              {teachers.map(({ course, names }) => (
                <li key={course.id} className="py-2.5">
                  <p className="font-semibold">{names}</p>
                  <Link href={`/courses/${course.id}`} className="text-heather-700 hover:underline">
                    {course.code} · {course.title}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-heather-600">Instructors appear here as courses are planned.</p>
          )}
          <p className="mt-3 text-xs text-heather-600">Teaching Assistants are named in each course&apos;s Teaching Team page once confirmed.</p>
        </Card>
      </section>

      <section>
        <h2 className="mb-3 flex items-center gap-2 text-xl font-semibold">
          <Users className="h-5 w-5 text-rose-500" /> KBU&apos;s leadership
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {LEADERS.map((l) => (
            <Card key={l.name} className="flex gap-4 p-5">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-aub-950 font-display text-lg font-semibold text-cream-100">
                {initials(l.name)}
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-rose-600">{l.role}</p>
                <p className="font-semibold">{l.name}</p>
                <p className="mt-1 text-sm text-heather-700">{l.text}</p>
              </div>
            </Card>
          ))}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_2fr]">
          <Card className="p-5">
            <p className="text-sm font-semibold">Founding Executive Team</p>
            <p className="mt-1 text-sm text-heather-700">{FOUNDING_TEAM.join(" · ")}</p>
          </Card>
          <Card className="p-5">
            <p className="text-sm font-semibold">First Board of Governors</p>
            <p className="mt-1 text-sm text-heather-700">{FIRST_BOARD.join(" · ")}</p>
          </Card>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <Card className="p-5">
          <SectionTitle icon={<Landmark className="h-4 w-4 text-rose-500" />}>How KBU is run</SectionTitle>
          <ul className="space-y-2 text-sm">
            {BODIES.map(([en, local]) => (
              <li key={en} className="flex items-baseline justify-between gap-3 border-b border-heather-100 pb-2 last:border-0">
                <span className="font-semibold">{en}</span>
                {local && <span className="italic text-heather-700">{local}</span>}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-heather-700">
            During this founding phase, KBU is guided by a team appointed by the Denjong Charities Trust until these bodies are fully established.
          </p>
        </Card>
        <Card className="overflow-hidden">
          <MountainBand palette={2} className="h-28 w-full" />
          <div className="p-5">
            <SectionTitle icon={<Building2 className="h-4 w-4 text-rose-500" />}>
              <span className="flex items-center gap-2">
                The campus <ToConfirmFlag id="get-to-know" />
              </span>
            </SectionTitle>
            <p className="text-sm text-heather-700">
              Within the historic Taktse Estate in Pangthang, looking out to Khangchendzonga, known to the Lepcha people as <em>Kongchen Konglo</em>, “the
              big stone”. The campus is growing in phases:
            </p>
            <ul className="mt-2 space-y-1 text-sm">
              {CAMPUS_PRINCIPLES.map(([t, d]) => (
                <li key={t}>
                  <strong>{t}:</strong> <span className="text-heather-700">{d}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm">Taktse Estate, Penlong Tintek Road, Pangthang, East Sikkim 737103</p>
            <a
              href="https://www.google.com/maps/search/?api=1&query=Khangchendzonga+Buddhist+University+Pangthang+Sikkim"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-heather-200 px-3 py-1.5 text-sm font-semibold hover:bg-heather-50"
            >
              <MapPin className="h-4 w-4" /> Directions
            </a>
            <div className="mt-3 space-y-1 text-sm">
              <a href="mailto:admin@kbu.edu.in" className="flex items-center gap-1.5 hover:underline">
                <Mail className="h-4 w-4 text-rose-500" /> admin@kbu.edu.in
              </a>
              <a href="mailto:info@kbu.edu.in" className="flex items-center gap-1.5 hover:underline">
                <Mail className="h-4 w-4 text-rose-500" /> info@kbu.edu.in
              </a>
              <a href="tel:+917478319561" className="flex items-center gap-1.5 hover:underline">
                <Phone className="h-4 w-4 text-rose-500" /> +91 74783 19561
              </a>
            </div>
            <p className="mt-3 text-sm">
              More at{" "}
              <a href="https://kbu.edu.in" target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                kbu.edu.in
              </a>
            </p>
          </div>
        </Card>
      </section>
    </div>
  );
}
