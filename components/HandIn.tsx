"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { lateBy, timeLeft } from "@/lib/format";
import { CircleCheck, FileText, Lock, RefreshCw, Trash2, Upload } from "lucide-react";
import { ACCEPT, MAX_MB, checkFile, handIn, openStored, sizeLabel, useHandIns } from "@/lib/submissions";
import { useSession } from "./Session";

const TZ = "Asia/Kolkata";
const stamp = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: TZ }).toLowerCase().replace(/^(\d+ )(\w)/, (_, a, b) => a + b.toUpperCase());

/**
 * Hand in one file for an assignment. `state`: open (can upload / replace), closed (due date passed),
 * notYet (course hasn't opened). `earlier` = a hand-in already in the data (e.g. a finished course).
 */
export default function HandIn({
  storeKey,
  state: given,
  due,
  dueLabel,
  earlier,
}: {
  storeKey: string;
  state: "open" | "closed" | "notYet";
  /** The exact deadline (ISO). On the live site, hand-ins close at this moment by the real clock. */
  due: string;
  dueLabel: string;
  earlier?: { name: string; at: string };
}) {
  const all = useHandIns();
  const mine = all[storeKey];
  const file = mine ?? (earlier ? { ...earlier, size: 0 } : undefined);
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState<{ name: string; size: number; started: number } | null>(null);
  const [confirm, setConfirm] = useState<{ kind: "remove" } | { kind: "replace"; file: File } | null>(null);
  const session = useSession();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  const state = session.live && given === "open" && now > Date.parse(due) ? "closed" : given;
  const late = file ? lateBy(file.at, due) : "";
  const courseId = storeKey.split("/")[0];
  // A big file on mobile data can take minutes: warn in the last hour before the deadline.
  const left = state === "open" ? timeLeft(due, now) : "";
  const closeToDeadline = !!left && Date.parse(due) - now < 60 * 60 * 1000;

  useEffect(() => {
    if (!sending) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [sending]);

  async function send(f: File | null) {
    setBusy(true);
    setConfirm(null);
    if (f) setSending({ name: f.name, size: f.size, started: Date.now() });
    setError(await handIn(storeKey, f));
    setSending(null);
    setBusy(false);
  }

  function take(f: File | undefined) {
    if (!f || busy) return;
    const problem = checkFile(f);
    if (problem) return setError(file ? `${problem} Your earlier file (${file.name}) is still handed in.` : problem);
    setError(null);
    // Replacing a handed-in file: ask first, so a wrong file from the phone's recent files doesn't overwrite good work.
    if (mine) setConfirm({ kind: "replace", file: f });
    else void send(f);
  }

  if (session.auditing.includes(storeKey.split("/")[0]))
    return (
      <div className="rounded-xl border border-dashed border-heather-200 bg-heather-50 p-5 text-sm text-heather-700">
        <Lock className="mb-1 h-5 w-5" /> You&apos;re auditing this course, so there&apos;s nothing to hand in.
      </div>
    );
  if (session.preview)
    return (
      <div className="rounded-xl border border-dashed border-heather-200 bg-heather-50 p-5 text-sm text-heather-700">
        <Lock className="mb-1 h-5 w-5" /> Preview: students hand in here.
      </div>
    );

  if (state === "notYet")
    return (
      <div className="rounded-xl border border-dashed border-heather-200 bg-heather-50 p-5 text-sm text-heather-700">
        <Lock className="mb-1 h-5 w-5" /> You can hand in once the course opens.
      </div>
    );

  return (
    <div className="space-y-3">
      {file && (
        <div className="flex items-center gap-3 rounded-xl bg-ok-50 p-4 ring-1 ring-ok-600/20" data-testid="handed-in">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white text-ok-700">
            <FileText className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-sm font-bold text-ok-700">
              <CircleCheck className="h-4 w-4" /> Handed in
            </p>
            {mine?.path ? (
              <button type="button" onClick={() => void openStored("handins", mine.path!).then(setError)} className="block max-w-full truncate text-left text-sm font-semibold text-aub-950 underline">
                {file.name}
              </button>
            ) : (
              <p className="truncate text-sm font-semibold text-aub-950">{file.name}</p>
            )}
            <p className="text-xs text-heather-700">
              {stamp(file.at)} (India time)
              {file.size ? ` · ${sizeLabel(file.size)}` : ""}
            </p>
            {late && <p className="mt-1 inline-block rounded-full bg-due-50 px-2 py-0.5 text-xs font-semibold text-due-600">Handed in {late}</p>}
            {mine && state === "open" && (
              <p className="mt-2 text-sm text-aub-900">
                <strong>Nothing else to do.</strong> {session.live ? "Your teaching team can see it now. " : ""}You can replace it until {dueLabel}.
              </p>
            )}
          </div>
        </div>
      )}

      {confirm && (
        <div role="alertdialog" aria-labelledby="handin-confirm" className="rounded-xl bg-peach-100 p-4 ring-1 ring-due-600/30">
          <p id="handin-confirm" className="text-sm text-aub-950">
            {confirm.kind === "remove" ? (
              <>
                Remove <strong>{file?.name}</strong>? Your work will show as <strong>not handed in</strong>.
              </>
            ) : (
              <>
                Replace <strong>{file?.name}</strong> with <strong>{confirm.file.name}</strong>? Your teaching team will only see the new file.
              </>
            )}
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => void send(confirm.kind === "remove" ? null : confirm.file)}
              className="rounded-lg bg-aub-950 px-4 py-2 text-sm font-semibold text-white hover:bg-aub-800"
            >
              {confirm.kind === "remove" ? "Remove" : "Replace"}
            </button>
            <button type="button" onClick={() => setConfirm(null)} className="rounded-lg px-4 py-2 text-sm font-semibold text-heather-700 hover:bg-white">
              Cancel
            </button>
          </div>
        </div>
      )}

      {sending && (
        <div className="rounded-xl bg-white p-4 ring-1 ring-heather-200" role="status" aria-live="polite">
          <p className="text-sm font-semibold text-aub-950">
            Uploading {sending.name} · {sizeLabel(sending.size)}
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-heather-100">
            <div className="h-full w-1/3 animate-[handin_1.4s_ease-in-out_infinite] rounded-full bg-rose-500 motion-reduce:w-full motion-reduce:animate-none motion-reduce:opacity-50" />
          </div>
          <p className="mt-1.5 text-xs text-heather-700">
            {Math.max(0, Math.round((now - sending.started) / 1000))} seconds so far. Keep this page open; on mobile data a big file can take a few minutes.
          </p>
        </div>
      )}

      {state === "open" ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            take(e.dataTransfer.files[0]);
          }}
          className={`rounded-xl border-2 border-dashed p-5 text-center transition ${drag ? "border-rose-500 bg-rose-50" : "border-heather-200 bg-white"} ${busy ? "opacity-60" : ""}`}
        >
          <input ref={input} type="file" accept={ACCEPT} className="sr-only" aria-label="Choose a file to hand in" onChange={(e) => take(e.target.files?.[0])} />
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => input.current?.click()}
              disabled={busy}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold disabled:opacity-50 ${
                mine ? "text-aub-950 ring-1 ring-heather-200 hover:bg-heather-50" : "bg-aub-950 text-white hover:bg-aub-800"
              }`}
            >
              {mine ? <RefreshCw className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
              {busy ? "Uploading…" : mine ? "Replace file" : "Upload your file"}
            </button>
            {mine && (
              <button
                type="button"
                onClick={() => setConfirm({ kind: "remove" })}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-heather-700 hover:bg-heather-50 hover:text-due-600 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" /> Remove
              </button>
            )}
          </div>
          <p className="mt-2 text-xs text-heather-600">
            {mine ? "or drag a new file here" : "or drag it here"} · PDF, Word, PowerPoint or image, up to {MAX_MB} MB
            {mine ? "" : ` · you can replace it until ${dueLabel}`}
          </p>
          {closeToDeadline && !mine && (
            <p className="mt-2 text-sm font-semibold text-due-600">
              The deadline is {left}. A big file can take several minutes on mobile data, so start the upload now.
            </p>
          )}
          {error && (
            <p role="alert" className="mt-2 text-sm font-semibold text-due-600">
              {error}
            </p>
          )}
        </div>
      ) : (
        !file && (
          <div className="rounded-xl border border-dashed border-due-600/40 bg-due-50 p-5 text-sm text-due-600">
            <Lock className="mb-1 h-5 w-5" /> The deadline ({dueLabel}) has passed. To hand in late, ask your TA first: they can let you hand in.
            <Link href={`/courses/${courseId}/teaching-team`} className="mt-2 block font-semibold underline">
              See your TA&apos;s contact details
            </Link>
          </div>
        )
      )}
      <p className="text-xs text-heather-600">
        {session.live ? "The time you hand in is recorded by KBU Canvas. Only you and this course's teaching team can open your file." : "Prototype: your file stays on your computer; only its name is kept on this device."}
      </p>
    </div>
  );
}
