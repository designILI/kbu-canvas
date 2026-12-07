import Link from "next/link";
import type { Metadata } from "next";
import { ChevronDown, LifeBuoy } from "lucide-react";
import Tour from "@/components/Tour";
import { Card } from "@/components/ui";
import { current, currentView } from "@/lib/currentStudent";
import { getAccess } from "@/lib/access";

export const metadata: Metadata = { title: "Help" };

const ANSWERS: { q: string; a: string }[] = [
  { q: "How do I open a course?", a: "Go to Dashboard and tap the course's card. Every course opens on its Home page." },
  { q: "Where are this week's readings?", a: "Open the course, then Readings (or Sessions). Each reading is listed under the session it belongs to." },
  { q: "How do I hand in work?", a: "Open the course, then Assignments. Choose the task, add your file and press Hand in. Only you and your teaching team can see it." },
  { q: "Where do I see my marks and feedback?", a: "Open the course, then Grades. A mark shows there once your teaching team returns it." },
  { q: "When are my classes?", a: "Calendar, in the dark bar, shows every session and due date. You can add them to your phone's calendar." },
  { q: "Who do I ask about a course?", a: "Ask your Teaching Assistant (TA) first: at office hours, or by message from the Inbox. Their names are on the course's Teaching Team page." },
];

export default async function HelpPage() {
  const view = await currentView();
  const a = await getAccess();
  const teaches = view === "ta" || !!a?.admin || (a?.teaches.length ?? 0) > 0;
  const onboardingId = view === "ta" ? null : (await current().catch(() => null))?.onboardingId;

  return (
    <div className="mx-auto max-w-3xl space-y-10 px-6 py-10 lg:px-8">
      <header>
        <h1 className="font-display text-3xl font-semibold text-aub-950 sm:text-4xl">Help</h1>
        <p className="mt-2 text-[15px] text-heather-700">Quick answers, and the tour again. No question is too small.</p>
      </header>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-aub-950">Take the tour</h2>
        <Card className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[15px] text-aub-900">A one-minute walk through KBU Canvas, with pictures.</p>
          <div className="flex flex-wrap gap-2">
            {view !== "ta" && <Tour kind="student" button="Student tour" />}
            {teaches && <Tour kind="teaching" button="Teaching tour" />}
          </div>
        </Card>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-aub-950">Quick answers</h2>
        <Card className="divide-y divide-heather-100 overflow-hidden">
          {ANSWERS.map((x) => (
            <details key={x.q} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 font-semibold text-aub-950 hover:bg-cream-50 [&::-webkit-details-marker]:hidden">
                {x.q}
                <ChevronDown className="h-4 w-4 shrink-0 text-heather-500 transition group-open:rotate-180" />
              </summary>
              <p className="px-5 pb-4 text-[15px] leading-relaxed text-aub-900">{x.a}</p>
            </details>
          ))}
        </Card>
      </section>

      <section className="flex items-start gap-3 rounded-2xl bg-cream-100 p-5">
        <LifeBuoy className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
        <p className="text-[15px] text-aub-900">
          Something not working, or something else getting in the way? Call the programme office on +91 74783 19561
          {onboardingId && (
            <>
              , or see{" "}
              <Link href={`/courses/${onboardingId}/support`} className="font-semibold underline">
                Support & Contacts
              </Link>
            </>
          )}
          .
        </p>
      </section>
    </div>
  );
}
