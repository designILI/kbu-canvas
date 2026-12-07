import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CalendarClock, Lock } from "lucide-react";
import CourseShell from "@/components/CourseShell";
import OnboardingHome from "@/components/OnboardingHome";
import { Card, ToConfirmFlag } from "@/components/ui";
import { current } from "@/lib/currentStudent";
import { shortDate } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ courseId: string }> }): Promise<Metadata> {
  const { courseId } = await params;
  const { courses } = await current();
  return { title: courses.find((c) => c.id === courseId)?.title ?? "Course" };
}

export default async function CourseHome({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const data = await current();
  const course = data.courses.find((c) => c.id === courseId);
  if (!course) notFound();
  if (course.kind === "onboarding") return <OnboardingHome course={course} data={data} />;

  const past = course.status === "past";
  return (
    <CourseShell course={course} active="" pageLabel="Home">
      <Card className="p-8 text-center">
        {past ? <Lock className="mx-auto h-8 w-8 text-heather-500" /> : <CalendarClock className="mx-auto h-8 w-8 text-rose-500" />}
        <h1 className="mt-3 text-2xl font-semibold">
          {course.code} · {course.title}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-heather-700">
          {past ? "Finished: this course is read-only. " : course.opens ? `Opens ${shortDate(course.opens)}. ` : ""}Course pages (information, syllabus,
          teaching team, sessions) come in a later step.
        </p>
        {course.confirm && (
          <p className="mt-3">
            <ToConfirmFlag id={course.confirm} />
          </p>
        )}
      </Card>
    </CourseShell>
  );
}
