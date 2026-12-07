import { notFound } from "next/navigation";
import type { Metadata } from "next";
import CourseShell from "@/components/CourseShell";
import Checklist from "@/components/Checklist";
import { SAMPLE_TODAY } from "@/lib/mock/data";
import { current } from "@/lib/currentStudent";

export const metadata: Metadata = { title: "Your Checklist" };

export default async function ChecklistPage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const data = await current();
  const course = data.courses.find((c) => c.id === courseId);
  if (!course || course.kind !== "onboarding") notFound();
  // Every onboarding-season task, including ones that belong to a course (e.g. the journal).
  return (
    <CourseShell course={course} active="checklist" pageLabel="Your Checklist">
      <Checklist tasks={data.tasks.filter((t) => t.season === "onboarding")} today={SAMPLE_TODAY} />
    </CourseShell>
  );
}
