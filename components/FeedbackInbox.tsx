"use client";
// The programme office's feedback page: every message, newest first, with who sent it, from which page and device,
// and the screenshot. Mark each one Seen (read) or Done (dealt with). Prototype: the messages sent on this device.
import { useCallback, useEffect, useState } from "react";
import { Bug, CircleHelp, Lightbulb, ImageIcon, Monitor, FileText } from "lucide-react";
import { KIND_LABEL, loadFeedback, markFeedback, screenshotUrl, type FeedbackItem, type FeedbackStatus } from "@/lib/feedback";
import { useSession } from "./Session";

const ICON = { problem: Bug, idea: Lightbulb, question: CircleHelp };
const TABS: { id: FeedbackStatus | "all"; label: string }[] = [
  { id: "new", label: "New" },
  { id: "seen", label: "Seen" },
  { id: "done", label: "Done" },
  { id: "all", label: "All" },
];

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export default function FeedbackInbox() {
  const { live } = useSession();
  const [list, setList] = useState<FeedbackItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<FeedbackStatus | "all">("new");

  const reload = useCallback(async () => {
    const r = await loadFeedback(live);
    setList(r.list);
    setError(r.error ?? null);
  }, [live]);
  useEffect(() => {
    void reload();
  }, [reload]);

  async function mark(id: string, status: FeedbackStatus) {
    const problem = await markFeedback(live, id, status);
    if (problem) return setError(problem);
    setList((l) => (l ?? []).map((f) => (f.id === id ? { ...f, status } : f)));
  }
  async function openShot(shot: string) {
    const w = window.open("", "_blank");
    const url = await screenshotUrl(live, shot);
    if (!url) {
      w?.close();
      return setError("Couldn't open the screenshot.");
    }
    if (w) {
      if (live) w.location.href = url;
      else w.document.write(`<img src="${url}" style="max-width:100%">`);
    }
  }

  const count = (s: FeedbackStatus) => (list ?? []).filter((f) => f.status === s).length;
  const shown = (list ?? []).filter((f) => tab === "all" || f.status === tab);

  return (
    <div className="space-y-5">
      <div role="tablist" aria-label="Show" className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3 py-2 text-sm font-semibold ring-1 ${tab === t.id ? "bg-rose-50 text-aub-950 ring-rose-200" : "bg-white text-heather-700 ring-heather-100 hover:bg-heather-50"}`}
          >
            {t.label}
            {t.id !== "all" && list ? <span className="ml-1.5 text-heather-600">{count(t.id)}</span> : null}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-peach-100 px-4 py-3 text-sm font-semibold text-due-600">
          {error}
        </p>
      )}

      {list === null ? (
        <p className="text-sm text-heather-700">Loading…</p>
      ) : shown.length === 0 ? (
        <p className="rounded-xl bg-white px-5 py-8 text-center text-sm text-heather-700 ring-1 ring-heather-100">
          {tab === "new" ? "No new feedback. Everything has been read." : "Nothing here."}
        </p>
      ) : (
        <ul className="space-y-3">
          {shown.map((f) => {
            const Icon = ICON[f.kind];
            return (
              <li key={f.id} className="rounded-xl bg-white p-5 shadow-[0_1px_3px_rgba(30,14,42,0.06)] ring-1 ring-heather-100">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      f.kind === "problem" ? "bg-peach-100 text-due-600" : f.kind === "idea" ? "bg-cream-100 text-aub-900" : "bg-heather-50 text-aub-900"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" /> {KIND_LABEL[f.kind]}
                  </span>
                  <span className="text-sm font-semibold text-aub-950">{f.name || "Someone"}</span>
                  {f.email && <span className="text-xs text-heather-600">{f.email}</span>}
                  <span className="ml-auto text-xs text-heather-600">{when(f.at)}</span>
                </div>
                <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-aub-900">{f.message}</p>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-heather-700">
                  {/* Only pages inside KBU Canvas become links (the text is whatever the sender's browser sent). */}
                  {f.page &&
                    (/^\/(?!\/)[\w\-./#?=&%]*$/.test(f.page) ? (
                      <a href={f.page} className="inline-flex items-center gap-1 underline">
                        <FileText className="h-3.5 w-3.5" /> {f.page}
                      </a>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <FileText className="h-3.5 w-3.5" /> {f.page}
                      </span>
                    ))}
                  {f.device && (
                    <span className="inline-flex items-center gap-1">
                      <Monitor className="h-3.5 w-3.5" /> {f.device}
                    </span>
                  )}
                  {f.screenshot && (
                    <button type="button" onClick={() => openShot(f.screenshot!)} className="inline-flex items-center gap-1 font-semibold text-rose-700 underline">
                      <ImageIcon className="h-3.5 w-3.5" /> Open screenshot
                    </button>
                  )}
                </div>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-heather-100 pt-3">
                  {f.status !== "seen" && (
                    <button type="button" onClick={() => mark(f.id, "seen")} className="rounded-lg px-3 py-2 text-sm font-semibold text-aub-950 ring-1 ring-heather-200 hover:bg-heather-50">
                      Mark as seen
                    </button>
                  )}
                  {f.status !== "done" && (
                    <button type="button" onClick={() => mark(f.id, "done")} className="rounded-lg bg-aub-950 px-3 py-2 text-sm font-semibold text-white hover:bg-aub-800">
                      Mark as done
                    </button>
                  )}
                  {f.status !== "new" && (
                    <button type="button" onClick={() => mark(f.id, "new")} className="rounded-lg px-3 py-2 text-sm font-semibold text-heather-700 hover:bg-heather-50">
                      Back to new
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
