"use client";
// Plays a Panopto / YouTube / Vimeo / Google Drive video inside the page (lib/video.ts).
import { useEffect, useState, type ReactNode } from "react";
import { ExternalLink, PlayCircle, X } from "lucide-react";
import { videoEmbed } from "@/lib/video";

export function VideoFrame({ link, title }: { link: string; title: string }) {
  const v = videoEmbed(link);
  if (!v) return null;
  return (
    <iframe
      src={v.src}
      title={title}
      className="aspect-video w-full rounded-lg bg-aub-950"
      allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );
}

/** A "Watch" button that opens the video in a window over the page. */
export function WatchButton({ link, title, className, children }: { link: string; title: string; className?: string; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const v = videoEmbed(link);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  if (!v) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {children ?? (
          <>
            <PlayCircle className="h-4 w-4" /> Watch
          </>
        )}
      </button>
      {open && (
        <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-50 grid place-items-center bg-aub-950/80 p-4" onClick={() => setOpen(false)}>
          <div className="w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between gap-3 text-white">
              <p className="truncate font-semibold">{title}</p>
              <div className="flex shrink-0 items-center gap-1">
                <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm hover:bg-white/10">
                  <ExternalLink className="h-4 w-4" /> Open in {v.host}
                </a>
                <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-1.5 hover:bg-white/10" aria-label="Close">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <VideoFrame link={link} title={title} />
          </div>
        </div>
      )}
    </>
  );
}
