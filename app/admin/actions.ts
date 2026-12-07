"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const done = (msg: string, ok = true) => redirect(`/admin/people?${ok ? "ok" : "error"}=${encodeURIComponent(msg)}`);
const friendly = (m: string) => (m.includes("Could not find the function") ? "The database isn't set up yet (run supabase/setup.sql)." : m);

export async function addPerson(form: FormData) {
  const email = String(form.get("email") ?? "").trim();
  const name = String(form.get("name") ?? "").trim();
  const kind = String(form.get("kind") ?? "");
  const where = String(form.get("where") ?? "");
  const [w, id] = where.split(":");
  if (kind === "student" && w !== "b") done("A student is added to a batch: choose Batch 1 or Batch 2.", false);
  if (kind !== "student" && w !== "c") done("Instructors, TAs and audit students are added to a course: choose the course.", false);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("add_person", {
    p_email: email,
    p_name: name,
    p_kind: kind,
    p_batch: kind === "student" ? id : null,
    p_course: kind === "student" ? null : id,
  });
  if (error) done(friendly(error.message), false);
  revalidatePath("/admin/people");
  done(data === "added" ? `${email} added.` : `${email} added. They get access the first time they sign in with this email.`);
}

export async function removePerson(email: string, kind: string, batch: string | null, course: string | null) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_person", { p_email: email, p_kind: kind, p_batch: batch, p_course: course });
  if (error) done(friendly(error.message), false);
  revalidatePath("/admin/people");
  done(`${email} removed.`);
}

export async function addAdmin(form: FormData) {
  const email = String(form.get("email") ?? "").trim();
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_admin", { p_email: email });
  if (error) done(friendly(error.message), false);
  done(`${email} is now an Admin.`);
}

export async function removeAdmin(email: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_admin", { p_email: email });
  if (error) done(friendly(error.message), false);
  done(`${email} is no longer an Admin.`);
}
