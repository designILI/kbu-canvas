"use client";
// Dashboard: "Add a photo so your classmates and teachers know you", until the person has a profile photo or taps
// Not now. Not now is remembered with the account (profiles.tours_seen gets 'photo', 0010), so it stays away on
// every device. Prototype: on this device. `inline`: a slim line inside the onboarding box (dashboard), so the top
// of the page has one box less.
import Link from "next/link";
import { useEffect, useState } from "react";
import { Camera, X } from "lucide-react";
import { db } from "@/lib/supabase/client";
import { loadMyProfile } from "@/lib/profile";
import { useSession } from "./Session";

const KEY = "kbu.canvas.photoPrompt.v1";

export default function PhotoPrompt({ inline = false }: { inline?: boolean }) {
  const { live, userId, preview } = useSession();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (preview) return;
    if (!live || !userId) {
      let closed = false;
      try {
        closed = localStorage.getItem(KEY) === "closed";
      } catch {
        /* blocked */
      }
      if (!closed) void loadMyProfile(null).then((p) => setShow(!("error" in p) && !p.photo));
      return;
    }
    void db()
      .from("profiles")
      .select("photo_path, tours_seen")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error || !data) return;
        setShow(!data.photo_path && !((data.tours_seen as string[] | null) ?? []).includes("photo"));
      });
  }, [live, userId, preview]);

  if (!show) return null;
  const notNow = () => {
    setShow(false);
    if (live && userId) void db().rpc("mark_tour_seen", { p_tour: "photo" });
    else
      try {
        localStorage.setItem(KEY, "closed");
      } catch {
        /* blocked */
      }
  };

  if (inline)
    return (
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-heather-100 pt-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-rose-50 text-rose-500 ring-1 ring-rose-200">
          <Camera className="h-4 w-4" />
        </span>
        <p className="min-w-0 flex-1 basis-48 text-sm text-aub-950">
          <span className="font-semibold">Add a photo</span>
          <span className="text-heather-700"> so your classmates and teachers know you.</span>
        </p>
        <div className="flex shrink-0 items-center gap-1">
          <Link href="/account" className="rounded-lg px-3 py-1.5 text-sm font-semibold text-aub-950 ring-1 ring-heather-200 hover:bg-heather-50">
            Add a photo
          </Link>
          <button type="button" onClick={notNow} className="rounded-lg px-3 py-1.5 text-sm font-semibold text-heather-700 hover:bg-heather-50">
            Not now
          </button>
        </div>
      </div>
    );

  return (
    <section className="relative flex flex-col gap-3 rounded-2xl bg-rose-50 p-5 ring-1 ring-rose-100 sm:flex-row sm:items-center">
      <span className="hidden h-14 w-14 shrink-0 place-items-center rounded-full bg-white text-rose-500 ring-2 ring-rose-200 sm:grid">
        <Camera className="h-6 w-6" />
      </span>
      <div className="min-w-0 flex-1 pr-8 sm:pr-0">
        <h2 className="text-lg font-semibold text-aub-950">Add a photo so your classmates and teachers know you</h2>
        <p className="mt-0.5 text-sm text-heather-700">It takes a minute. You can also add a few lines about yourself and choose who sees what.</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Link href="/account" className="inline-flex items-center gap-2 rounded-lg bg-aub-950 px-4 py-2 text-sm font-semibold text-white hover:bg-aub-800">
          <Camera className="h-4 w-4" /> Add a photo
        </Link>
        <button type="button" onClick={notNow} className="rounded-lg px-3 py-2 text-sm font-semibold text-heather-700 hover:bg-white">
          Not now
        </button>
      </div>
      <button type="button" onClick={notNow} aria-label="Close" className="absolute right-3 top-3 rounded-lg p-1.5 text-heather-500 hover:bg-white sm:hidden">
        <X className="h-4 w-4" />
      </button>
    </section>
  );
}
