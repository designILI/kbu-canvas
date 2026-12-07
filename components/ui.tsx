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

/**
 * Marks placeholder KBU information. Links to its entry on /to-confirm (lib/toConfirm.ts).
 * Inside another link (e.g. a course card) pass link={false}: links can't be nested.
 */
export function ToConfirmFlag({ id, link = true, tone = "light" }: { id: string; link?: boolean; tone?: "light" | "dark" }) {
  const cls = `inline-flex items-center gap-1 whitespace-nowrap rounded border border-dashed px-1.5 py-px align-middle text-[10px] font-bold uppercase tracking-wider ${
    tone === "dark" ? "border-peach-200/70 text-peach-200 hover:bg-white/10" : "border-due-600/50 bg-peach-100 text-due-600 hover:bg-peach-200"
  }`;
  const label = "To confirm";
  return link ? (
    <a href={`/to-confirm#${id}`} className={cls} title="Placeholder information: see what needs confirming">
      {label}
    </a>
  ) : (
    <span className={cls} title="Placeholder information">
      {label}
    </span>
  );
}
