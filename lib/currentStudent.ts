import { cookies } from "next/headers";
import type { StudentData, StudentId } from "./types";
import { dataFor } from "./mock/data";

/** Which view the prototype is showing (switch in the prototype bar): a sample student, or the TA. */
export const VIEW_COOKIE = "kbu_view";
export type View = StudentId | "ta";

export async function currentView(): Promise<View> {
  const v = (await cookies()).get(VIEW_COOKIE)?.value;
  return v === "b1" || v === "ta" ? v : "b2";
}

/** The sample student whose pages are shown (in the TA view: Batch 2, for previews by link). */
export async function currentStudentId(): Promise<StudentId> {
  const v = await currentView();
  return v === "b1" ? "b1" : "b2";
}

export async function current(): Promise<StudentData> {
  return dataFor(await currentStudentId());
}
