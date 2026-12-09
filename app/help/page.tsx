import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, ChevronDown, LifeBuoy, Phone } from "lucide-react";
import { OFFICE_PHONE, OFFICE_TEL, SIGNIN_CODE } from "@/lib/contact";
import Tour from "@/components/Tour";
import { Card } from "@/components/ui";
import { current, currentView } from "@/lib/currentStudent";
import { getAccess } from "@/lib/access";
import { isLive } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Help" };

type Answer = { q: string; a: string; link?: { href: string; label: string } };
type Group = { title: string; answers: Answer[] };

// Grouped the way people get stuck: getting in, courses, profile and privacy, reminders, phones.
const STUDENT: Group[] = [
  {
    title: "Getting in",
    answers: [
      {
        q: "I didn't get the sign-in email",
        a: "Wait a minute and look in Spam or Promotions. Check you typed the email you gave the programme office. On the sign-in page, press “Send the email again”. Still nothing? Call the office.",
      },
      {
        q: "The sign-in link said it didn't work",
        a: SIGNIN_CODE
          ? "Links only work in the browser where you asked for them, and only once. Type the code from the email on the sign-in page instead: that works whichever app opened the email."
          : "A link works once, for an hour, and best in the same browser where you asked for it. Ask for a new email, then open it on the same phone or computer. If the email opens inside another app, use its menu to “Open in Chrome” (or Safari). Still stuck? Call the office.",
      },
      { q: "It says I haven't been added yet", a: "The programme office adds each student's email to their batch. Call them with the email you used, and they'll add it, usually within a day." },
    ],
  },
  {
    title: "Your courses",
    answers: [
      { q: "How do I open a course?", a: "On the Dashboard, tap the course. Every course opens on its Home page, with the next session and what's due.", link: { href: "/dashboard", label: "Go to the Dashboard" } },
      { q: "Where are this week's readings?", a: "Open the course: the next session on its Home page lists what to read. All readings are under Sessions and Readings." },
      { q: "How do I hand in work?", a: "Open the course, then Assignments. Choose the task and press “Upload your file”. When it says “Handed in” there is nothing else to do. Only you and your teaching team can open it." },
      { q: "Where do I see my marks and feedback?", a: "Open the course, then Grades. Each mark has your teaching team's comment under it." },
      { q: "How do I join an online session?", a: "On the course's Home page, the next session has a “Join on Zoom” button once your teaching team has added the link. It is also in the Calendar.", link: { href: "/calendar", label: "Open the Calendar" } },
      { q: "Who do I ask about a course?", a: "Your Teaching Assistant (TA) first: at office hours, or using their contact details on the course's Teaching Team page. Messages from your teaching team arrive in the Inbox.", link: { href: "/inbox", label: "Open the Inbox" } },
    ],
  },
  {
    title: "Your profile and privacy",
    answers: [
      {
        q: "Who sees my profile?",
        a: "Only people in your courses. Next to each detail, “Who sees this” lets you choose: everyone in your courses, only your teaching team, or only you. Your phone and email start as “Only me”. “As a classmate” shows exactly what others see.",
        link: { href: "/account", label: "Open My profile" },
      },
      { q: "How do I add a photo?", a: "Open My profile and press “Add a photo”. Move and zoom it in the round frame, then press “Use this picture”. It saves straight away.", link: { href: "/account", label: "Open My profile" } },
    ],
  },
  {
    title: "Reminders and your phone",
    answers: [
      {
        q: "Can KBU Canvas remind me about deadlines?",
        a: "Yes. Turn on reminders for a course (on its Home page, or in the Calendar under Deadline reminders) and you get a reminder 30 minutes before each deadline.",
        link: { href: "/calendar", label: "Open the Calendar" },
      },
      {
        q: "Using KBU Canvas on a phone or with little data",
        a: "Everything works on a phone. Pages are light; videos and big files only load when you open them. “Add to my calendar” in the Calendar puts sessions and deadlines in your phone's own calendar, so you see them without opening KBU Canvas.",
      },
      { q: "How do I tell you something isn't working?", a: "Press Feedback (the round button at the bottom right on a phone, or in the left-hand menu on a computer). Choose Problem, Idea or Question and write a few words." },
    ],
  },
];

const TEACHING: Group[] = [
  {
    title: "Teaching",
    answers: [
      { q: "How do I change a session, a reading or a due date?", a: "Open the Teaching view, choose the course, and edit the session or assignment. Students see the change straight away." },
      { q: "How do I add the Zoom link?", a: "In the Teaching view, open the course and scroll to Zoom link. Paste the invite link (and passcode), then Save. Students see “Join on Zoom” for the next online session." },
      { q: "How do I hide or show materials?", a: "In the course's Materials tab, choose Hidden, Shown, or Shown from a date and time for each file." },
      { q: "How do I return marks and feedback?", a: "In the course, open Grading: choose the assignment, open each hand-in, add the mark and a comment, and save. The student sees it on their Grades page." },
      { q: "How do I send a message to students?", a: "In the course, open Email students. It arrives in their Inbox (and by email once email is switched on)." },
    ],
  },
];
export default async function HelpPage() {
  const view = await currentView();
  const a = await getAccess();
  const teaches = view === "ta" || !!a?.admin || (a?.teaches.length ?? 0) > 0;
  // Help opens without signing in (for people stuck at sign-in); links to app pages only when signed in.
  const signedIn = !isLive || !!a;
  const onboardingId = view === "ta" ? null : (await current().catch(() => null))?.onboardingId;

  return (
    <div className="mx-auto max-w-3xl space-y-10 px-6 py-10 lg:px-8">
      <header>
        <h1 className="font-display text-3xl font-semibold text-aub-950 sm:text-4xl">Help</h1>
        <p className="mt-2 text-[15px] text-heather-700">Quick answers, and the tour again. No question is too small.</p>
      </header>

      {signedIn && (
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
      )}

      {[...(view === "ta" ? [] : STUDENT), ...(teaches ? TEACHING : [])].map((g) => (
        <section key={g.title}>
          <h2 className="mb-3 text-lg font-semibold text-aub-950">{g.title}</h2>
          <Card className="divide-y divide-heather-100 overflow-hidden">
            {g.answers.map((x) => (
              <details key={x.q} className="group">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 font-semibold text-aub-950 hover:bg-cream-50 [&::-webkit-details-marker]:hidden">
                  {x.q}
                  <ChevronDown className="h-4 w-4 shrink-0 text-heather-600 transition group-open:rotate-180" />
                </summary>
                <div className="px-5 pb-4">
                  <p className="text-[15px] leading-relaxed text-aub-900">{x.a}</p>
                  {x.link && signedIn && (
                    <Link href={x.link.href} className="mt-2 inline-flex items-center gap-1 py-1 text-sm font-semibold text-rose-700 hover:underline">
                      {x.link.label} <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                </div>
              </details>
            ))}
          </Card>
        </section>
      ))}

      <section className="flex items-start gap-3 rounded-2xl bg-cream-100 p-5">
        <LifeBuoy className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
        <p className="text-[15px] text-aub-900">
          Something not working, or something else getting in the way? Call the programme office on{" "}
          <a href={OFFICE_TEL} className="inline-flex items-center gap-1 font-semibold underline">
            <Phone className="h-4 w-4" /> {OFFICE_PHONE}
          </a>
          {onboardingId && signedIn && (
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
