"use client";
// Pictures the teaching team adds: a course's card picture and landing banner, and teaching-team photos.
// Shrunk on the phone/computer first (a phone photo is 3–8 MB; this makes it ~100–300 KB), then stored in the
// public 'kbu-media' bucket (with logins) or kept on this device as a data address (prototype).
import { SUPABASE_URL, isLive } from "./supabase/config";
import { db } from "./supabase/client";

export const IMAGE_TYPES = "image/jpeg,image/png,image/webp";

/** Shrink a picture to fit in w × h (keeping its shape) as a JPEG. square: cut the middle square first (photos of people). */
export async function shrinkImage(file: File, w: number, h: number, square = false): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose a picture (JPG, PNG or WebP).");
  const bmp = await createImageBitmap(file).catch(() => {
    throw new Error("This picture couldn't be read. Try a JPG or PNG.");
  });
  const side = Math.min(bmp.width, bmp.height);
  const src = square
    ? { x: (bmp.width - side) / 2, y: (bmp.height - side) / 2, w: side, h: side }
    : { x: 0, y: 0, w: bmp.width, h: bmp.height };
  const scale = Math.min(1, w / src.w, h / src.h);
  const cw = Math.round(src.w * scale);
  const ch = Math.round(src.h * scale);
  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, cw, ch);
  ctx.drawImage(bmp, src.x, src.y, src.w, src.h, 0, 0, cw, ch);
  bmp.close();
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Couldn't prepare the picture."))), "image/jpeg", 0.85));
}

const dataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(new Error("Couldn't read the picture."));
    r.readAsDataURL(b);
  });

/** Store a shrunk picture under folder ("course/<id>" or "person/<user id>"). Returns what to save: a path or, in the prototype, a data address. */
export async function storeImage(folder: string, blob: Blob): Promise<{ ref?: string; error?: string }> {
  if (!isLive) return { ref: await dataUrl(blob) };
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await db().storage.from("kbu-media").upload(path, blob, { contentType: "image/jpeg" });
  if (error) return { error: error.message.includes("row-level security") ? "You can't change pictures here." : "Couldn't upload the picture. Please try again." };
  return { ref: path };
}

/** Remove an old picture once it's been replaced (best effort; a leftover file does no harm). */
export async function dropImage(ref?: string | null) {
  if (!ref || !isLive || ref.startsWith("data:") || ref.startsWith("http")) return;
  await db().storage.from("kbu-media").remove([ref]);
}

/** The address to show a stored picture. */
export function imageUrl(ref?: string | null): string | null {
  if (!ref) return null;
  if (ref.startsWith("data:") || ref.startsWith("http")) return ref;
  return `${SUPABASE_URL}/storage/v1/object/public/kbu-media/${ref.split("/").map(encodeURIComponent).join("/")}`;
}
