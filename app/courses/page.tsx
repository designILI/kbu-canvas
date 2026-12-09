import type { Metadata } from "next";
import { redirect } from "next/navigation";
import CoursesPage from "@/components/CoursesPage";
import { current, currentView } from "@/lib/currentStudent";
import { appToday, allCourses } from "@/lib/mock/data";
import { getAccess } from "@/lib/access";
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
    return <CoursesPage courses={courses} today={appToday()} teaching />;
  }
  const { courses, student } = await current();
  const batch = student.batch === "Batch 1" ? "b1" : student.batch === "Batch 2" ? "b2" : null;
  return <CoursesPage courses={courses} today={appToday()} teaching={false} batch={batch} />;
}
