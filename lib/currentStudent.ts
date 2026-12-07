import { cookies } from "next/headers";
import type { StudentData, StudentId } from "./types";
import { allCourses, dataFor } from "./mock/data";
import { getAccess, previewBatches, type Access } from "./access";
import { isLive } from "./supabase/config";

/**
 * Which view the pages show. Prototype: chosen in the bar at the top (a sample student, or the TA).
 * With the database: a student always sees their own batch; a teacher sees the Teaching view and can
 * preview the batches they teach; an Admin can switch to any view. "none" = signed in but not added yet.
 */
export const VIEW_COOKIE = "kbu_view";
export type View = StudentId | "ta" | "none";

export const batchOfCourse = (courseId: string): string | undefined => {
  const r = allCourses().find((x) => x.course.id === courseId);
  return r && (r.batch === "Batch 1" ? "b1" : "b2");
};

export function viewsFor(a: Access): View[] {
  const teaching = a.admin || a.teaches.length > 0;
  return [...(teaching ? (["ta"] as View[]) : []), ...a.batches.map((b) => b as View), ...(teaching ? previewBatches(a, batchOfCourse).filter((b) => !a.batches.includes(b)).map((b) => b as View) : [])];
}

export async function currentView(): Promise<View> {
  const v = (await cookies()).get(VIEW_COOKIE)?.value;
  if (!isLive) return v === "b1" || v === "ta" ? v : "b2";
  const a = await getAccess();
  if (!a) return "none";
  const allowed = viewsFor(a);
  if (!allowed.length) return "none";
  return allowed.includes(v as View) ? (v as View) : allowed[0];
}

/** The student whose pages are shown (in the Teaching view: Batch 2, for previews by link). */
export async function currentStudentId(): Promise<StudentId> {
  const v = await currentView();
  return v === "b1" ? "b1" : "b2";
}

export async function current(): Promise<StudentData> {
  const data = dataFor(await currentStudentId());
  const a = await getAccess();
  // With the database: the signed-in person's own name instead of "Sample Student".
  return a ? { ...data, student: { ...data.student, name: a.name || a.email.split("@")[0] } } : data;
}
