"use client";
// Small shared pieces for the TA view's forms.
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import type { Course } from "@/lib/types";

export const inputCls =
  "w-full rounded-lg border border-heather-200 bg-white px-3 py-2 text-sm text-aub-950 placeholder:text-heather-400 focus:border-heather-500 focus:outline-none focus:ring-2 focus:ring-rose-200";

export function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-heather-600">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-heather-500">{hint}</span>}
    </label>
  );
}

/** One item per line, blank lines dropped. */
export const toLines = (t: string) =>
  t
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);

export function Btn({
  children,
  onClick,
  kind = "primary",
  type = "button",
  icon,
}: {
  children: ReactNode;
  onClick?: () => void;
  kind?: "primary" | "plain" | "danger";
  type?: "button" | "submit";
  icon?: ReactNode;
}) {
  const cls = {
    primary: "bg-aub-950 text-white hover:bg-aub-800",
    plain: "border border-heather-200 bg-white text-aub-950 hover:bg-heather-50",
    danger: "border border-due-600/30 bg-white text-due-600 hover:bg-due-50",
  }[kind];
  return (
    <button type={type} onClick={onClick} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold ${cls}`}>
      {icon}
      {children}
    </button>
  );
}

/** Opens the student page for a course, switching the prototype to that course's batch. */
export function PreviewButton({ course, batch, icon, label = "Preview as student", path = "" }: { course: Course; batch: string; icon?: ReactNode; label?: string; path?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        document.cookie = `kbu_view=${batch === "Batch 1" ? "b1" : "b2"}; path=/; max-age=31536000; samesite=lax`;
        router.push(`/courses/${course.id}${path}`);
        router.refresh();
      }}
      className="inline-flex items-center gap-1.5 rounded-lg border border-heather-200 px-3 py-1.5 text-sm font-semibold text-aub-950 hover:bg-heather-50"
    >
      {icon}
      {label}
    </button>
  );
}
