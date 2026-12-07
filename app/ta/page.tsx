import type { Metadata } from "next";
import { redirect } from "next/navigation";
import TaHome from "@/components/ta/TaHome";
import Tour from "@/components/Tour";
import { allCourses } from "@/lib/mock/data";
import { outlineFor } from "@/lib/mock/courseContent";
import { getAccess } from "@/lib/access";
import { isLive } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Teaching" };

/** The teaching team's courses. Prototype: every course with an outline. With the database: the courses this person teaches (an Admin: all). */
export default async function TaPage() {
  const a = await getAccess();
  if (isLive && !a) redirect("/login");
  const mine = new Set(a?.teaches.map((t) => t.course_id));
  const all = allCourses().filter(({ course }) => course.kind === "credit" && (!a || a.admin || mine.has(course.id)));
  if (a && !a.admin && !mine.size) redirect("/dashboard");
  return (
    <>
      <Tour kind="teaching" auto />
      <TaHome runs={all.filter(({ course }) => outlineFor(course))} plain={all.filter(({ course }) => !outlineFor(course))} />
    </>
  );
}
