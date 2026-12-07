import { notFound } from "next/navigation";
import type { Metadata } from "next";
import TaCourse from "@/components/ta/TaCourse";
import { LookOnly } from "@/components/ta/CourseLook";
import { allCourses } from "@/lib/mock/data";
import { outlineFor } from "@/lib/mock/courseContent";
import { getAccess } from "@/lib/access";
import { isLive } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Edit course · Teaching" };

export default async function TaCoursePage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const run = allCourses().find(({ course }) => course.id === courseId);
  if (!run || run.course.kind !== "credit") notFound();
  if (isLive) {
    const a = await getAccess();
    if (!a || !(a.admin || a.teaches.some((t) => t.course_id === courseId))) notFound();
  }
  if (!outlineFor(run.course)) return <LookOnly course={run.course} batch={run.batch} />;
  return <TaCourse course={run.course} batch={run.batch} />;
}
