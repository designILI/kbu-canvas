"use client";
// The Feedback button, on every page once signed in: Problem, Idea or Question, a short message and an optional
// screenshot. The page and device are added for the office. Read by the programme office on /admin/feedback.
// Computer: opened from "Feedback" in the left-hand menu (GlobalRail sends the "kbu:feedback" event), so nothing
// floats over the page. Phone: a small round button at the bottom right.
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Bug, CircleHelp, ImagePlus, Lightbulb, MessageSquarePlus, X, CircleCheck } from "lucide-react";
import { MAX_MESSAGE, checkShot, describeDevice, sendFeedback, type FeedbackKind } from "@/lib/feedback";
import { useSession } from "./Session";

const KINDS: { id: FeedbackKind; label: string; hint: string; icon: typeof Bug }[] = [
  { id: "problem", label: "Problem", hint: "Something is wrong or doesn't work", icon: Bug },
  { id: "idea", label: "Idea", hint: "Something that would make it better", icon: Lightbulb },
  { id: "question", label: "Question", hint: "Something you're not sure about", icon: CircleHelp },
];

export default function FeedbackButton() {
  const { live, userId } = useSession();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<FeedbackKind>("problem");
  const [message, setMessage] = useState("");
  const [shot, setShot] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  // Phone: the round button slides away while scrolling down (so it never sits on a row's buttons) and comes back
  // on scrolling up or at the end of the page.
  const [tucked, setTucked] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const atEnd = window.innerHeight + y >= document.documentElement.scrollHeight - 40;
      if (Math.abs(y - last) < 8) return;
      setTucked(y > last && y > 120 && !atEnd);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    textRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      openerRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    const openIt = () => {
      setKind("problem");
      setMessage("");
      setShot(null);
      setErr(null);
      setSent(false);
      setOpen(true);
    };
    window.addEventListener("kbu:feedback", openIt);
    return () => window.removeEventListener("kbu:feedback", openIt);
  }, []);

  useEffect(() => {
    if (!shot) return setPreview(null);
    const url = URL.createObjectURL(shot);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [shot]);

  if ((live && !userId) || path.startsWith("/login") || path.startsWith("/auth")) return null;

  function close() {
    setOpen(false);
    openerRef.current?.focus();
  }
  function reset() {
    setKind("problem");
    setMessage("");
    setShot(null);
    setErr(null);
    setSent(false);
  }

  async function submit() {
    setBusy(true);
    setErr(null);
    const problem = await sendFeedback({ kind, message, page: path, device: describeDevice(), shot }, { live, userId });
    setBusy(false);
    if (problem) return setErr(problem);
    setSent(true);
  }

  return (
    <>
      <button
        ref={openerRef}
        type="button"
        onClick={() => {
          reset();
          setOpen(true);
        }}
        className={`fixed bottom-3 right-3 z-30 grid h-11 w-11 place-items-center rounded-full bg-white text-rose-600 shadow-[0_4px_14px_rgba(30,14,42,0.16)] ring-1 ring-heather-200 transition-transform duration-200 hover:bg-cream-100 motion-reduce:transition-none md:hidden print:hidden ${
          tucked ? "translate-y-20" : ""
        }`}
        aria-haspopup="dialog"
        aria-label="Feedback"
        title="Feedback"
      >
        <MessageSquarePlus className="h-5 w-5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-aub-950/30 sm:items-end sm:justify-end sm:p-4" onClick={close}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="feedback-title"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:w-[26rem] sm:rounded-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 id="feedback-title" className="font-display text-xl font-semibold text-aub-950">
                {sent ? "Thank you" : "Send feedback"}
              </h2>
              <button type="button" onClick={close} aria-label="Close" className="-mr-1 -mt-1 rounded-lg p-2 text-heather-600 hover:bg-heather-50">
                <X className="h-5 w-5" />
              </button>
            </div>

            {sent ? (
              <div className="mt-3">
                <p className="flex gap-2 text-[15px] text-aub-900">
                  <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-ok-700" />
                  Your message reached the programme office. They read every one, and fix anything that stops you working first.
                </p>
                <div className="mt-5 flex gap-2">
                  <button type="button" onClick={close} className="rounded-lg bg-aub-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-aub-800">
                    Done
                  </button>
                  <button type="button" onClick={reset} className="rounded-lg px-4 py-2.5 text-sm font-semibold text-heather-700 hover:bg-heather-50">
                    Send another
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className="mt-1 text-sm text-heather-700">Tell the programme office what you found. We add this page and your device for you.</p>

                <fieldset className="mt-4">
                  <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-heather-600">What is it?</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {KINDS.map(({ id, label, icon: Icon }) => (
                      <label
                        key={id}
                        className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl px-2 py-3 text-sm font-semibold ring-1 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-aub-950 ${
                          kind === id ? "bg-rose-50 text-aub-950 ring-rose-300" : "text-heather-700 ring-heather-200 hover:bg-heather-50"
                        }`}
                      >
                        <input type="radio" name="feedback-kind" value={id} checked={kind === id} onChange={() => setKind(id)} className="sr-only" />
                        <Icon className={`h-5 w-5 ${kind === id ? "text-rose-600" : ""}`} />
                        {label}
                      </label>
                    ))}
                  </div>
                  <p className="mt-1.5 text-xs text-heather-600">{KINDS.find((k) => k.id === kind)?.hint}</p>
                </fieldset>

                <label className="mt-4 block">
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-heather-600">Your message</span>
                  <textarea
                    ref={textRef}
                    rows={4}
                    maxLength={MAX_MESSAGE}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={kind === "problem" ? "What happened, and what did you expect?" : kind === "idea" ? "What would help you?" : "What would you like to know?"}
                    className="w-full rounded-lg border border-heather-200 bg-white px-3 py-2 text-[15px] focus:border-heather-500 focus:outline-none focus:ring-2 focus:ring-rose-200"
                  />
                </label>

                <div className="mt-3">
                  {preview ? (
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={preview} alt="Your screenshot" className="h-16 w-24 rounded-lg object-cover ring-1 ring-heather-200" />
                      <button type="button" onClick={() => setShot(null)} className="rounded-lg px-3 py-2 text-sm font-semibold text-heather-700 hover:bg-heather-50">
                        Remove picture
                      </button>
                    </div>
                  ) : (
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-heather-700 ring-1 ring-heather-200 hover:bg-heather-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-aub-950">
                      <ImagePlus className="h-4 w-4" /> Add a screenshot (optional)
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = "";
                          if (!f) return;
                          const problem = checkShot(f);
                          if (problem) return setErr(problem);
                          setErr(null);
                          setShot(f);
                        }}
                      />
                    </label>
                  )}
                </div>

                {err && (
                  <p role="alert" className="mt-3 text-sm font-semibold text-due-600">
                    {err}
                  </p>
                )}

                <div className="mt-5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={submit}
                    disabled={busy || !message.trim()}
                    className="rounded-lg bg-aub-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-aub-800 disabled:opacity-40"
                  >
                    {busy ? "Sending…" : "Send"}
                  </button>
                  <button type="button" onClick={close} className="rounded-lg px-4 py-2.5 text-sm font-semibold text-heather-700 hover:bg-heather-50">
                    Cancel
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
