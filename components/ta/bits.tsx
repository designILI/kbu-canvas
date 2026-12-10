"use client";
// Small shared pieces for the TA view's forms.
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import type { Course } from "@/lib/types";

export const inputCls =
  "w-full rounded-lg border border-heather-200 bg-white px-3 py-2 text-sm text-aub-950 placeholder:text-heather-400 focus:border-heather-500 focus:outline-none focus:ring-2 focus:ring-rose-200";

export function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-heather-600">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-heather-600">{hint}</span>}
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
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  kind?: "primary" | "plain" | "danger";
  type?: "button" | "submit";
  icon?: ReactNode;
  disabled?: boolean;
}) {
  const cls = {
    primary: "bg-aub-950 text-white hover:bg-aub-800",
    plain: "border border-heather-200 bg-white text-aub-950 hover:bg-heather-50",
    danger: "border border-due-600/30 bg-white text-due-600 hover:bg-due-50",
  }[kind];
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50 ${cls}`}
    >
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

/**
 * A button that asks first, in the page (the site's own look, not the browser's pop-up): the question and
 * "Yes / Cancel" appear next to it. Used for deleting and undoing.
 */
export function ConfirmButton({
  children,
  question,
  confirmLabel,
  onConfirm,
  icon,
  kind = "danger",
  iconOnly,
}: {
  children: ReactNode;
  question: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  icon?: ReactNode;
  kind?: "primary" | "plain" | "danger";
  /** Show only the icon until pressed (children become its label for screen readers). */
  iconOnly?: boolean;
}) {
  const [asking, setAsking] = useState(false);
  if (asking)
    return (
      <div role="alertdialog" className="w-full rounded-xl bg-peach-100 p-3 text-sm text-aub-950 ring-1 ring-due-600/30">
        <p>{question}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Btn
            kind="danger"
            onClick={() => {
              setAsking(false);
              onConfirm();
            }}
          >
            {confirmLabel}
          </Btn>
          <Btn kind="plain" onClick={() => setAsking(false)}>
            Cancel
          </Btn>
        </div>
      </div>
    );
  if (iconOnly)
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        aria-label={typeof children === "string" ? children : undefined}
        title={typeof children === "string" ? children : undefined}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-heather-600 hover:bg-due-50 hover:text-due-600"
      >
        {icon}
      </button>
    );
  return (
    <Btn kind={kind} icon={icon} onClick={() => setAsking(true)}>
      {children}
    </Btn>
  );
}
