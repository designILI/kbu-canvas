import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Calendar from "@/components/Calendar";
import { current, currentView } from "@/lib/currentStudent";
import { SAMPLE_TODAY, allCourses, terms } from "@/lib/mock/data";
import { outlineFor } from "@/lib/mock/courseContent";
import { getAccess } from "@/lib/access";
import { reminderSetup } from "@/lib/reminderSetup";

export const metadata: Metadata = { title: "Calendar" };

/** Students and audit students: their courses and events. Teaching view: the courses they teach. */
export default async function CalendarPage() {
  const view = await currentView();
  if (view === "none") redirect("/welcome");
  if (view === "ta") {
    const a = await getAccess();
    const mine = new Set(a?.teaches.map((t) => t.course_id));
    const courses = allCourses()
      .map((r) => r.course)
      .filter((c) => outlineFor(c) && (!a || a.admin || mine.has(c.id)));
    return <Calendar courses={courses} events={[]} terms={terms} today={SAMPLE_TODAY} />;
  }
  const { courses, events } = await current();
  const { email, phone } = reminderSetup();
  return <Calendar courses={courses} events={events} terms={terms} today={SAMPLE_TODAY} channels={{ email, phone }} />;
}
