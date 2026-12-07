"use client";
// The crop window that opens after someone chooses a picture. The frame has exactly the shape the picture will
// have on the page (lib/pictureShapes.ts), so what you see here is what students see.
//  - "Fill the space": drag to move the picture, use the slider to zoom. Good for wide pictures.
//  - "Show the whole picture": nothing is cut off; the empty sides are filled with a soft, blurred copy of the
//    same picture. Good for tall (portrait) pictures and logos.
// The result is a JPEG made on the device, at the size the page needs.
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { Check, Expand, Minus, Move, Plus, Shrink, X } from "lucide-react";
import type { PictureShape } from "@/lib/pictureShapes";

type Mode = "fill" | "fit";
const W = 1000; // the frame's own units; the frame is drawn at any size on screen

export default function ImageCropper({
  file,
  shape,
  title,
  onDone,
  onCancel,
}: {
  file: File;
  shape: PictureShape;
  title: string;
  onDone: (b: Blob) => void;
  onCancel: () => void;
}) {
  const H = W / shape.aspect;
  const [url] = useState(() => URL.createObjectURL(file));
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("fill");
  const [zoom, setZoom] = useState(1);
  // The point of the picture (0–1 across, 0–1 down) that sits at the frame's centre.
  const [centre, setCentre] = useState({ cx: 0.5, cy: 0.5 });
  const [busy, setBusy] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  useEffect(() => {
    const i = new Image();
    i.onload = () => {
      setImg(i);
      // A portrait (tall) picture in a wide frame starts as "whole picture", so nobody's head is cut off by surprise.
      const tall = shape.aspect > 1 && i.naturalHeight > i.naturalWidth * 1.05;
      setMode(tall ? "fit" : "fill");
    };
    i.onerror = () => setErr("This picture couldn't be read. Try a JPG or PNG.");
    i.src = url;
  }, [url, shape.aspect]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", key);
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = before;
    };
  }, [onCancel]);

  // Size of the picture in frame units, for the current mode and zoom.
  const iw = img?.naturalWidth ?? 1;
  const ih = img?.naturalHeight ?? 1;
  const base = mode === "fill" ? Math.max(W / iw, H / ih) : Math.min(W / iw, H / ih);
  const scale = base * (mode === "fill" ? zoom : 1);
  const dw = iw * scale;
  const dh = ih * scale;

  const clamp = (x: number, y: number) =>
    mode === "fill"
      ? { x: Math.min(0, Math.max(W - dw, x)), y: Math.min(0, Math.max(H - dh, y)) }
      : { x: (W - dw) / 2, y: (H - dh) / 2 };

  // Where the picture's top-left corner sits in the frame (frame units), kept inside the frame.
  const shown = clamp(W / 2 - centre.cx * dw, H / 2 - centre.cy * dh);

  function down(e: RPointerEvent<HTMLDivElement>) {
    if (mode !== "fill") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, x: shown.x, y: shown.y };
  }
  function move(e: RPointerEvent<HTMLDivElement>) {
    const d = drag.current;
    const r = frame.current?.getBoundingClientRect();
    if (!d || !r) return;
    const k = W / r.width;
    const next = clamp(d.x + (e.clientX - d.px) * k, d.y + (e.clientY - d.py) * k);
    setCentre({ cx: (W / 2 - next.x) / dw, cy: (H / 2 - next.y) / dh });
  }
  function up() {
    drag.current = null;
  }

  async function done() {
    if (!img) return;
    setBusy(true);
    const ow = shape.width;
    const oh = Math.round(ow / shape.aspect);
    const k = ow / W;
    const c = document.createElement("canvas");
    c.width = ow;
    c.height = oh;
    const ctx = c.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    if (mode === "fit") {
      // Soft background: the same picture, made tiny then stretched (a blur that works in every browser), a bit darker.
      const t = document.createElement("canvas");
      t.width = 24;
      t.height = Math.max(1, Math.round(24 / shape.aspect));
      const tc = t.getContext("2d")!;
      const cover = Math.max(t.width / iw, t.height / ih);
      tc.drawImage(img, (t.width - iw * cover) / 2, (t.height - ih * cover) / 2, iw * cover, ih * cover);
      ctx.drawImage(t, 0, 0, ow, oh);
      ctx.fillStyle = "rgba(30,14,42,0.25)";
      ctx.fillRect(0, 0, ow, oh);
    } else {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, ow, oh);
    }
    ctx.drawImage(img, shown.x * k, shown.y * k, dw * k, dh * k);
    c.toBlob(
      (b) => {
        setBusy(false);
        if (b) onDone(b);
        else setErr("Couldn't prepare the picture.");
      },
      "image/jpeg",
      0.86,
    );
  }

  const pct = (v: number, of: number) => `${(v / of) * 100}%`;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-aub-950/60 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="crop-title" className="w-full max-w-2xl rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="crop-title" className="text-xl font-semibold text-aub-950">
              {title}
            </h2>
            <p className="mt-1 text-sm text-heather-700">
              {mode === "fill" ? "Drag the picture to choose what shows. Use the slider to zoom." : "The whole picture shows; the sides are filled softly."}
            </p>
          </div>
          <button type="button" onClick={onCancel} aria-label="Cancel" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-heather-700 hover:bg-heather-50">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* The frame, the same shape as on the page */}
        <div className={`mx-auto mt-5 ${shape.aspect === 1 ? "max-w-xs" : ""}`}>
          <div
            ref={frame}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            className={`relative w-full touch-none select-none overflow-hidden bg-heather-100 ${shape.round ? "rounded-full" : "rounded-xl"} ${
              mode === "fill" ? "cursor-grab active:cursor-grabbing" : ""
            }`}
            style={{ aspectRatio: `${shape.aspect}` }}
          >
            {img && mode === "fit" && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={url} alt="" draggable={false} className="absolute inset-0 h-full w-full scale-110 object-cover blur-xl brightness-75" />
            )}
            {img && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={url}
                alt="Your picture"
                draggable={false}
                className="absolute max-w-none"
                style={{ left: pct(shown.x, W), top: pct(shown.y, H), width: pct(dw, W), height: pct(dh, H) }}
              />
            )}
            {!img && !err && <p className="absolute inset-0 grid place-items-center text-sm text-heather-600">Opening the picture…</p>}
            {mode === "fill" && img && (
              <span className="pointer-events-none absolute bottom-2 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full bg-aub-950/70 px-2.5 py-1 text-xs font-semibold text-white">
                <Move className="h-3.5 w-3.5" /> Drag to move
              </span>
            )}
          </div>
          {!shape.round && <p className="mt-2 text-center text-xs text-heather-500">{shape.where}</p>}
        </div>

        {/* Controls */}
        <div className="mt-5 space-y-4">
          {shape.aspect !== 1 && (
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="How the picture fits">
              {(
                [
                  ["fill", "Fill the space", <Expand key="i" className="h-4 w-4" />],
                  ["fit", "Show the whole picture", <Shrink key="i" className="h-4 w-4" />],
                ] as const
              ).map(([m, label, icon]) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={mode === m}
                  onClick={() => {
                    setCentre({ cx: 0.5, cy: 0.5 });
                    setZoom(1);
                    setMode(m);
                  }}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold ring-1 ${
                    mode === m ? "bg-aub-950 text-white ring-aub-950" : "bg-white text-heather-700 ring-heather-200 hover:bg-heather-50"
                  }`}
                >
                  {icon} {label}
                </button>
              ))}
            </div>
          )}
          {mode === "fill" && (
            <label className="flex items-center gap-3 text-sm font-semibold text-heather-700">
              <Minus className="h-4 w-4 shrink-0" />
              <span className="sr-only">Zoom</span>
              <input
                type="range"
                min={1}
                max={4}
                step={0.01}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-rose-500"
              />
              <Plus className="h-4 w-4 shrink-0" />
            </label>
          )}
          {err && (
            <p role="alert" className="text-sm font-semibold text-due-600">
              {err}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onCancel} className="rounded-lg px-4 py-2.5 text-sm font-semibold text-heather-700 hover:bg-heather-50">
              Cancel
            </button>
            <button
              type="button"
              disabled={!img || busy}
              onClick={() => void done()}
              className="inline-flex items-center gap-2 rounded-lg bg-aub-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-aub-800 disabled:opacity-50"
            >
              <Check className="h-4 w-4" /> {busy ? "Saving…" : "Use this picture"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
