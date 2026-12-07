import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CourseHome } from "@/components/CoursePages";
import OnboardingHome from "@/components/OnboardingHome";
import { current } from "@/lib/currentStudent";

export async function generateMetadata({ params }: { params: Promise<{ courseId: string }> }): Promise<Metadata> {
  const { courseId } = await params;
  const { courses } = await current();
  return { title: courses.find((c) => c.id === courseId)?.title ?? "Course" };
}

export default async function CoursePage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const data = await current();
  const course = data.courses.find((c) => c.id === courseId);
  if (!course) notFound();
  if (course.kind === "onboarding") return <OnboardingHome course={course} data={data} />;

  return <CourseHome course={course} data={data} />;
}
