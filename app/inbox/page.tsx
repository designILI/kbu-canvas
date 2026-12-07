import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Inbox from "@/components/Inbox";
import { current, currentView } from "@/lib/currentStudent";
import { allCourses } from "@/lib/mock/data";
import { getAccess } from "@/lib/access";

export const metadata: Metadata = { title: "Inbox" };

export default async function InboxPage() {
  const view = await currentView();
  if (view === "none") redirect("/welcome");
  const label = (c: { id: string; code: string; title: string }) => ({ id: c.id, code: c.code, title: c.title });
  if (view === "ta") {
    const a = await getAccess();
    const mine = new Set(a?.teaches.map((t) => t.course_id));
    const courses = allCourses()
      .map((r) => r.course)
      .filter((c) => !a || a.admin || mine.has(c.id));
    return <Inbox courses={courses.map(label)} teaching auditing={false} />;
  }
  const { courses } = await current();
  return <Inbox courses={courses.map(label)} teaching={false} auditing={view === "audit"} />;
}
