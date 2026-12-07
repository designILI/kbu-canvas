import { notFound } from "next/navigation";
import CourseShell from "@/components/CourseShell";
import ComingLater from "@/components/ComingLater";
import GetToKnowKbu from "@/components/GetToKnowKbu";
import { AssignmentsView, GradesView, ReadingsView, SessionsView, SyllabusView, TeamView } from "@/components/CoursePages";
import { courseMenu } from "@/lib/courseMenu";
import { MaterialsView } from "@/components/Materials";
import { current } from "@/lib/currentStudent";
import { PeopleView } from "@/components/Profile";

export default async function CourseSection({ params }: { params: Promise<{ courseId: string; section: string }> }) {
  const { courseId, section } = await params;
  const data = await current();
  const course = data.courses.find((c) => c.id === courseId);
  const item = course && courseMenu(course.kind).find((m) => m.slug === section);
  if (!course || !item) notFound();
  if (course.kind !== "onboarding") {
    if (section === "sessions") return <SessionsView course={course} data={data} />;
    if (section === "readings") return <ReadingsView course={course} data={data} />;
    if (section === "materials") return <MaterialsView course={course} />;
    if (section === "assignments") return <AssignmentsView course={course} data={data} />;
    if (section === "grades") return <GradesView course={course} />;
    if (section === "syllabus") return <SyllabusView course={course} />;
    if (section === "teaching-team") return <TeamView course={course} data={data} />;
    if (section === "people") return <PeopleView course={course} />;
  }
  if (course.kind === "onboarding" && section === "get-to-know-kbu")
    return (
      <CourseShell course={course} active={section} pageLabel={item.label}>
        <GetToKnowKbu data={data} />
      </CourseShell>
    );
  return (
    <CourseShell course={course} active={section} pageLabel={item.label}>
      <ComingLater what={item.label} />
    </CourseShell>
  );
}
