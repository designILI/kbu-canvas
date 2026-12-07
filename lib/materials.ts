"use client";
// Course materials: slides, handouts and links the teaching team adds, each hidden, shown, or shown from a set
// date and time. Prototype: kept on this device (files: name only). With the database: table course_materials
// (students only ever receive the ones they may see) and files in the private bucket "course-files" under
// <course>/materials/, which open for students only while the material is shown (0006).
import { useSyncExternalStore } from "react";
import { db } from "./supabase/client";

export type Material = {
  id: string;
  courseId: string;
  title: string;
  note: string;
  link?: string;
  fileName?: string;
  filePath?: string;
  size?: number;
  shown: boolean;
  showFrom: string | null; // ISO time; with shown = false, students see it from then
  createdAt: string;
};
export type Visibility = "hidden" | "shown" | "later";
export type MaterialInput = { title: string; note: string; link?: string; file?: File; visibility: Visibility; showFrom: string | null };

const KEY = "kbu.canvas.materials.v1";
const EMPTY: Material[] = [];
const listeners = new Set<() => void>();
let live = false;
let cache: Material[] = EMPTY;
let cacheRaw: string | null = null;
const notify = () => listeners.forEach((fn) => fn());

function read(): Material[] {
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
      cache = raw ? (JSON.parse(raw) as Material[]) : EMPTY;
    } catch {
      cache = EMPTY;
    }
  }
  return cache;
}
function write(list: Material[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage full or blocked */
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

type Row = {
  id: string;
  course_id: string;
  title: string;
  note: string;
  link: string | null;
  file_name: string | null;
  file_path: string | null;
  size: number | null;
  shown: boolean;
  show_from: string | null;
  created_at: string;
};
const fromRow = (r: Row): Material => ({
  id: r.id,
  courseId: r.course_id,
  title: r.title,
  note: r.note,
  link: r.link ?? undefined,
  fileName: r.file_name ?? undefined,
  filePath: r.file_path ?? undefined,
  size: r.size ?? undefined,
  shown: r.shown,
  showFrom: r.show_from,
  createdAt: r.created_at,
});

/** Fetch again (with the database). Students only receive what they may see at this moment. */
export async function refreshMaterials() {
  if (!live) return;
  const { data, error } = await db().from("course_materials").select("*").order("created_at");
  if (error) return;
  cache = (data as Row[]).map(fromRow);
  notify();
}

let started = "";
export function startLiveMaterials(userId: string) {
  if (started === userId) return;
  started = userId;
  live = true;
  cache = EMPTY;
  notify();
  void refreshMaterials();
}

/** Every material this person may see, all courses. */
export function useMaterials(): Material[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

/** Where a material stands: hidden, shown, or waiting for its time ("later"). */
export function visibilityOf(m: Pick<Material, "shown" | "showFrom">): Visibility {
  return m.shown ? "shown" : m.showFrom ? "later" : "hidden";
}
/** Can students see it at this moment? */
export function isOpen(m: Pick<Material, "shown" | "showFrom">, now = Date.now()): boolean {
  return m.shown || (!!m.showFrom && Date.parse(m.showFrom) <= now);
}

const safe = (name: string) => name.replace(/[^\w.\-]+/g, "_").slice(-120) || "file";
export const MATERIAL_ACCEPT = ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.jpg,.jpeg,.png";
export const MATERIAL_MAX_MB = 50;

export function checkMaterialFile(f: File): string | null {
  const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
  if (!MATERIAL_ACCEPT.split(",").includes("." + ext)) return "Please choose a PDF, Word, PowerPoint, Excel, text or picture file.";
  if (f.size > MATERIAL_MAX_MB * 1024 * 1024) return `This file is over ${MATERIAL_MAX_MB} MB. Please make it smaller, or share it as a link.`;
  if (f.size === 0) return "This file is empty.";
  return null;
}

const plan = (v: Visibility, showFrom: string | null) => ({ shown: v === "shown", showFrom: v === "later" ? showFrom : null });

/** Add a material. Resolves to an error message, or null. */
export async function addMaterial(courseId: string, x: MaterialInput): Promise<string | null> {
  const title = x.title.trim();
  const link = x.link?.trim() || undefined;
  if (!title) return "Please give it a title.";
  if (!x.file && !link) return "Choose a file or paste a link.";
  if (link && !/^https?:\/\//i.test(link)) return "A link starts with https://";
  if (x.visibility === "later" && !x.showFrom) return "Choose the date and time students should see it.";
  if (x.file) {
    const bad = checkMaterialFile(x.file);
    if (bad) return bad;
  }
  const v = plan(x.visibility, x.showFrom);
  if (!live) {
    const m: Material = {
      id: `m-${Date.now()}`,
      courseId,
      title,
      note: x.note.trim(),
      link: x.file ? undefined : link,
      fileName: x.file?.name,
      size: x.file?.size,
      ...v,
      createdAt: new Date().toISOString(),
    };
    write([...read(), m]);
    return null;
  }
  const supabase = db();
  let path: string | null = null;
  if (x.file) {
    path = `${courseId}/materials/${Date.now()}-${safe(x.file.name)}`;
    const up = await supabase.storage.from("course-files").upload(path, x.file, { contentType: x.file.type || undefined });
    if (up.error) return "Couldn't upload the file. Check your connection and try again.";
  }
  const { error } = await supabase.from("course_materials").insert({
    course_id: courseId,
    title,
    note: x.note.trim(),
    link: x.file ? null : link,
    file_path: path,
    file_name: x.file?.name.slice(0, 200) ?? null,
    size: x.file?.size ?? null,
    shown: v.shown,
    show_from: v.showFrom,
  });
  if (error) {
    if (path) await supabase.storage.from("course-files").remove([path]);
    return "Couldn't save it. Please try again.";
  }
  await refreshMaterials();
  return null;
}

/** Change a material's title, note or who sees it. */
export async function updateMaterial(m: Material, x: { title?: string; note?: string; visibility?: Visibility; showFrom?: string | null }): Promise<string | null> {
  const title = (x.title ?? m.title).trim();
  if (!title) return "Please give it a title.";
  const vis = x.visibility ?? visibilityOf(m);
  const from = x.showFrom !== undefined ? x.showFrom : m.showFrom;
  if (vis === "later" && !from) return "Choose the date and time students should see it.";
  const v = plan(vis, from);
  const note = (x.note ?? m.note).trim();
  if (!live) {
    write(read().map((y) => (y.id === m.id ? { ...y, title, note, ...v } : y)));
    return null;
  }
  const { error } = await db().from("course_materials").update({ title, note, shown: v.shown, show_from: v.showFrom }).eq("id", m.id);
  if (error) return "Couldn't save the change. Please try again.";
  await refreshMaterials();
  return null;
}

export async function removeMaterial(m: Material): Promise<string | null> {
  if (!live) {
    write(read().filter((y) => y.id !== m.id));
    return null;
  }
  const supabase = db();
  const { error } = await supabase.from("course_materials").delete().eq("id", m.id);
  if (error) return "Couldn't remove it. Please try again.";
  if (m.filePath) await supabase.storage.from("course-files").remove([m.filePath]);
  await refreshMaterials();
  return null;
}

/** "YYYY-MM-DDTHH:MM" typed in India time → ISO time, and back. */
export const fromIndiaInput = (v: string) => (v ? new Date(`${v}:00+05:30`).toISOString() : null);
export function toIndiaInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(Date.parse(iso) + 330 * 60000);
  return d.toISOString().slice(0, 16);
}
