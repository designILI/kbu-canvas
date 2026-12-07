import { notFound } from "next/navigation";
import CourseShell from "@/components/CourseShell";
import ComingLater from "@/components/ComingLater";
import { SessionsView, SyllabusView, TeamView } from "@/components/CoursePages";
import { courseMenu } from "@/lib/courseMenu";
import { current } from "@/lib/currentStudent";

export default async function CourseSection({ params }: { params: Promise<{ courseId: string; section: string }> }) {
  const { courseId, section } = await params;
  const data = await current();
  const course = data.courses.find((c) => c.id === courseId);
  const item = course && courseMenu(course.kind).find((m) => m.slug === section);
  if (!course || !item) notFound();
  if (course.kind !== "onboarding") {
    if (section === "sessions") return <SessionsView course={course} />;
    if (section === "syllabus") return <SyllabusView course={course} />;
    if (section === "teaching-team") return <TeamView course={course} data={data} />;
  }
  return (
    <CourseShell course={course} active={section} pageLabel={item.label}>
      <ComingLater what={item.label} />
    </CourseShell>
  );
}
