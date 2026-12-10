"use client";
// Unsaved work in the Teaching view: each editing form says whether it has changes not saved yet. Switching tab
// asks first (in the page), and closing or reloading the tab gets the browser's own "Leave site?" question.
import { useEffect, useId, useSyncExternalStore } from "react";

const dirty = new Set<string>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function onUnload(e: BeforeUnloadEvent) {
  if (!dirty.size) return;
  e.preventDefault();
  e.returnValue = "";
}

/** Call in a form: `useUnsaved(changed)`. */
export function useUnsaved(changed: boolean) {
  const id = useId();
  useEffect(() => {
    if (changed) dirty.add(id);
    else dirty.delete(id);
    notify();
    if (dirty.size) window.addEventListener("beforeunload", onUnload);
    else window.removeEventListener("beforeunload", onUnload);
    return () => {
      dirty.delete(id);
      notify();
      if (!dirty.size) window.removeEventListener("beforeunload", onUnload);
    };
  }, [id, changed]);
}

/** True while any form has changes not saved. */
export function useHasUnsaved(): boolean {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => dirty.size > 0,
    () => false,
  );
}

/** Forget all unsaved changes (after the person chose to leave them). */
export function discardUnsaved() {
  dirty.clear();
  window.removeEventListener("beforeunload", onUnload);
  notify();
}
