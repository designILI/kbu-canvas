"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { View } from "@/lib/currentStudent";

const OPTIONS: { id: View; label: string }[] = [
  { id: "b2", label: "Batch 2 · joining 2027" },
  { id: "b1", label: "Batch 1 · in End Term" },
  { id: "audit", label: "Audit student" },
  { id: "ta", label: "Teaching Assistant" },
];

/** Choose which view the screens show (prototype: the sample students and the TA; with the database: the views this person has). */
export default function StudentSwitch({ current, options = OPTIONS }: { current: View; options?: { id: View; label: string }[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const choose = (id: View) => {
    document.cookie = `kbu_view=${id}; path=/; max-age=31536000; samesite=lax`;
    start(() => {
      router.push(id === "ta" ? "/ta" : "/dashboard");
      router.refresh();
    });
  };
  return (
    <span className={`inline-flex flex-wrap items-center justify-center gap-1 rounded-full bg-white/70 p-0.5 ${pending ? "opacity-60" : ""}`} role="group" aria-label="Show the pages as">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={current === o.id}
          onClick={() => choose(o.id)}
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${current === o.id ? (o.id === "ta" ? "bg-heather-600 text-white" : "bg-aub-950 text-white") : "text-aub-800 hover:bg-peach-200"}`}
        >
          {o.label}
        </button>
      ))}
    </span>
  );
}
