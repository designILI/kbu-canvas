import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GraduationCap, ShieldCheck, Trash2, UserPlus, Users } from "lucide-react";
import { Card, SectionTitle } from "@/components/ui";
import { getAccess } from "@/lib/access";
import { allCourses } from "@/lib/mock/data";
import { createClient } from "@/lib/supabase/server";
import { addAdmin, addPerson, removeAdmin, removePerson } from "../actions";

export const metadata: Metadata = { title: "People" };

type Row = { email: string; full_name: string; kind: "student" | "audit" | "instructor" | "ta"; batch_id: string | null; course_id: string | null; waiting: boolean; last_sign_in: string | null };

const input = "w-full rounded-lg border border-heather-200 bg-white px-3 py-2 text-sm focus:border-heather-500 focus:outline-none focus:ring-2 focus:ring-rose-200";
const KIND = { student: "Student", audit: "Audit student", instructor: "Instructor", ta: "Teaching Assistant" };

/** The programme office (Admins only): who is in which batch, and who teaches which course. */
export default async function People({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const a = await getAccess();
  if (!a?.admin) notFound();
  const { ok, error } = await searchParams;
  const supabase = await createClient();
  const [{ data: people, error: loadErr }, { data: admins }] = await Promise.all([supabase.rpc("people_list"), supabase.rpc("admin_list")]);
  const rows = (people ?? []) as Row[];
  const courses = allCourses().filter(({ course }) => course.kind === "credit" || course.kind === "resource");
  const courseName = (id: string | null) => {
    const r = allCourses().find((x) => x.course.id === id);
    return r ? `${r.course.code} · ${r.course.title} (${r.batch})` : (id ?? "");
  };

  const Person = ({ r }: { r: Row }) => (
    <li className="flex items-center gap-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{r.full_name || r.email}</p>
        <p className="truncate text-xs text-heather-600">
          {r.full_name ? `${r.email} · ` : ""}
          {r.waiting ? "Waiting: hasn't signed in yet" : r.last_sign_in ? `Last signed in ${new Date(r.last_sign_in).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : "Signed in"}
        </p>
      </div>
      <form action={removePerson.bind(null, r.email, r.kind, r.batch_id, r.course_id)}>
        <button className="rounded-lg p-2 text-heather-500 hover:bg-due-50 hover:text-due-600" aria-label={`Remove ${r.email}`} title="Remove">
          <Trash2 className="h-4 w-4" />
        </button>
      </form>
    </li>
  );

  const byBatch = (b: string) => rows.filter((r) => r.kind === "student" && r.batch_id === b);
  const teaching = rows.filter((r) => r.kind !== "student");  // instructors, TAs and audit students, by course
  const teachCourses = [...new Set(teaching.map((r) => r.course_id))];

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-6 py-6 lg:px-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-heather-600">Admin</p>
        <h1 className="text-3xl font-semibold">People</h1>
        <p className="mt-1 text-sm text-heather-700">Add each person with the email they will sign in with. Someone who hasn&apos;t signed in yet gets access the first time they do.</p>
      </div>
      {ok && <p className="rounded-lg bg-ok-50 p-3 text-sm font-semibold text-ok-700">{ok}</p>}
      {(error || loadErr) && <p role="alert" className="rounded-lg bg-due-50 p-3 text-sm font-semibold text-due-600">{error ?? loadErr?.message}</p>}

      <Card className="p-5">
        <SectionTitle icon={<UserPlus className="h-4 w-4 text-rose-500" />}>Add a person</SectionTitle>
        <form action={addPerson} className="grid gap-3 md:grid-cols-2 lg:grid-cols-[1fr_1fr_11rem_1.4fr_auto] lg:items-end">
          <label className="block text-xs font-bold uppercase tracking-wider text-heather-600">
            Email
            <input name="email" type="email" required className={`${input} mt-1 normal-case tracking-normal`} placeholder="name@example.com" />
          </label>
          <label className="block text-xs font-bold uppercase tracking-wider text-heather-600">
            Full name
            <input name="name" className={`${input} mt-1 normal-case tracking-normal`} placeholder="As it should appear" />
          </label>
          <label className="block text-xs font-bold uppercase tracking-wider text-heather-600">
            Add as
            <select name="kind" className={`${input} mt-1 normal-case tracking-normal`} defaultValue="student">
              <option value="student">Student (a whole batch)</option>
              <option value="audit">Audit student (one course)</option>
              <option value="instructor">Instructor (one course)</option>
              <option value="ta">Teaching Assistant (one course)</option>
            </select>
          </label>
          <label className="block text-xs font-bold uppercase tracking-wider text-heather-600">
            Batch (students) or course (everyone else)
            <select name="where" className={`${input} mt-1 normal-case tracking-normal`} defaultValue="b:b2">
              <optgroup label="Batches">
                <option value="b:b2">Batch 2</option>
                <option value="b:b1">Batch 1</option>
              </optgroup>
              {["Batch 2", "Batch 1"].map((b) => (
                <optgroup key={b} label={`${b} courses`}>
                  {courses
                    .filter((c) => c.batch === b)
                    .map(({ course }) => (
                      <option key={course.id} value={`c:${course.id}`}>
                        {course.code} · {course.title}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </label>
          <button className="rounded-lg bg-aub-950 px-4 py-2 text-sm font-semibold text-white hover:bg-aub-800">Add</button>
        </form>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {["b2", "b1"].map((b) => (
          <Card key={b} className="p-5">
            <SectionTitle icon={<GraduationCap className="h-4 w-4 text-rose-500" />}>
              {b === "b1" ? "Batch 1" : "Batch 2"} students · {byBatch(b).length}
            </SectionTitle>
            {byBatch(b).length ? (
              <ul className="divide-y divide-heather-100 text-sm">
                {byBatch(b).map((r) => (
                  <Person key={r.email} r={r} />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-heather-600">No students yet.</p>
            )}
          </Card>
        ))}
      </div>

      <Card className="p-5">
        <SectionTitle icon={<Users className="h-4 w-4 text-rose-500" />}>Courses: instructors, TAs and audit students</SectionTitle>
        {teachCourses.length ? (
          <div className="space-y-4">
            {teachCourses.map((c) => (
              <div key={c}>
                <p className="text-xs font-bold uppercase tracking-wider text-heather-600">{courseName(c)}</p>
                <ul className="divide-y divide-heather-100 text-sm">
                  {teaching
                    .filter((r) => r.course_id === c)
                    .map((r) => (
                      <li key={r.email + r.kind} className="flex items-center gap-2">
                        <span className="w-36 shrink-0 text-xs font-semibold text-heather-700">{KIND[r.kind]}</span>
                        <div className="min-w-0 flex-1">
                          <ul>
                            <Person r={r} />
                          </ul>
                        </div>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-heather-600">No one added to a course yet. Add Instructors, TAs and audit students above, by course. A TA who helps on several courses is added once per course.</p>
        )}
      </Card>

      <Card className="p-5">
        <SectionTitle icon={<ShieldCheck className="h-4 w-4 text-rose-500" />}>Admin</SectionTitle>
        <p className="mb-2 text-sm text-heather-700">The Admin manages the whole space: every course, and everyone in it. A second Admin is only a backup (for example, if you lose access to your email).</p>
        <ul className="divide-y divide-heather-100 text-sm">
          {((admins ?? []) as string[]).map((e) => (
            <li key={e} className="flex items-center justify-between py-2">
              <span>
                {e}
                {e === a.email.toLowerCase() && <span className="ml-2 text-xs text-heather-600">(you)</span>}
              </span>
              {e !== a.email.toLowerCase() && (
                <form action={removeAdmin.bind(null, e)}>
                  <button className="rounded-lg p-2 text-heather-500 hover:bg-due-50 hover:text-due-600" aria-label={`Remove ${e}`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
        <form action={addAdmin} className="mt-3 flex gap-2">
          <input name="email" type="email" required placeholder="name@example.com" aria-label="Email of the new Admin" className={input} />
          <button className="shrink-0 rounded-lg border border-heather-200 px-3 py-2 text-sm font-semibold hover:bg-heather-50">Add Admin</button>
        </form>
      </Card>
    </div>
  );
}
