import { cookies } from "next/headers";
import type { StudentData, StudentId } from "./types";
import { dataFor } from "./mock/data";

/** Which sample student the prototype is showing (switch in the prototype bar). */
export const VIEW_COOKIE = "kbu_view";

export async function currentStudentId(): Promise<StudentId> {
  return (await cookies()).get(VIEW_COOKIE)?.value === "b1" ? "b1" : "b2";
}

export async function current(): Promise<StudentData> {
  return dataFor(await currentStudentId());
}
