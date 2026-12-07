import { notFound } from "next/navigation";
import { AssignmentView } from "@/components/CoursePages";
import { outlineFor } from "@/lib/mock/courseContent";
import { current } from "@/lib/currentStudent";

export default async function AssignmentPage({ params }: { params: Promise<{ courseId: string; assignmentId: string }> }) {
  const { courseId, assignmentId } = await params;
  const data = await current();
  const course = data.courses.find((c) => c.id === courseId);
  if (!course || !outlineFor(course)) notFound();
  // The assignment itself is checked on the page: a TA may have added it on this device.
  return <AssignmentView course={course} data={data} assignmentId={assignmentId} />;
}
