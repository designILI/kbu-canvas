import { cache } from "react";
import { isLive } from "./supabase/config";
import { createClient } from "./supabase/server";

/** Who is signed in and what they may open (from the database's my_access()). Null when running as the prototype. */
export type Access = {
  userId: string;
  email: string;
  name: string;
  admin: boolean;
  batches: string[]; // 'b1', 'b2'
  teaches: { course_id: string; role: "instructor" | "ta" }[];
  audits: string[]; // course ids this person audits (reads only)
};

export const getAccess = cache(async (): Promise<Access | null> => {
  if (!isLive) return null;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data, error } = await supabase.rpc("my_access");
  if (error || !data) return { userId: auth.user.id, email: auth.user.email ?? "", name: "", admin: false, batches: [], teaches: [], audits: [] };
  const a = data as { email: string | null; name: string | null; admin: boolean; batches: string[]; teaches: Access["teaches"]; audits?: string[] };
  return { userId: auth.user.id, email: a.email ?? auth.user.email ?? "", name: a.name ?? "", admin: !!a.admin, batches: a.batches ?? [], teaches: a.teaches ?? [], audits: a.audits ?? [] };
});

/** The batches a teacher can preview: those of the courses they teach (an Admin: all). */
export function previewBatches(a: Access, courseBatch: (courseId: string) => string | undefined): string[] {
  if (a.admin) return ["b2", "b1"];
  return [...new Set(a.teaches.map((t) => courseBatch(t.course_id)).filter((b): b is string => !!b))].sort().reverse();
}
