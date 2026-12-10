import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PeopleManager, { type Option, type PersonRow } from "@/components/admin/PeopleManager";
import { getAccess } from "@/lib/access";
import { allCourses } from "@/lib/mock/data";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "People" };

/** The programme office (Admins only): who is in which batch, and who teaches which course. */
export default async function People() {
  const a = await getAccess();
  if (!a?.admin) notFound();
  const supabase = await createClient();
  const [{ data: people, error: loadErr }, { data: admins }, { data: batchRows }] = await Promise.all([
    supabase.rpc("people_list"),
    supabase.rpc("admin_list"),
    supabase.from("batches").select("id, name").order("id", { ascending: false }),
  ]);
  // Batches come from the database (newest first); courses from the course plans in the code.
  const batches: Option[] = ((batchRows ?? []) as { id: string; name: string }[]).map((b) => ({ id: b.id, label: b.name }));
  if (!batches.length) batches.push({ id: "b2", label: "Batch 2" }, { id: "b1", label: "Batch 1" });
  const nameToId = new Map(batches.map((b) => [b.label, b.id]));
  const courses: Option[] = allCourses()
    .filter(({ course }) => course.kind === "credit" || course.kind === "resource")
    .map(({ course, batch }) => ({ id: course.id, label: `${course.code} · ${course.title}`, batch: nameToId.get(batch) ?? batch }));

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-6 py-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-semibold">People</h1>
        <p className="mt-1 text-sm text-heather-700">
          Add each person with the email they will sign in with. Someone who hasn&apos;t signed in yet gets access the first time they do.
        </p>
      </div>
      {loadErr && (
        <p role="alert" className="rounded-lg bg-due-50 p-3 text-sm font-semibold text-due-600">
          Couldn&apos;t load the list of people. Check your connection and reload the page.
        </p>
      )}
      <PeopleManager rows={(people ?? []) as PersonRow[]} admins={(admins ?? []) as string[]} me={a.email.toLowerCase()} batches={batches} courses={courses} />
    </div>
  );
}
