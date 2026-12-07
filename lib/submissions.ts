"use client";
// Hand-ins. Prototype: only the file's name, size and time, kept on this device.
// With the database: the file goes to private storage (bucket "handins"), visible to the student and the
// course's teaching team only, and a row in the handins table records it.
import { useSyncExternalStore } from "react";
import { db } from "./supabase/client";

export type HandedIn = { name: string; size: number; at: string; path?: string };
type Store = Record<string, HandedIn>; // own: "<courseId>/<assignmentId>"; everyone visible: "<courseId>/<assignmentId>/<studentId>"

const KEY = "kbu.canvas.handins.v1";
const listeners = new Set<() => void>();
let cacheRaw: string | null = null;
let cache: Store = {};
let all: Store = {};
const EMPTY: Store = {};
let live = false;
let me = "";
const notify = () => listeners.forEach((fn) => fn());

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
      cache = raw ? (JSON.parse(raw) as Store) : {};
    } catch {
      cache = {};
    }
  }
  return cache;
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
  const { data, error } = await db().from("handins").select("course_id, assignment_id, student_id, file_path, file_name, size, handed_in_at");
  if (error) return;
  const own: Store = {};
  const every: Store = {};
  for (const r of data ?? []) {
    const h = { name: r.file_name, size: Number(r.size), at: r.handed_in_at, path: r.file_path };
    every[`${r.course_id}/${r.assignment_id}/${r.student_id}`] = h;
    if (r.student_id === me) own[`${r.course_id}/${r.assignment_id}`] = h;
  }
  cache = own;
  all = every;
  notify();
}

let started = "";
export function startLiveHandIns(userId: string) {
  if (started === userId) return;
  started = userId;
  live = true;
  me = userId;
  cache = {};
  all = {};
  notify();
  void load();
}

/** This person's own hand-ins, by "<courseId>/<assignmentId>". */
export function useHandIns(): Store {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

/** Every hand-in this person may see (a teacher: their courses), by "<courseId>/<assignmentId>/<studentId>". */
export function useAllHandIns(): Store {
  return useSyncExternalStore(subscribe, () => (live ? all : EMPTY), () => EMPTY);
}

const safe = (name: string) => name.replace(/[^\w.\-]+/g, "_").slice(-120) || "file";

/** Hand in a file (or remove it with null). Resolves to an error message, or null. */
export async function handIn(key: string, file: File | null): Promise<string | null> {
  if (!live) {
    const next = { ...read() };
    if (file) next[key] = { name: file.name, size: file.size, at: new Date().toISOString() };
    else delete next[key];
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage full or blocked */
    }
    notify();
    return null;
  }
  const [courseId, assignmentId] = key.split("/");
  const old = cache[key];
  const supabase = db();
  if (!file) {
    const { error } = await supabase.from("handins").delete().eq("course_id", courseId).eq("assignment_id", assignmentId).eq("student_id", me);
    if (error) return "Couldn't remove the file. Please try again.";
    if (old?.path) await supabase.storage.from("handins").remove([old.path]);
    await load();
    return null;
  }
  const path = `${courseId}/${assignmentId}/${me}/${Date.now()}-${safe(file.name)}`;
  const up = await supabase.storage.from("handins").upload(path, file, { contentType: file.type || undefined });
  if (up.error) return "Couldn't upload the file. Check your connection and try again.";
  const { error } = await supabase
    .from("handins")
    .upsert({ course_id: courseId, assignment_id: assignmentId, student_id: me, file_path: path, file_name: file.name.slice(0, 200), size: file.size, handed_in_at: new Date().toISOString() });
  if (error) {
    await supabase.storage.from("handins").remove([path]);
    return error.message.includes("row-level security") ? "This work has been graded, so it can't be replaced. Ask your TA." : "Couldn't save your hand-in. Please try again.";
  }
  if (old?.path && old.path !== path) await supabase.storage.from("handins").remove([old.path]);
  await load();
  return null;
}

/** Open a stored file in a new tab (a link that works for a few minutes, only for people allowed to see it). */
export async function openStored(bucket: "handins" | "course-files", path: string): Promise<string | null> {
  const w = window.open("", "_blank");
  const { data, error } = await db().storage.from(bucket).createSignedUrl(path, 300);
  if (error || !data) {
    w?.close();
    return "Couldn't open the file.";
  }
  if (w) w.location.href = data.signedUrl;
  else window.location.href = data.signedUrl;
  return null;
}

/** Upload a file for a course (a reading). Returns its stored path, or an error. */
export async function uploadCourseFile(courseId: string, file: File): Promise<{ path?: string; error?: string }> {
  const path = `${courseId}/${Date.now()}-${safe(file.name)}`;
  const { error } = await db().storage.from("course-files").upload(path, file, { contentType: file.type || undefined });
  return error ? { error: "Couldn't upload the file. Check your connection and try again." } : { path };
}

export const ACCEPT = ".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png";
export const MAX_MB = 20;

export function checkFile(f: File): string | null {
  const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
  if (!ACCEPT.split(",").includes("." + ext)) return "Please upload a PDF, Word, PowerPoint or image file.";
  if (f.size > MAX_MB * 1024 * 1024) return `This file is over ${MAX_MB} MB. Please make it smaller, or ask your TA.`;
  if (f.size === 0) return "This file is empty.";
  return null;
}

export function sizeLabel(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
