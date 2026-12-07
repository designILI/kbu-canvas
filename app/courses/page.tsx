import type { Metadata } from "next";
import { redirect } from "next/navigation";
import CoursesPage from "@/components/CoursesPage";
import { current, currentView } from "@/lib/currentStudent";
import { SAMPLE_TODAY, allCourses } from "@/lib/mock/data";
import { getAccess } from "@/lib/access";
import { todayFor } from "@/lib/format";
import { isLive } from "@/lib/supabase/config";
import { outlineFor } from "@/lib/mock/courseContent";

export const metadata: Metadata = { title: "Courses" };

/** Students and audit students: all their courses. Teaching view: the courses they teach. Both: more learning at KBU. */
export default async function Courses() {
  const view = await currentView();
  if (view === "none") redirect("/welcome");
  if (view === "ta") {
    const a = await getAccess();
    const mine = new Set(a?.teaches.map((t) => t.course_id));
    const courses = allCourses()
      .map((r) => r.course)
      .filter((c) => outlineFor(c) && (!a || a.admin || mine.has(c.id)));
    return <CoursesPage courses={courses} today={todayFor(isLive, SAMPLE_TODAY)} teaching />;
  }
  const { courses } = await current();
  return <CoursesPage courses={courses} today={todayFor(isLive, SAMPLE_TODAY)} teaching={false} />;
}
