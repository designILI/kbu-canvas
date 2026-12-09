"use client";
// Messages from the teaching team (lib/messages.ts). Students: what was sent to them, newest first; opening one
// marks it read. Teaching view: everything sent in their courses.
import { Fragment, useState } from "react";
import Link from "next/link";
import { ArrowRight, Inbox as InboxIcon, Mail, MailOpen, MessageCircleQuestion } from "lucide-react";
import { forSample, markRead, reloadMessages, useMessages } from "@/lib/messages";
import { useSession } from "./Session";

type CourseLabel = { id: string; code: string; title: string };
const TZ = "Asia/Kolkata";
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: TZ }).replace(/\b(am|pm)\b/i, (x) => x.toLowerCase());

/** A message's text with web links made tappable (only http/https; trailing punctuation stays outside the link). */
function WithLinks({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s<>"]+)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) return <Fragment key={i}>{part}</Fragment>;
        const url = part.replace(/[.,;:!?)\]]+$/, "");
        const rest = part.slice(url.length);
        return (
          <Fragment key={i}>
            <a href={url} target="_blank" rel="noopener noreferrer" className="break-all font-semibold text-rose-700 underline">
              {url}
            </a>
            {rest}
          </Fragment>
        );
      })}
    </>
  );
}

export default function Inbox({ courses, teaching, auditing }: { courses: CourseLabel[]; teaching: boolean; auditing: boolean }) {
  const { messages, read, error } = useMessages();
  const { live } = useSession();
  const ids = new Set(courses.map((c) => c.id));
  const list = messages.filter((m) => ids.has(m.courseId) && (live || teaching || forSample(m, auditing))).sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  const [open, setOpen] = useState<string | null>(null);
  const course = (id: string) => courses.find((c) => c.id === id);
  const unread = teaching ? 0 : list.filter((m) => !read.includes(m.id)).length;

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-6 py-6 lg:px-8">
      <div>
        <h1 className="flex items-center gap-2 text-3xl font-semibold">
          <InboxIcon className="h-7 w-7 text-rose-500" /> Inbox
        </h1>
        <p className="mt-1 text-sm text-heather-700">
          {teaching ? "Messages sent in your courses. Write new ones in each course's Email students tab." : unread ? `${unread} unread from your teaching team.` : "Messages from your teaching team."}
        </p>
      </div>
      {error ? (
        <div role="alert" className="rounded-xl bg-peach-100 p-5 text-sm text-aub-900">
          <p className="font-semibold text-due-600">{error}</p>
          <button type="button" onClick={reloadMessages} className="mt-3 rounded-lg bg-aub-950 px-4 py-2 font-semibold text-white hover:bg-aub-800">
            Try again
          </button>
        </div>
      ) : list.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-sm text-heather-700 ring-1 ring-heather-100">
          {teaching
            ? "Nothing sent yet. Messages you send to a course's students appear here."
            : "Nothing yet. When your Instructor or TA sends a message to your course (a change of time, a reminder, news), it appears here."}
        </p>
      ) : (
        <ul className="divide-y divide-heather-100 overflow-hidden rounded-xl bg-white ring-1 ring-heather-100">
          {list.map((m) => {
            const isRead = teaching || read.includes(m.id);
            const c = course(m.courseId);
            const isOpen = open === m.id;
            return (
              <li key={m.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => {
                    setOpen(isOpen ? null : m.id);
                    if (!isRead) void markRead(m.id);
                  }}
                  className={`flex w-full items-start gap-3 p-4 text-left hover:bg-cream-50 ${isRead ? "" : "bg-rose-50/50"}`}
                >
                  {isRead ? <MailOpen className="mt-0.5 h-5 w-5 shrink-0 text-heather-400" /> : <Mail className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      {!isRead && <span className="rounded-full bg-rose-500 px-1.5 py-px text-[11px] font-bold uppercase tracking-wide text-white">New</span>}
                      <span className={`${isRead ? "font-medium text-aub-900" : "font-bold text-aub-950"}`}>{m.subject}</span>
                    </span>
                    <span className="mt-0.5 block text-xs text-heather-700">
                      {when(m.sentAt)} · {c ? c.title : m.courseId} ·{" "}
                      {m.senderName && !["Instructor", "Teaching Assistant"].includes(m.senderName)
                        ? `${m.senderName} (${m.senderRole === "instructor" ? "Instructor" : "TA"})`
                        : `from the ${m.senderRole === "instructor" ? "Instructor" : "Teaching Assistant"}`}
                    </span>
                    {!isOpen && <span className="mt-1 line-clamp-1 text-sm text-heather-700">{m.body}</span>}
                  </span>
                </button>
                {isOpen && (
                  <div className="px-4 pb-5 sm:px-12">
                    <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-aub-900">
                      <WithLinks text={m.body} />
                    </p>
                    {c && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Link
                          href={`/courses/${c.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-aub-950 ring-1 ring-heather-200 hover:bg-heather-50"
                        >
                          Go to the course <ArrowRight className="h-4 w-4" />
                        </Link>
                        {!teaching && (
                          <Link
                            href={`/courses/${c.id}/teaching-team`}
                            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-heather-700 hover:bg-heather-50"
                          >
                            <MessageCircleQuestion className="h-4 w-4" /> Question? Contact your TA
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
