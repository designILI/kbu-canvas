import { notFound } from "next/navigation";
import { AssignmentView } from "@/components/CoursePages";
import { assignmentsFor, outlineFor } from "@/lib/mock/courseContent";
import { current } from "@/lib/currentStudent";

export default async function AssignmentPage({ params }: { params: Promise<{ courseId: string; assignmentId: string }> }) {
  const { courseId, assignmentId } = await params;
  const data = await current();
  const course = data.courses.find((c) => c.id === courseId);
  const outline = course && outlineFor(course);
  if (!course || !outline || !assignmentsFor(course, outline).some((a) => a.id === assignmentId)) notFound();
  return <AssignmentView course={course} data={data} assignmentId={assignmentId} />;
}
