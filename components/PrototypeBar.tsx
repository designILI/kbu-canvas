import Link from "next/link";
import { FlaskConical, ListChecks, LogOut, MessageSquareText, Users } from "lucide-react";
import StudentSwitch from "./StudentSwitch";
import { currentView, viewsFor } from "@/lib/currentStudent";
import { getAccess } from "@/lib/access";
import { isLive } from "@/lib/supabase/config";
import { TO_CONFIRM } from "@/lib/toConfirm";

/** The bar above every page. Prototype: choose who to view as. With the database: who is signed in. */
export default async function PrototypeBar() {
  const id = await currentView();
  const placeholders = (
    <Link href="/to-confirm" className="rounded-full border border-dashed border-due-600/50 px-2.5 py-1 text-due-600 hover:bg-peach-200">
      {TO_CONFIRM.length} placeholders to confirm
    </Link>
  );
  if (isLive) {
    const a = await getAccess();
    if (!a) return null;
    const views = viewsFor(a);
    return (
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 bg-peach-100 px-4 py-1.5 text-xs font-semibold text-aub-800">
        <span>Signed in as {a.name || a.email}</span>
        {views.length > 1 && (
          <StudentSwitch
            current={id}
            options={views.map((v) => ({
              id: v,
              label: v === "ta" ? "Teaching" : v === "audit" ? "Auditing" : `${v === "b1" ? "Batch 1" : "Batch 2"}${a.batches.includes(v) ? "" : " · preview"}`,
            }))}
          />
        )}
        {a.admin && (
          <Link href="/admin/people" className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 hover:bg-peach-200">
            <Users className="h-3.5 w-3.5" /> People
          </Link>
        )}
        {a.admin && (
          <Link href="/admin/checklist" className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 hover:bg-peach-200">
            <ListChecks className="h-3.5 w-3.5" /> Onboarding
          </Link>
        )}
        {a.admin && (
          <Link href="/admin/feedback" className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 hover:bg-peach-200">
            <MessageSquareText className="h-3.5 w-3.5" /> Feedback
          </Link>
        )}
        {placeholders}
        <form action="/auth/signout" method="post">
          <button className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 hover:bg-peach-200">
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </form>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 bg-peach-100 px-4 py-1.5 text-xs font-semibold text-aub-800">
      <span className="inline-flex items-center gap-1.5">
        <FlaskConical className="h-3.5 w-3.5" /> Prototype · view as
      </span>
      <StudentSwitch current={id} />
      {placeholders}
      <Link href="/admin/feedback" className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 hover:bg-peach-200">
        <MessageSquareText className="h-3.5 w-3.5" /> Feedback (office)
      </Link>
    </div>
  );
}
