import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CalendarClock } from "lucide-react";
import CourseShell from "@/components/CourseShell";
import OnboardingHome from "@/components/OnboardingHome";
import { Card } from "@/components/ui";
import { courseById } from "@/lib/mock/data";
import { shortDate } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ courseId: string }> }): Promise<Metadata> {
  const { courseId } = await params;
  return { title: courseById(courseId)?.title ?? "Course" };
}

export default async function CourseHome({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const course = courseById(courseId);
  if (!course) notFound();
  if (course.kind === "onboarding") return <OnboardingHome course={course} />;

  return (
    <CourseShell course={course} active="" pageLabel="Home">
      <Card className="p-8 text-center">
        <CalendarClock className="mx-auto h-8 w-8 text-rose-500" />
        <h1 className="mt-3 text-2xl font-semibold">
          {course.code} · {course.title}
        </h1>
        <p className="mt-2 text-sm text-heather-700">
          {course.opens ? `Opens ${shortDate(course.opens)}. ` : ""}Course pages (information, syllabus, teaching team, sessions)
          come in a later step.
        </p>
      </Card>
    </CourseShell>
  );
}
