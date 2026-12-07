import type { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-xl bg-white shadow-[0_1px_3px_rgba(30,14,42,0.06)] ring-1 ring-heather-100 ${className}`}>{children}</section>;
}

/** A small heading for a side column or a card. */
export function SectionTitle({ children, icon, action }: { children: ReactNode; icon?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-[15px] font-semibold text-aub-950">
        {icon}
        {children}
      </h2>
      {action}
    </div>
  );
}

export function Pill({ children, tone = "heather" }: { children: ReactNode; tone?: "heather" | "rose" | "ok" | "due" | "cream" }) {
  const tones = {
    heather: "bg-heather-100 text-heather-700",
    rose: "bg-rose-100 text-rose-700",
    ok: "bg-ok-50 text-ok-700",
    due: "bg-due-50 text-due-600",
    cream: "bg-cream-200 text-aub-800",
  };
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

/** A visible "Sample" tag, so no one mistakes prototype content for real KBU information. */
export function SampleTag() {
  return <span className="rounded border border-dashed border-heather-400 px-1.5 py-px text-[10px] font-bold uppercase tracking-wider text-heather-600">Sample</span>;
}
