import type { Metadata } from "next";
import "./globals.css";
import GlobalRail from "@/components/GlobalRail";
import PrototypeBar from "@/components/PrototypeBar";
import { SessionProvider, type SessionInfo } from "@/components/Session";
import { getAccess } from "@/lib/access";
import { SAMPLE_AUDITS, batchOfCourse, currentView } from "@/lib/currentStudent";
import { isLive } from "@/lib/supabase/config";
import DeadlineReminder from "@/components/DeadlineReminder";
import FeedbackButton from "@/components/FeedbackButton";
import { current } from "@/lib/currentStudent";
import type { Course } from "@/lib/types";

export const metadata: Metadata = {
  title: { default: "KBU Canvas", template: "%s · KBU Canvas" },
  description: "Coursework for graduate students at Khangchendzonga Buddhist University.",
};

async function sessionInfo(): Promise<SessionInfo> {
  const a = await getAccess();
  const view = await currentView();
  if (!isLive || !a) return { live: isLive, userId: null, preview: false, teaches: {}, admin: false, auditing: view === "audit" ? SAMPLE_AUDITS : [] };
  return {
    live: true,
    userId: a.userId,
    preview: view === "ta" || (view !== "audit" && !a.batches.includes(view)),
    auditing: view === "audit" ? a.audits : [],
    teaches: Object.fromEntries(a.teaches.filter((t) => batchOfCourse(t.course_id)).map((t) => [t.course_id, t.role])),
    admin: a.admin,
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await sessionInfo();
  // Courses for the deadline reminder (students and audit students; not the teaching view).
  const view = await currentView();
  const courses: Course[] = view === "ta" || view === "none" ? [] : ((await current().catch(() => null))?.courses ?? []);
  return (
    <html lang="en-IN">
      <body className="min-h-screen font-sans antialiased md:flex">
        {/* The rail's column runs the full height of the page; the rail itself stays in view. */}
        <div className="sticky top-0 z-20 md:static md:w-[84px] md:shrink-0 md:bg-aub-950">
          <GlobalRail />
        </div>
        <div className="min-w-0 flex-1">
          <PrototypeBar />
          <main>
            <SessionProvider value={session}>
              <DeadlineReminder courses={courses} />
              {children}
              <FeedbackButton />
            </SessionProvider>
          </main>
          <footer className="border-t border-heather-100 px-6 pb-20 pt-5 text-xs text-heather-600 lg:px-8">
            © 2026 Khangchendzonga Buddhist University · Taktse Estate, Pangthang, East Sikkim · KBU Canvas{isLive ? "" : " prototype"}
          </footer>
        </div>
      </body>
    </html>
  );
}
