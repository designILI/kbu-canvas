"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// Each action returns what happened (no page reload), so the page can show it next to the form and keep what was typed.
export type Result = { ok?: string; error?: string };

const friendly = (m: string) =>
  m.includes("Could not find the function")
    ? "The database isn't set up yet (run supabase/setup.sql)."
    : m.toLowerCase().includes("fetch")
      ? "No connection. Please check the internet and try again."
      : m.replace(/^error:\s*/i, "");

export async function addPerson(_prev: Result | null, form: FormData): Promise<Result> {
  const email = String(form.get("email") ?? "").trim();
  const name = String(form.get("name") ?? "").trim();
  const kind = String(form.get("kind") ?? "");
  const where = String(form.get("where") ?? "");
  if (!email) return { error: "Please enter the email they will sign in with." };
  if (!where) return { error: kind === "student" ? "Choose the batch." : "Choose the course." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("add_person", {
    p_email: email,
    p_name: name,
    p_kind: kind,
    p_batch: kind === "student" ? where : null,
    p_course: kind === "student" ? null : where,
  });
  if (error) return { error: friendly(error.message) };
  revalidatePath("/admin/people");
  return { ok: data === "added" ? `${email} added.` : `${email} added. They get access the first time they sign in with this email.` };
}

/** Many students at once (from a CSV file): one by one, with a summary. */
export async function addStudents(batch: string, people: { email: string; name: string }[]): Promise<{ added: number; invited: number; failed: { email: string; reason: string }[] }> {
  const supabase = await createClient();
  let added = 0;
  let invited = 0;
  const failed: { email: string; reason: string }[] = [];
  for (const p of people.slice(0, 300)) {
    const { data, error } = await supabase.rpc("add_person", { p_email: p.email, p_name: p.name, p_kind: "student", p_batch: batch, p_course: null });
    if (error) failed.push({ email: p.email, reason: friendly(error.message) });
    else if (data === "added") added++;
    else invited++;
  }
  revalidatePath("/admin/people");
  return { added, invited, failed };
}

export async function removePerson(email: string, kind: string, batch: string | null, course: string | null): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_person", { p_email: email, p_kind: kind, p_batch: batch, p_course: course });
  if (error) return { error: friendly(error.message) };
  revalidatePath("/admin/people");
  return { ok: `${email} removed.` };
}

export async function addAdmin(_prev: Result | null, form: FormData): Promise<Result> {
  const email = String(form.get("email") ?? "").trim();
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_admin", { p_email: email });
  if (error) return { error: friendly(error.message) };
  revalidatePath("/admin/people");
  return { ok: `${email} is now an Admin.` };
}

export async function removeAdmin(email: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_admin", { p_email: email });
  if (error) return { error: friendly(error.message) };
  revalidatePath("/admin/people");
  return { ok: `${email} is no longer an Admin.` };
}
