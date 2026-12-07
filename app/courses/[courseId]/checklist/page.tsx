import { notFound } from "next/navigation";
import type { Metadata } from "next";
import CourseShell from "@/components/CourseShell";
import Checklist from "@/components/Checklist";
import { SAMPLE_TODAY, courseById, myTasks } from "@/lib/mock/data";

export const metadata: Metadata = { title: "Your Checklist" };

export default async function ChecklistPage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const course = courseById(courseId);
  if (!course || course.kind !== "onboarding") notFound();
  // The checklist gathers every onboarding-season task, including ones that belong to a course (e.g. WIL).
  return (
    <CourseShell course={course} active="checklist" pageLabel="Your Checklist">
      <Checklist tasks={myTasks()} today={SAMPLE_TODAY} />
    </CourseShell>
  );
}
