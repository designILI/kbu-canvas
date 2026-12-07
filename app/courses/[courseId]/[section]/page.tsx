import { notFound } from "next/navigation";
import CourseShell from "@/components/CourseShell";
import ComingLater from "@/components/ComingLater";
import { courseMenu } from "@/lib/courseMenu";
import { current } from "@/lib/currentStudent";

export default async function CourseSection({ params }: { params: Promise<{ courseId: string; section: string }> }) {
  const { courseId, section } = await params;
  const course = (await current()).courses.find((c) => c.id === courseId);
  const item = course && courseMenu(course.kind).find((m) => m.slug === section);
  if (!course || !item) notFound();
  return (
    <CourseShell course={course} active={section} pageLabel={item.label}>
      <ComingLater what={item.label} />
    </CourseShell>
  );
}
