"use client";
// The office's side of the onboarding checklist (0017): each student who has signed in, the office's tasks to tick,
// and how many of their own tasks they have done.
import { useCallback, useEffect, useState } from "react";
import { Check, Search } from "lucide-react";
import type { Task } from "@/lib/types";
import { db } from "@/lib/supabase/client";

type Row = { user_id: string; full_name: string; email: string; mine: string[]; office: string[] };

export default function OfficeChecklist({ batch, tasks }: { batch: string; tasks: Task[] }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState("");
  const [find, setFind] = useState("");
  const officeTasks = tasks.filter((t) => t.by === "office");
  const ownTasks = tasks.filter((t) => t.by === "student");

  const load = useCallback(async () => {
    setError("");
    const { data, error: e } = await db().rpc("office_checklist", { p_batch: batch });
    if (e)
      return setError(
        e.code === "PGRST202" ? "The database needs its latest update first: run supabase/setup.sql in Supabase, then try again." : "Couldn't load the students. Check your connection.",
      );
    setRows((data ?? []) as Row[]);
  }, [batch]);
  useEffect(() => void load(), [load]);

  async function toggle(r: Row, id: string) {
    const on = !r.office.includes(id);
    setSaving(`${r.user_id} ${id}`);
    setError("");
    const table = db().from("task_ticks");
    const { error: e } = on
      ? await table.insert({ student_id: r.user_id, task_id: id, office: true })
      : await table.delete().eq("student_id", r.user_id).eq("task_id", id).eq("office", true);
    setSaving("");
    // 23505: someone else in the office has just ticked it.
    if (e && e.code !== "23505") return setError("That tick wasn't saved. Check your connection and tick it again.");
    setRows((all) => all && all.map((x) => (x.user_id === r.user_id ? { ...x, office: on ? [...x.office, id] : x.office.filter((t) => t !== id) } : x)));
  }

  const alert = error && (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg bg-due-50 p-3 text-sm font-semibold text-due-600">
      {error}
      {!rows && (
        <button type="button" onClick={() => void load()} className="rounded-lg bg-aub-950 px-4 py-2.5 text-white hover:bg-aub-800">
          Try again
        </button>
      )}
    </div>
  );
  if (!rows) return alert || <p className="text-sm text-heather-700">Opening…</p>;
  if (!rows.length) return <p className="rounded-xl bg-white p-5 text-sm text-heather-700 ring-1 ring-heather-100">No Batch 2 student has signed in yet.</p>;

  const q = find.trim().toLowerCase();
  const shown = rows.filter((r) => `${r.full_name} ${r.email}`.toLowerCase().includes(q));
  return (
    <div className="space-y-4">
      {alert}
      <label className="relative block">
        <span className="sr-only">Find a student</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-heather-500" />
        <input
          type="search"
          value={find}
          onChange={(e) => setFind(e.target.value)}
          placeholder="Find a student"
          className="w-full rounded-lg border border-heather-200 bg-white py-2.5 pl-9 pr-3 text-base focus:border-heather-500 focus:outline-none focus:ring-2 focus:ring-rose-200 sm:text-sm"
        />
      </label>
      {!shown.length && <p className="text-sm text-heather-700">No student matches.</p>}
      {shown.map((r) => (
        <section key={r.user_id} className="rounded-xl bg-white p-5 ring-1 ring-heather-100">
          <h2 className="text-lg font-semibold">{r.full_name || r.email}</h2>
          <p className="break-words text-sm text-heather-700">
            {r.full_name && <>{r.email} · </>}
            {ownTasks.filter((t) => r.mine.includes(t.id)).length} of {ownTasks.length} of their own tasks done
          </p>
          <ul className="mt-2">
            {officeTasks.map((t) => {
              const on = r.office.includes(t.id);
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    disabled={saving !== ""}
                    onClick={() => void toggle(r, t.id)}
                    className="flex min-h-11 w-full items-center gap-3 rounded-lg px-1 text-left text-[15px] hover:bg-heather-50"
                  >
                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 ${on ? "border-ok-600 bg-ok-600 text-white" : "border-heather-400 text-transparent"}`}>
                      <Check className="h-4 w-4" />
                    </span>
                    {t.title}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
