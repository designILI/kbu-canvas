"use client";
import { ConfirmButton } from "./ta/bits";
// Courses → More learning → Manage this list (the programme office): add, change, open, close and delete workshops,
// professional development, integrated learning and independent courses, and see who is interested in each.
// Database: learning_offerings (0013), changes allowed for Admins only. Prototype: on this device.
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Copy, Pencil, Plus, Trash2, Users } from "lucide-react";
import {
  KIND_LABEL,
  PLACES,
  STATUS_LABEL,
  blankOffering,
  deleteOffering,
  isFinished,
  loadInterestList,
  saveOffering,
  startLiveOfferings,
  useOfferings,
  type InterestRow,
  type Offering,
  type OfferingKind,
  type OfferingStatus,
} from "@/lib/learning";
import { shortDate } from "@/lib/format";
import { useSession } from "./Session";
import { Card } from "./ui";

const inputCls =
  "w-full rounded-lg border border-heather-200 bg-white px-3 py-2 text-sm text-aub-950 placeholder:text-heather-400 focus:border-heather-500 focus:outline-none focus:ring-2 focus:ring-rose-200";
const STATUS_TONE: Record<OfferingStatus, string> = {
  draft: "bg-heather-100 text-heather-700",
  open: "bg-ok-50 text-ok-700",
  closed: "bg-cream-100 text-aub-900",
};
const STATUS_SHORT: Record<OfferingStatus, string> = { draft: "Draft", open: "Open", closed: "Closed" };

export default function OfferingsManager({ today, allowed }: { today: string; allowed: boolean }) {
  const { live } = useSession();
  const all = useOfferings();
  const [editing, setEditing] = useState<Offering | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [who, setWho] = useState<InterestRow[] | null>(null);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (live) startLiveOfferings();
  }, [live]);
  useEffect(() => {
    if (live && allowed) void loadInterestList().then(setWho);
  }, [live, allowed, all]);

  if (!allowed)
    return (
      <Card className="p-6 text-sm text-heather-700">
        Only the programme office can change this list. <Link href="/courses#more" className="font-semibold underline">Back to More learning</Link>
      </Card>
    );

  const open = (o: Offering) => {
    setMsg(null);
    setEditing(o);
    requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const groups: { title: string; hint: string; list: Offering[] }[] = all
    ? [
        { title: "Drafts", hint: "Only the programme office sees these.", list: all.filter((o) => o.status === "draft" && !isFinished(o, today)) },
        { title: "Shown to everyone", hint: "Open or closed, until their last day.", list: all.filter((o) => o.status !== "draft" && !isFinished(o, today)) },
        { title: "Finished", hint: "Their last day has passed: no longer shown. Keep them for your records or delete them.", list: all.filter((o) => isFinished(o, today)) },
      ].map((g) => ({ ...g, list: [...g.list].sort((a, b) => a.starts.localeCompare(b.starts)) }))
    : [];

  return (
    <div className="space-y-6" ref={top}>
      <Link href="/courses#more" className="inline-flex items-center gap-1.5 text-sm font-semibold text-heather-700 hover:underline">
        <ArrowLeft className="h-4 w-4" /> More learning
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-heather-600">Programme office</p>
          <h1 className="text-3xl font-semibold">Manage More learning</h1>
          <p className="mt-1 max-w-xl text-sm text-heather-700">
            Workshops, professional development, integrated learning and independent courses. Start as a <b>Draft</b>, then set it to <b>Open</b> when
            it&apos;s ready for everyone to see.
          </p>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => open(blankOffering())}
            className="inline-flex items-center gap-2 rounded-lg bg-aub-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-aub-800"
          >
            <Plus className="h-4 w-4" /> Add one
          </button>
        )}
      </div>
      {!live && <p className="text-xs text-heather-600">Prototype: changes are kept on this device only.</p>}
      {msg && (
        <p role="status" className={`rounded-lg p-3 text-sm font-semibold ${msg.ok ? "bg-ok-50 text-ok-700" : "bg-due-50 text-due-600"}`}>
          {msg.text}
        </p>
      )}

      {editing && (
        <Editor
          key={editing.id || "new"}
          start={editing}
          onCancel={() => setEditing(null)}
          onSaved={(title, isNew) => {
            setEditing(null);
            setMsg({ ok: true, text: isNew ? `Added "${title}".` : `Saved "${title}".` });
          }}
        />
      )}

      {all === null ? (
        <p className="text-sm text-heather-600">Opening…</p>
      ) : (
        groups.map((g) =>
          g.list.length || g.title !== "Finished" ? (
            <section key={g.title}>
              <h2 className="text-sm font-bold uppercase tracking-wider text-heather-600">
                {g.title} · {g.list.length}
              </h2>
              <p className="mb-2 text-xs text-heather-600">{g.hint}</p>
              {g.list.length === 0 ? (
                <p className="rounded-xl bg-white p-4 text-sm text-heather-600 ring-1 ring-heather-100">None.</p>
              ) : (
                <ul className="divide-y divide-heather-100 overflow-hidden rounded-xl bg-white ring-1 ring-heather-100">
                  {g.list.map((o) => (
                    <Row
                      key={o.id}
                      o={o}
                      people={live ? (who?.filter((w) => w.offering === o.id) ?? null) : null}
                      onEdit={() => open(o)}
                      onDelete={async () => {
                        const err = await deleteOffering(o.id);
                        setMsg(err ? { ok: false, text: err } : { ok: true, text: `Deleted "${o.title}".` });
                        if (editing?.id === o.id) setEditing(null);
                      }}
                    />
                  ))}
                </ul>
              )}
            </section>
          ) : null,
        )
      )}
    </div>
  );
}

function Row({ o, people, onEdit, onDelete }: { o: Offering; people: InterestRow[] | null; onEdit: () => void; onDelete: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <li className="p-4">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-xs font-semibold text-heather-600">
            <span className={`rounded-full px-2 py-0.5 font-bold ${STATUS_TONE[o.status]}`}>{STATUS_SHORT[o.status]}</span>
            {KIND_LABEL[o.kind]} · {o.credits ? `${o.credits} credit${o.credits !== 1 ? "s" : ""}` : "no credit"}
            {o.placeholder && <span className="text-due-600">· details to confirm</span>}
          </p>
          <p className="mt-1 font-semibold leading-snug text-aub-950">{o.title}</p>
          <p className="text-xs text-heather-600">
            {o.when || shortDate(o.starts)} · {o.where}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-1">
          <button type="button" onClick={onEdit} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-aub-950 ring-1 ring-heather-200 hover:bg-heather-50">
            <Pencil className="h-4 w-4" /> Edit
          </button>
          <ConfirmButton
            iconOnly
            icon={<Trash2 className="h-4 w-4" />}
            question={
              <>
                Delete “{o.title}”?
                {people?.length ? ` The ${people.length} “I'm interested” mark${people.length > 1 ? "s" : ""} go too.` : ""} This can&apos;t be undone.
              </>
            }
            confirmLabel="Delete"
            onConfirm={onDelete}
          >
            {`Delete ${o.title}`}
          </ConfirmButton>
        </div>
      </div>
      {people && (
        <details className="mt-2 text-sm">
          <summary className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-heather-700">
            <Users className="h-4 w-4" /> {people.length} interested
          </summary>
          {people.length > 0 && (
            <div className="mt-2 rounded-lg bg-heather-50 p-3">
              <ul className="space-y-1">
                {people.map((p) => (
                  <li key={p.email}>
                    {p.name} · <a className="underline" href={`mailto:${p.email}`}>{p.email}</a>{" "}
                    <span className="text-xs text-heather-600">{new Date(p.when).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => void navigator.clipboard.writeText(people.map((p) => p.email).join(", ")).then(() => setCopied(true))}
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-aub-950 ring-1 ring-heather-200"
              >
                <Copy className="h-3.5 w-3.5" /> {copied ? "Copied" : "Copy all emails"}
              </button>
            </div>
          )}
        </details>
      )}
    </li>
  );
}

function Editor({ start, onCancel, onSaved }: { start: Offering; onCancel: () => void; onSaved: (title: string, isNew: boolean) => void }) {
  const [o, setO] = useState<Offering>(start);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (x: Partial<Offering>) => {
    setErr(null);
    setO({ ...o, ...x });
  };
  return (
    <Card className="p-5 ring-2 ring-rose-200 sm:p-6">
      <h2 className="text-lg font-semibold">{start.id ? "Change it" : "Add a workshop, course or programme"}</h2>
      <form
        className="mt-4 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const bad = await saveOffering(o);
          setBusy(false);
          if (bad) setErr(bad);
          else onSaved(o.title.trim(), !start.id);
        }}
      >
        <div className="grid gap-4 sm:grid-cols-[14rem_1fr]">
          <F label="Type">
            <select className={inputCls} value={o.kind} onChange={(e) => set({ kind: e.target.value as OfferingKind })}>
              {(Object.keys(KIND_LABEL) as OfferingKind[]).map((k) => (
                <option key={k} value={k}>
                  {KIND_LABEL[k]}
                </option>
              ))}
            </select>
          </F>
          <F label="Title" required>
            <input className={inputCls} value={o.title} maxLength={120} required onChange={(e) => set({ title: e.target.value })} />
          </F>
        </div>
        <F label="What it's about" hint={`${o.about.length}/400 · One or two lines`}>
          <textarea className={`${inputCls} min-h-20`} value={o.about} maxLength={400} onChange={(e) => set({ about: e.target.value })} />
        </F>
        <div className="grid gap-4 sm:grid-cols-3">
          <F label="First day" required hint="Sorts the list">
            <input type="date" className={inputCls} value={o.starts} required onChange={(e) => set({ starts: e.target.value })} />
          </F>
          <F label="Last day" hint="Hidden after this. Empty: after the first day.">
            <input type="date" className={inputCls} value={o.ends ?? ""} min={o.starts || undefined} onChange={(e) => set({ ends: e.target.value || null })} />
          </F>
          <F label="When, in words" hint="e.g. 3 Saturdays in April 2027">
            <input className={inputCls} value={o.when} maxLength={80} onChange={(e) => set({ when: e.target.value })} />
          </F>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <F label="Where">
            <input className={inputCls} value={o.where} maxLength={80} list="kbu-places" onChange={(e) => set({ where: e.target.value })} />
            <datalist id="kbu-places">
              {PLACES.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </F>
          <F label="How long" hint="e.g. 2 days, 6 sessions">
            <input className={inputCls} value={o.length} maxLength={60} onChange={(e) => set({ length: e.target.value })} />
          </F>
          <F label="Credits" hint="0 = certificate only">
            <input
              type="number"
              inputMode="decimal"
              min={0}
              max={20}
              step={0.5}
              className={inputCls}
              value={Number.isNaN(o.credits) ? "" : o.credits}
              onChange={(e) => set({ credits: e.target.value === "" ? NaN : Number(e.target.value) })}
            />
          </F>
        </div>
        <F label="Who can join" hint="e.g. MEL students and alumni · Teachers and school leaders">
          <input className={inputCls} value={o.who} maxLength={120} onChange={(e) => set({ who: e.target.value })} />
        </F>
        <F label="Who can say they're interested" hint="Everyone sees it. With one batch chosen, only that batch can press I'm interested.">
          <select
            className={inputCls}
            value={o.onlyBatch ?? ""}
            onChange={(e) => set({ onlyBatch: e.target.value === "b1" || e.target.value === "b2" ? e.target.value : null })}
          >
            <option value="">Everyone</option>
            <option value="b1">Only Batch 1</option>
            <option value="b2">Only Batch 2</option>
          </select>
        </F>
        <div className="grid gap-4 sm:grid-cols-2">
          <F label="How to join" hint="Optional. e.g. Fee ₹500, pay at the office">
            <input className={inputCls} value={o.howToJoin} maxLength={300} onChange={(e) => set({ howToJoin: e.target.value })} />
          </F>
          <F label="Sign-up form link" hint="Optional. Starts with https://">
            <input type="url" className={inputCls} value={o.link} maxLength={300} placeholder="https://" onChange={(e) => set({ link: e.target.value })} />
          </F>
        </div>
        <fieldset>
          <legend className="mb-1 text-xs font-bold uppercase tracking-wider text-heather-600">Who sees it</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {(Object.keys(STATUS_LABEL) as OfferingStatus[]).map((s) => (
              <label
                key={s}
                className={`flex cursor-pointer items-start gap-2 rounded-lg p-3 text-sm ring-1 ${o.status === s ? "bg-heather-50 ring-aub-950" : "ring-heather-200"}`}
              >
                <input type="radio" name="status" className="mt-0.5" checked={o.status === s} onChange={() => set({ status: s })} />
                <span>
                  <b>{STATUS_SHORT[s]}</b>
                  <span className="block text-xs text-heather-600">{STATUS_LABEL[s].split(" · ")[1]}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={o.placeholder} onChange={(e) => set({ placeholder: e.target.checked })} />
          Details still to confirm <span className="text-xs text-heather-600">(shows a &quot;To confirm&quot; flag)</span>
        </label>
        {err && (
          <p role="alert" className="text-sm font-semibold text-due-600">
            {err}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={busy} className="rounded-lg bg-aub-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-aub-800 disabled:opacity-50">
            {busy ? "Saving…" : start.id ? "Save changes" : "Add it"}
          </button>
          <button type="button" onClick={onCancel} className="rounded-lg px-4 py-2.5 text-sm font-semibold text-heather-700 ring-1 ring-heather-200 hover:bg-heather-50">
            Cancel
          </button>
        </div>
      </form>
    </Card>
  );
}

function F({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-heather-600">
        {label}
        {required && <span className="text-due-600"> *</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-heather-600">{hint}</span>}
    </label>
  );
}
