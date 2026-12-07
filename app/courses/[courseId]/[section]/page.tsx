import { notFound } from "next/navigation";
import CourseShell from "@/components/CourseShell";
import ComingLater from "@/components/ComingLater";
import { courseById } from "@/lib/mock/data";
import { courseMenu } from "@/lib/courseMenu";

export default async function CourseSection({ params }: { params: Promise<{ courseId: string; section: string }> }) {
  const { courseId, section } = await params;
  const course = courseById(courseId);
  const item = course && courseMenu(course.kind).find((m) => m.slug === section);
  if (!course || !item) notFound();
  return (
    <CourseShell course={course} active={section} pageLabel={item.label}>
      <ComingLater what={item.label} />
    </CourseShell>
  );
}
