"use client";
// A student's hand-ins, kept on this device for the prototype: only the file's name, size and time,
// never the file itself. With a database (later) the file goes to private storage for the teaching team.
import { useSyncExternalStore } from "react";

export type HandedIn = { name: string; size: number; at: string };
type Store = Record<string, HandedIn>; // key: "<courseId>/<assignmentId>"

const KEY = "kbu.canvas.handins.v1";
const listeners = new Set<() => void>();
let cacheRaw: string | null = null;
let cache: Store = {};
const EMPTY: Store = {};

function read(): Store {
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
  const onStorage = (e: StorageEvent) => e.key === KEY && fn();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

export function useHandIns(): Store {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function setHandIn(key: string, value: HandedIn | null) {
  const next = { ...read() };
  if (value) next[key] = value;
  else delete next[key];
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked: nothing to do in the prototype */
  }
  listeners.forEach((fn) => fn());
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
