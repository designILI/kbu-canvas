"use client";
// Messages from the teaching team (lib/messages.ts). Students: what was sent to them, newest first; opening one
// marks it read. Teaching view: everything sent in their courses.
import { useState } from "react";
import { Inbox as InboxIcon, Mail, MailOpen } from "lucide-react";
import { forSample, markRead, useMessages } from "@/lib/messages";
import { useSession } from "./Session";

type CourseLabel = { id: string; code: string; title: string };
const TZ = "Asia/Kolkata";
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: TZ }).replace(/\b(am|pm)\b/i, (x) => x.toLowerCase());

export default function Inbox({ courses, teaching, auditing }: { courses: CourseLabel[]; teaching: boolean; auditing: boolean }) {
  const { messages, read } = useMessages();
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
      {list.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-sm text-heather-600 ring-1 ring-heather-100">No messages yet.</p>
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
                  className="flex w-full items-start gap-3 p-4 text-left hover:bg-cream-50"
                >
                  {isRead ? <MailOpen className="mt-0.5 h-5 w-5 shrink-0 text-heather-400" /> : <Mail className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />}
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <span className={`${isRead ? "font-semibold" : "font-bold text-aub-950"}`}>{m.subject}</span>
                      <span className="text-xs text-heather-600">{when(m.sentAt)}</span>
                    </span>
                    <span className="block text-xs text-heather-600">
                      {c ? `${c.code} · ${c.title}` : m.courseId} · from the {m.senderRole === "instructor" ? "Instructor" : "Teaching Assistant"}
                      {m.senderName && !["Instructor", "Teaching Assistant"].includes(m.senderName) ? ` (${m.senderName})` : ""}
                    </span>
                    {!isOpen && <span className="mt-1 line-clamp-1 block text-sm text-heather-700">{m.body}</span>}
                  </span>
                </button>
                {isOpen && <p className="whitespace-pre-wrap px-12 pb-5 text-[15px] leading-relaxed text-aub-900">{m.body}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
