"use client";
// The programme office's People page (Admins only, live site): add one person (the second menu follows "Add as"),
// add a whole batch from a CSV file (with a preview first), search everyone, and remove people or Admins only after
// a question in the page. Server actions are in app/admin/actions.ts.
import { useActionState, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileUp, GraduationCap, Search, ShieldCheck, Trash2, UserPlus, Users } from "lucide-react";
import { addAdmin, addPerson, addStudents, removeAdmin, removePerson, type Result } from "@/app/admin/actions";

export type PersonRow = { email: string; full_name: string; kind: "student" | "audit" | "instructor" | "ta"; batch_id: string | null; course_id: string | null; waiting: boolean; last_sign_in: string | null };
export type Option = { id: string; label: string; batch?: string };

const input = "w-full rounded-lg border border-heather-200 bg-white px-3 py-2.5 text-base sm:text-sm focus:border-heather-500 focus:outline-none focus:ring-2 focus:ring-rose-200";
const label = "block text-sm font-semibold text-aub-950";
const KIND = { student: "Student", audit: "Audit student", instructor: "Instructor", ta: "Teaching Assistant" };
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function Note({ r }: { r: Result | null }) {
  if (!r) return null;
  return r.ok ? (
    <p role="status" className="rounded-lg bg-ok-50 p-3 text-sm font-semibold text-ok-700">
      {r.ok}
    </p>
  ) : (
    <p role="alert" className="rounded-lg bg-due-50 p-3 text-sm font-semibold text-due-600">
      {r.error}
    </p>
  );
}

/** A remove button that asks first, in the page, saying what removing does. */
function RemoveButton({ what, question, action, onDone }: { what: string; question: string; action: () => Promise<Result>; onDone: (r: Result) => void }) {
  const [asking, setAsking] = useState(false);
  const [pending, start] = useTransition();
  if (!asking)
    return (
      <button type="button" onClick={() => setAsking(true)} aria-label={`Remove ${what}`} title="Remove" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-heather-600 hover:bg-due-50 hover:text-due-600">
        <Trash2 className="h-4 w-4" />
      </button>
    );
  return (
    <div role="alertdialog" className="w-full rounded-lg bg-peach-100 p-3 text-sm text-aub-950">
      <p>{question}</p>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => start(async () => onDone(await action()))}
          className="min-h-11 rounded-lg bg-due-600 px-4 py-2 font-semibold text-white disabled:opacity-50"
        >
          {pending ? "Removing…" : "Remove"}
        </button>
        <button type="button" onClick={() => setAsking(false)} className="min-h-11 rounded-lg px-4 py-2 font-semibold text-heather-700 hover:bg-white">
          Cancel
        </button>
      </div>
    </div>
  );
}

function AddPerson({ batches, courses }: { batches: Option[]; courses: Option[] }) {
  const [state, action, pending] = useActionState(addPerson, null);
  const [kind, setKind] = useState("student");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const student = kind === "student";
  return (
    <section className="rounded-xl bg-white p-5 ring-1 ring-heather-100">
      <h2 className="flex items-center gap-2 font-semibold">
        <UserPlus className="h-4 w-4 text-rose-500" /> Add one person
      </h2>
      <form
        action={(fd) => {
          action(fd);
        }}
        className="mt-3 grid gap-3 md:grid-cols-2"
      >
        <label className={label}>
          Email they will sign in with
          <input name="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={`${input} mt-1`} placeholder="name@example.com" />
        </label>
        <label className={label}>
          Full name
          <input name="name" value={name} onChange={(e) => setName(e.target.value)} className={`${input} mt-1`} placeholder="As it should appear" />
        </label>
        <label className={label}>
          Add as
          <select name="kind" value={kind} onChange={(e) => setKind(e.target.value)} className={`${input} mt-1`}>
            <option value="student">Student (a whole batch)</option>
            <option value="audit">Audit student (one course)</option>
            <option value="instructor">Instructor (one course)</option>
            <option value="ta">Teaching Assistant (one course)</option>
          </select>
        </label>
        {/* The second menu follows the first: batches for a student, courses for everyone else */}
        <label className={label}>
          {student ? "Batch" : "Course"}
          <select key={kind} name="where" required defaultValue={student ? batches[0]?.id : ""} className={`${input} mt-1`}>
            {student ? (
              batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))
            ) : (
              <>
                <option value="" disabled>
                  Choose the course
                </option>
                {batches.map((b) => (
                  <optgroup key={b.id} label={`${b.label} courses`}>
                    {courses
                      .filter((c) => c.batch === b.id)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </>
            )}
          </select>
        </label>
        <div className="md:col-span-2">
          <button disabled={pending} className="min-h-11 rounded-lg bg-aub-950 px-5 py-2 text-sm font-semibold text-white hover:bg-aub-800 disabled:opacity-50">
            {pending ? "Adding…" : "Add"}
          </button>
        </div>
      </form>
      <div className="mt-3">
        <Note r={state} />
      </div>
    </section>
  );
}

/** Reads "email, full name" lines from a CSV file (a header row and quotes are fine). */
function parseCsv(text: string): { email: string; name: string; problem?: string }[] {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const seen = new Set<string>();
  const out: { email: string; name: string; problem?: string }[] = [];
  for (const line of lines) {
    const cells = line.split(/[,;\t]/).map((c) => c.trim().replace(/^"|"$/g, "").trim());
    const at = cells.findIndex((c) => c.includes("@"));
    if (at === -1) {
      if (out.length === 0 && /mail|name/i.test(line)) continue; // header row
      out.push({ email: cells[0] ?? "", name: cells[1] ?? "", problem: "No email address on this line" });
      continue;
    }
    const email = cells[at].toLowerCase();
    const name = cells.filter((_, i) => i !== at).find(Boolean) ?? "";
    if (!EMAIL.test(email)) out.push({ email, name, problem: "Not a valid email" });
    else if (seen.has(email)) out.push({ email, name, problem: "Twice in the file" });
    else {
      seen.add(email);
      out.push({ email, name });
    }
  }
  return out;
}

function AddFromCsv({ batches, existing }: { batches: Option[]; existing: PersonRow[] }) {
  const router = useRouter();
  const [batch, setBatch] = useState(batches[0]?.id ?? "");
  const [rows, setRows] = useState<{ email: string; name: string; problem?: string }[] | null>(null);
  const [fileName, setFileName] = useState("");
  const [pending, start] = useTransition();
  const [summary, setSummary] = useState<Awaited<ReturnType<typeof addStudents>> | null>(null);
  const already = (e: string) => existing.some((p) => p.kind === "student" && p.batch_id === batch && p.email.toLowerCase() === e);
  const ready = (rows ?? []).filter((r) => !r.problem && !already(r.email));
  return (
    <section className="rounded-xl bg-white p-5 ring-1 ring-heather-100">
      <h2 className="flex items-center gap-2 font-semibold">
        <FileUp className="h-4 w-4 text-rose-500" /> Add a whole batch from a CSV file
      </h2>
      <p className="mt-1 text-sm text-heather-700">
        In Excel or Google Sheets, make two columns: <strong>email</strong> and <strong>full name</strong>. Save it as CSV (File → Download / Save as →
        CSV), then choose the file here. You see the list before anything is added.
      </p>
      <div className="mt-3 grid gap-3 md:grid-cols-[12rem_1fr] md:items-end">
        <label className={label}>
          Batch
          <select value={batch} onChange={(e) => setBatch(e.target.value)} className={`${input} mt-1`}>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </select>
        </label>
        <label className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-aub-950 ring-1 ring-heather-200 hover:bg-heather-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-aub-950">
          <FileUp className="h-4 w-4" /> {fileName || "Choose the CSV file"}
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              setSummary(null);
              setFileName(f.name);
              setRows(parseCsv(await f.text()));
            }}
          />
        </label>
      </div>
      {rows && (
        <div className="mt-4">
          <p className="text-sm font-semibold text-aub-950">
            {ready.length} to add to {batches.find((b) => b.id === batch)?.label}
            {rows.length - ready.length > 0 && <span className="text-heather-700"> · {rows.length - ready.length} left out (see below)</span>}
          </p>
          <div className="mt-2 max-h-72 overflow-y-auto rounded-lg ring-1 ring-heather-100">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-heather-50 text-left text-xs text-heather-700">
                <tr>
                  <th className="px-3 py-2">Email</th>
                  <th className="px-3 py-2">Full name</th>
                  <th className="px-3 py-2">Check</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-heather-100">
                {rows.map((r, i) => {
                  const note = r.problem ?? (already(r.email) ? "Already in this batch" : "Ready");
                  return (
                    <tr key={i}>
                      <td className="break-all px-3 py-2">{r.email}</td>
                      <td className="px-3 py-2">{r.name || <span className="text-heather-600">(no name)</span>}</td>
                      <td className={`px-3 py-2 font-semibold ${note === "Ready" ? "text-ok-700" : "text-due-600"}`}>{note}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pending || ready.length === 0}
              onClick={() =>
                start(async () => {
                  setSummary(await addStudents(batch, ready.map(({ email, name }) => ({ email, name }))));
                  setRows(null);
                  setFileName("");
                  router.refresh();
                })
              }
              className="min-h-11 rounded-lg bg-aub-950 px-5 py-2 text-sm font-semibold text-white hover:bg-aub-800 disabled:opacity-50"
            >
              {pending ? `Adding ${ready.length}…` : `Add ${ready.length} student${ready.length === 1 ? "" : "s"}`}
            </button>
            <button type="button" disabled={pending} onClick={() => (setRows(null), setFileName(""))} className="min-h-11 rounded-lg px-4 py-2 text-sm font-semibold text-heather-700 hover:bg-heather-50">
              Cancel
            </button>
          </div>
        </div>
      )}
      {summary && (
        <div role="status" className="mt-4 rounded-lg bg-ok-50 p-3 text-sm text-ok-700">
          <p className="font-semibold">
            Done: {summary.added + summary.invited} added
            {summary.invited > 0 && ` (${summary.invited} get access the first time they sign in)`}.
          </p>
          {summary.failed.length > 0 && (
            <div className="mt-2 text-due-600">
              <p className="font-semibold">Not added ({summary.failed.length}):</p>
              <ul className="mt-1 list-disc pl-5">
                {summary.failed.map((f) => (
                  <li key={f.email}>
                    {f.email}: {f.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default function PeopleManager({
  rows,
  admins,
  me,
  batches,
  courses,
}: {
  rows: PersonRow[];
  admins: string[];
  me: string;
  batches: Option[];
  courses: Option[];
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [note, setNote] = useState<Result | null>(null);
  const [adminState, adminAction, adminPending] = useActionState(addAdmin, null);
  const match = (r: PersonRow) => !q.trim() || `${r.full_name} ${r.email}`.toLowerCase().includes(q.trim().toLowerCase());
  const shown = useMemo(() => rows.filter(match), [rows, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const courseName = (id: string | null) => courses.find((c) => c.id === id)?.label ?? id ?? "";
  const done = (r: Result) => {
    setNote(r);
    router.refresh();
  };

  const Person = ({ r }: { r: PersonRow }) => (
    <li className="flex flex-wrap items-center gap-2 py-1.5">
      <div className="min-w-0 flex-1 basis-48">
        <p className="truncate font-semibold">{r.full_name || r.email}</p>
        <p className="truncate text-xs text-heather-700">
          {r.full_name ? `${r.email} · ` : ""}
          {r.waiting ? "Hasn't signed in yet" : r.last_sign_in ? `Last signed in ${new Date(r.last_sign_in).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : "Signed in"}
        </p>
      </div>
      <RemoveButton
        what={r.email}
        question={
          r.kind === "student"
            ? `Remove ${r.full_name || r.email} from ${batches.find((b) => b.id === r.batch_id)?.label ?? "the batch"}? They lose access to its courses now. Their hand-ins and grades stay.`
            : `Remove ${r.full_name || r.email} as ${KIND[r.kind]} of ${courseName(r.course_id)}? They lose access to this course now.`
        }
        action={() => removePerson(r.email, r.kind, r.batch_id, r.course_id)}
        onDone={done}
      />
    </li>
  );

  const teaching = shown.filter((r) => r.kind !== "student");
  const teachCourses = [...new Set(teaching.map((r) => r.course_id))];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <AddPerson batches={batches} courses={courses} />
        <AddFromCsv batches={batches} existing={rows} />
      </div>

      <Note r={note} />

      <label className="relative block">
        <span className="sr-only">Search people</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-heather-600" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or email" className={`${input} pl-9`} />
      </label>

      <div className="grid gap-6 md:grid-cols-2">
        {batches.map((b) => {
          const list = shown.filter((r) => r.kind === "student" && r.batch_id === b.id);
          const total = rows.filter((r) => r.kind === "student" && r.batch_id === b.id).length;
          return (
            <section key={b.id} className="rounded-xl bg-white p-5 ring-1 ring-heather-100">
              <h2 className="flex items-center gap-2 font-semibold">
                <GraduationCap className="h-4 w-4 text-rose-500" /> {b.label} students · {q ? `${list.length} of ${total}` : total}
              </h2>
              {list.length ? <ul className="mt-2 divide-y divide-heather-100 text-sm">{list.map((r) => <Person key={r.email} r={r} />)}</ul> : <p className="mt-2 text-sm text-heather-700">{q ? "No one matches." : "No students yet."}</p>}
            </section>
          );
        })}
      </div>

      <section className="rounded-xl bg-white p-5 ring-1 ring-heather-100">
        <h2 className="flex items-center gap-2 font-semibold">
          <Users className="h-4 w-4 text-rose-500" /> Courses: instructors, TAs and audit students
        </h2>
        {teachCourses.length ? (
          <div className="mt-2 space-y-4">
            {teachCourses.map((c) => (
              <div key={c}>
                <p className="text-sm font-semibold text-heather-700">{courseName(c)}</p>
                <ul className="divide-y divide-heather-100 text-sm">
                  {teaching
                    .filter((r) => r.course_id === c)
                    .map((r) => (
                      <li key={r.email + r.kind} className="flex flex-wrap items-center gap-x-3">
                        <span className="w-36 shrink-0 text-xs font-semibold text-heather-700">{KIND[r.kind]}</span>
                        <ul className="min-w-0 flex-1">
                          <Person r={r} />
                        </ul>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-heather-700">
            {q ? "No one matches." : "No one added to a course yet. Add Instructors, TAs and audit students above, by course. A TA who helps on several courses is added once per course."}
          </p>
        )}
      </section>

      <section className="rounded-xl bg-white p-5 ring-1 ring-heather-100">
        <h2 className="flex items-center gap-2 font-semibold">
          <ShieldCheck className="h-4 w-4 text-rose-500" /> Admin
        </h2>
        <p className="mt-1 text-sm text-heather-700">The Admin manages the whole space: every course, and everyone in it. A second Admin is only a backup (for example, if you lose access to your email).</p>
        <ul className="mt-2 divide-y divide-heather-100 text-sm">
          {admins.map((e) => (
            <li key={e} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
              <span>
                {e}
                {e === me && <span className="ml-2 text-xs text-heather-700">(you)</span>}
              </span>
              {e !== me && (
                <RemoveButton what={e} question={`Remove ${e} as Admin? They can no longer manage people, courses or the More learning list.`} action={() => removeAdmin(e)} onDone={done} />
              )}
            </li>
          ))}
        </ul>
        <form action={adminAction} className="mt-3 flex flex-wrap gap-2">
          <input name="email" type="email" required placeholder="name@example.com" aria-label="Email of the new Admin" className={`${input} min-w-0 flex-1 basis-56`} />
          <button disabled={adminPending} className="min-h-11 shrink-0 rounded-lg px-4 py-2 text-sm font-semibold ring-1 ring-heather-200 hover:bg-heather-50 disabled:opacity-50">
            {adminPending ? "Adding…" : "Add Admin"}
          </button>
        </form>
        <div className="mt-3">
          <Note r={adminState} />
        </div>
      </section>
    </div>
  );
}
