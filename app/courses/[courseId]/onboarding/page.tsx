import { notFound } from "next/navigation";
import type { Metadata } from "next";
import CourseShell from "@/components/CourseShell";
import OnboardingToolkit from "@/components/OnboardingToolkit";
import { SAMPLE_TODAY, terms } from "@/lib/mock/data";
import { current } from "@/lib/currentStudent";

export const metadata: Metadata = { title: "Onboarding" };

export default async function OnboardingPage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const data = await current();
  const course = data.courses.find((c) => c.id === courseId);
  if (!course || course.kind !== "onboarding") notFound();
  return (
    <CourseShell course={course} active="onboarding" pageLabel="Onboarding">
      <OnboardingToolkit
        tasks={data.tasks.filter((t) => t.season === "onboarding")}
        events={data.events.filter((e) => e.courseId === course.id)}
        terms={terms}
        today={SAMPLE_TODAY}
        checklist={`/courses/${course.id}/checklist`}
        finished={course.status === "past"}
      />
    </CourseShell>
  );
}
