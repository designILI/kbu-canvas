import Link from "next/link";
import { FlaskConical } from "lucide-react";
import StudentSwitch from "./StudentSwitch";
import { currentStudentId } from "@/lib/currentStudent";
import { TO_CONFIRM } from "@/lib/toConfirm";

export default async function PrototypeBar() {
  const id = await currentStudentId();
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 bg-peach-100 px-4 py-1.5 text-xs font-semibold text-aub-800">
      <span className="inline-flex items-center gap-1.5">
        <FlaskConical className="h-3.5 w-3.5" /> Prototype · sample students
      </span>
      <StudentSwitch current={id} />
      <Link href="/to-confirm" className="rounded-full border border-dashed border-due-600/50 px-2.5 py-1 text-due-600 hover:bg-peach-200">
        {TO_CONFIRM.length} placeholders to confirm
      </Link>
    </div>
  );
}
