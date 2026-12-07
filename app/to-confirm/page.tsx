import type { Metadata } from "next";
import { Flag } from "lucide-react";
import { TO_CONFIRM } from "@/lib/toConfirm";

export const metadata: Metadata = { title: "Placeholders to confirm" };

/** Every placeholder ("pseudo") piece of KBU information, in one list. Source: lib/toConfirm.ts. */
export default function ToConfirmPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-peach-200 text-due-600">
          <Flag className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-3xl font-semibold">Placeholders to confirm</h1>
          <p className="mt-1 text-sm text-heather-700">
            Where real KBU information was missing, the prototype shows a placeholder and a <strong>To confirm</strong> flag. Each one is listed here
            with what KBU needs to tell us. {TO_CONFIRM.length} open.
          </p>
        </div>
      </div>
      <ol className="mt-6 space-y-3">
        {TO_CONFIRM.map((i, n) => (
          <li key={i.id} id={i.id} className="scroll-mt-6 rounded-xl bg-white p-5 ring-1 ring-heather-100 target:ring-2 target:ring-due-600">
            <h2 className="flex items-baseline gap-2 text-lg font-semibold">
              <span className="font-sans text-sm text-heather-500">{n + 1}.</span> {i.topic}
            </h2>
            <dl className="mt-2 grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[9rem_1fr]">
              <dt className="font-semibold text-heather-700">Shows now</dt>
              <dd>{i.placeholder}</dd>
              <dt className="font-semibold text-due-600">Need from KBU</dt>
              <dd className="font-semibold">{i.ask}</dd>
              <dt className="font-semibold text-heather-700">Change in</dt>
              <dd className="font-mono text-xs text-heather-700">{i.where}</dd>
            </dl>
          </li>
        ))}
      </ol>
    </div>
  );
}
