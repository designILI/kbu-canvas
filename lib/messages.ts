"use client";
// Messages from the teaching team to students. Prototype: kept on this device. With the database:
// course_messages + message_recipients (each person sees only what was sent to them; the teaching team sees
// everything in their courses), sent through a server action that can also email them (app/messageActions.ts).
import { useSyncExternalStore } from "react";
import { db } from "./supabase/client";
import { sendCourseMessage } from "@/app/messageActions";

export type Message = {
  id: string;
  courseId: string;
  subject: string;
  body: string;
  sentAt: string;
  senderName: string;
  senderRole: "instructor" | "ta";
  toWholeClass: boolean;
  includeAuditors: boolean;
  to?: string[]; // prototype: who it went to, when not the whole class
  recipients?: number; // with the database: how many people it went to (teaching team only)
  read?: boolean; // for the person viewing
  emailed?: boolean;
};

// mine: with the database, the messages this person received (for the unread count). error: the last load failed.
type Store = { messages: Message[]; read: string[]; mine?: string[]; error?: string };
const KEY = "kbu.canvas.messages.v1";
const EMPTY: Store = { messages: [], read: [] };
const listeners = new Set<() => void>();
let cacheRaw: string | null = null;
let cache: Store = EMPTY;
let live = false;
let me = "";
const notify = () => listeners.forEach((l) => l());

function read(): Store {
  if (live) return cache;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    raw = null;
  }
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    try {
      cache = raw ? { ...EMPTY, ...(JSON.parse(raw) as Store) } : EMPTY;
    } catch {
      cache = EMPTY;
    }
  }
  return cache;
}

function write(next: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage blocked */
  }
  notify();
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => !live && e.key === KEY && fn();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

async function load() {
  const supabase = db();
  const [m, r] = await Promise.all([
    supabase.from("course_messages").select("id, course_id, subject, body, sent_at, sender_name, sender_role, to_whole_class, include_auditors, emailed_at").order("sent_at", { ascending: false }),
    supabase.from("message_recipients").select("message_id, user_id, read_at"),
  ]);
  if (m.error || r.error) {
    // Say so, instead of showing an empty Inbox as if there were no messages.
    cache = { ...cache, error: "Couldn't load your messages. Check your connection and try again." };
    notify();
    return;
  }
  const count: Record<string, number> = {};
  const readIds: string[] = [];
  for (const x of r.data ?? []) {
    count[x.message_id] = (count[x.message_id] ?? 0) + 1;
    if (x.user_id === me && x.read_at) readIds.push(x.message_id);
  }
  const mine = new Set((r.data ?? []).filter((x) => x.user_id === me).map((x) => x.message_id));
  cache = {
    read: readIds,
    mine: [...mine],
    messages: (m.data ?? []).map((x) => ({
      id: x.id,
      courseId: x.course_id,
      subject: x.subject,
      body: x.body,
      sentAt: x.sent_at,
      senderName: x.sender_name,
      senderRole: x.sender_role,
      toWholeClass: x.to_whole_class,
      includeAuditors: x.include_auditors,
      recipients: mine.has(x.id) && count[x.id] === 1 ? undefined : count[x.id],
      emailed: !!x.emailed_at,
    })),
  };
  notify();
}

let started = "";
export function startLiveMessages(userId: string) {
  if (started === userId) return;
  started = userId;
  live = true;
  me = userId;
  cache = EMPTY;
  notify();
  void load();
}

/** Try loading again (after a failed load). */
export function reloadMessages() {
  if (!live) return;
  cache = { ...cache, error: undefined };
  notify();
  void load();
}

/** How many messages this person hasn't opened yet (the number on the Inbox in the menu). */
export function useUnreadCount(): number {
  const s = useMessages();
  if (live) return (s.mine ?? []).filter((id) => !s.read.includes(id)).length;
  return s.messages.filter((m) => forSample(m, false) && !s.read.includes(m.id)).length;
}

export function useMessages(): Store {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export type Draft = { subject: string; body: string; to: string[] | null; includeAuditors: boolean; senderRole: "instructor" | "ta"; senderName: string };

/** Send a message. Resolves to what happened: an error, or whether it was emailed too. */
export async function sendMessage(courseId: string, d: Draft): Promise<{ error?: string; emailed?: "sent" | "off" | "failed"; count?: number }> {
  if (!d.subject.trim()) return { error: "Please add a subject." };
  if (!d.body.trim()) return { error: "Please write a message." };
  if (d.to && !d.to.length) return { error: "Choose at least one person." };
  if (!live) {
    const s = read();
    const m: Message = {
      id: Date.now().toString(36),
      courseId,
      subject: d.subject.trim(),
      body: d.body.trim(),
      sentAt: new Date().toISOString(),
      senderName: d.senderName,
      senderRole: d.senderRole,
      toWholeClass: !d.to,
      includeAuditors: d.includeAuditors,
      to: d.to ?? undefined,
    };
    write({ ...s, messages: [m, ...s.messages] });
    return { emailed: "off" };
  }
  const res = await sendCourseMessage(courseId, d.subject, d.body, d.to, d.includeAuditors);
  await load();
  return res;
}

export async function markRead(id: string) {
  const s = read();
  if (s.read.includes(id)) return;
  if (!live) return write({ ...s, read: [...s.read, id] });
  cache = { ...cache, read: [...cache.read, id] };
  notify();
  await db().rpc("mark_message_read", { m: id });
}

/** Prototype: is this message for the sample student (or the sample audit student)? */
export function forSample(m: Message, auditing: boolean): boolean {
  if (m.toWholeClass) return !auditing || m.includeAuditors;
  return (m.to ?? []).includes(auditing ? "audit-1" : "me");
}
