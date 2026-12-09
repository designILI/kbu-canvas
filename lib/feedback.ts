"use client";
// The Feedback button (0014). Live: saved in the feedback table, a screenshot in the private "feedback" folder.
// Prototype: kept on this device (localStorage), so the button and the office's page can be tried without a database.
import { db } from "./supabase/client";

export type FeedbackKind = "problem" | "idea" | "question";
export type FeedbackStatus = "new" | "seen" | "done";
export type FeedbackItem = {
  id: string;
  kind: FeedbackKind;
  message: string;
  page: string;
  device: string;
  screenshot?: string; // live: stored path; prototype: a data address
  status: FeedbackStatus;
  at: string;
  name: string;
  email: string;
};

export const KIND_LABEL: Record<FeedbackKind, string> = { problem: "Problem", idea: "Idea", question: "Question" };
export const MAX_MESSAGE = 2000;
export const MAX_SHOT_MB = 5;
export const SHOT_TYPES = ["image/jpeg", "image/png", "image/webp"];

const KEY = "kbu.canvas.feedback.v1";

function readLocal(): FeedbackItem[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as FeedbackItem[];
  } catch {
    return [];
  }
}
function writeLocal(list: FeedbackItem[]): string | null {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return null;
  } catch {
    return "Couldn't save on this device (the screenshot may be too big). Try without it.";
  }
}

/** A short, readable description of the device: "iPhone · Safari · 390×844". */
export function describeDevice(): string {
  const ua = navigator.userAgent;
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "Other";
  const browser = /Edg\//.test(ua) ? "Edge" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Other browser";
  return `${os} · ${browser} · ${window.innerWidth}×${window.innerHeight}`;
}

export function checkShot(f: File): string | null {
  if (!SHOT_TYPES.includes(f.type)) return "Please choose a picture (JPG, PNG or WebP).";
  if (f.size > MAX_SHOT_MB * 1024 * 1024) return `This picture is over ${MAX_SHOT_MB} MB. Please choose a smaller one.`;
  return null;
}

const asDataUrl = (f: File) =>
  new Promise<string>((ok, bad) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => bad(r.error);
    r.readAsDataURL(f);
  });

export async function sendFeedback(
  input: { kind: FeedbackKind; message: string; page: string; device: string; shot?: File | null },
  who: { live: boolean; userId: string | null },
): Promise<string | null> {
  const message = input.message.trim().slice(0, MAX_MESSAGE);
  if (!message) return "Please write a few words first.";
  const page = input.page.slice(0, 300);
  const device = input.device.slice(0, 300);

  if (!who.live) {
    const screenshot = input.shot ? await asDataUrl(input.shot).catch(() => undefined) : undefined;
    const item: FeedbackItem = {
      id: crypto.randomUUID(),
      kind: input.kind,
      message,
      page,
      device,
      screenshot,
      status: "new",
      at: new Date().toISOString(),
      name: "You (prototype)",
      email: "",
    };
    return writeLocal([item, ...readLocal()]);
  }

  if (!who.userId) return "Please sign in again, then send your message.";
  let screenshot_path: string | null = null;
  if (input.shot) {
    const ext = input.shot.type === "image/png" ? "png" : input.shot.type === "image/webp" ? "webp" : "jpg";
    const path = `${who.userId}/${Date.now()}.${ext}`;
    const { error } = await db().storage.from("feedback").upload(path, input.shot, { contentType: input.shot.type });
    if (error) return "Couldn't upload the screenshot. Check your connection, or send without it.";
    screenshot_path = path;
  }
  const { error } = await db().from("feedback").insert({ kind: input.kind, message, page, device, screenshot_path });
  return error ? "Couldn't send your message. Check your connection and try again." : null;
}

/* ---------------- the programme office ---------------- */

export async function loadFeedback(live: boolean): Promise<{ list: FeedbackItem[]; error?: string }> {
  if (!live) return { list: readLocal() };
  const { data, error } = await db().rpc("feedback_list");
  if (error) return { list: [], error: "Couldn't load the feedback. Only the programme office can see it; check your connection and reload." };
  return {
    list: ((data ?? []) as Record<string, string | null>[]).map((r) => ({
      id: r.id as string,
      kind: r.kind as FeedbackKind,
      message: r.message ?? "",
      page: r.page ?? "",
      device: r.device ?? "",
      screenshot: r.screenshot_path ?? undefined,
      status: r.status as FeedbackStatus,
      at: r.created_at as string,
      name: r.full_name ?? "",
      email: r.email ?? "",
    })),
  };
}

export async function markFeedback(live: boolean, id: string, status: FeedbackStatus): Promise<string | null> {
  if (!live) return writeLocal(readLocal().map((f) => (f.id === id ? { ...f, status } : f)));
  const { error } = await db().from("feedback").update({ status }).eq("id", id);
  return error ? "Couldn't save. Check your connection and try again." : null;
}

/** A link the office can open for a screenshot (live: a private link valid for 5 minutes). */
export async function screenshotUrl(live: boolean, shot: string): Promise<string | null> {
  if (!live) return shot;
  const { data, error } = await db().storage.from("feedback").createSignedUrl(shot, 300);
  return error || !data ? null : data.signedUrl;
}
