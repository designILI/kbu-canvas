"use client";

import { useEffect, useRef, useState } from "react";
import { lateBy } from "@/lib/format";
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
  const session = useSession();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  const state = session.live && given === "open" && now > Date.parse(due) ? "closed" : given;
  const late = file ? lateBy(file.at, due) : "";

  async function send(f: File | null) {
    setBusy(true);
    setError(await handIn(storeKey, f));
    setBusy(false);
  }

  function take(f: File | undefined) {
    if (!f || busy) return;
    const problem = checkFile(f);
    setError(problem);
    if (!problem) void send(f);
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
          </div>
          {state === "open" && mine && (
            <button
              type="button"
              onClick={() => void send(null)}
              disabled={busy}
              className="rounded-lg p-2 text-heather-600 hover:bg-white hover:text-due-600"
              aria-label="Remove this file"
              title="Remove this file"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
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
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-aub-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-aub-800"
          >
            {file ? <RefreshCw className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
            {busy ? "Uploading…" : file ? "Replace file" : "Upload your file"}
          </button>
          <p className="mt-2 text-xs text-heather-600">
            or drag it here · PDF, Word, PowerPoint or image, up to {MAX_MB} MB · you can replace it until {dueLabel}
          </p>
          {error && (
            <p role="alert" className="mt-2 text-sm font-semibold text-due-600">
              {error}
            </p>
          )}
        </div>
      ) : (
        !file && (
          <div className="rounded-xl border border-dashed border-due-600/40 bg-due-50 p-5 text-sm text-due-600">
            <Lock className="mb-1 h-5 w-5" /> The deadline ({dueLabel}) has passed. To hand in late, ask your TA first.
          </div>
        )
      )}
      <p className="text-xs text-heather-500">
        {session.live ? "The time you hand in is recorded by KBU Canvas. Only you and this course's teaching team can open your file." : "Prototype: your file stays on your computer; only its name is kept on this device."}
      </p>
    </div>
  );
}
