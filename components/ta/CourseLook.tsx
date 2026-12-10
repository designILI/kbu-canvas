"use client";
// Teaching view → "Pictures & team": the course's card picture and landing-page banner, and the photo, name and
// short bio of each person who teaches it. Pictures are shrunk before upload (lib/media.ts).
import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowLeft, CircleCheck, ImagePlus, Trash2, UserRound, Save } from "lucide-react";
import type { Course } from "@/lib/types";
import { saveEdits, useRunEdits } from "@/lib/edits";
import { IMAGE_TYPES, dropImage, imageUrl, storeImage } from "@/lib/media";
import { BANNER, CARD, PHOTO } from "@/lib/pictureShapes";
import ImageCropper from "../ImageCropper";
import { initialsOf, loadTeam, roleLabel, useCourseTeam, type Member } from "@/lib/team";
import { db } from "@/lib/supabase/client";
import { useSession } from "../Session";
import CourseImage from "../CourseImage";
import { Btn, ConfirmButton, Field, inputCls } from "./bits";

const BIO_MAX = 700; // about 5 lines on the Teaching Team page

function PickButton({ label, busy, onFile }: { label: string; busy: boolean; onFile: (f: File) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={IMAGE_TYPES}
        className="sr-only"
        aria-label={label}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) onFile(f);
        }}
      />
      <Btn icon={<ImagePlus className="h-4 w-4" />} onClick={() => input.current?.click()}>
        {busy ? "Uploading…" : label}
      </Btn>
    </>
  );
}

function CoursePicture({ course, kind, onSaved }: { course: Course; kind: "card" | "banner"; onSaved: (m?: string) => void }) {
  const images = useRunEdits(course.id)?.images;
  const current = images?.[kind];
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [picked, setPicked] = useState<File | null>(null);

  async function take(blob: Blob) {
    setPicked(null);
    setBusy(true);
    setErr(null);
    try {
      const { ref, error } = await storeImage(`course/${course.id}`, blob);
      if (error || !ref) throw new Error(error ?? "Couldn't upload the picture.");
      const e = await saveEdits(course.id, (x) => ({ ...x, images: { ...x.images, [kind]: ref } }));
      if (e) throw new Error(e);
      void dropImage(current);
      onSaved("Picture saved");
    } catch (x) {
      setErr((x as Error).message);
    }
    setBusy(false);
  }
  async function remove() {
    const e = await saveEdits(course.id, (x) => {
      const im = { ...x.images };
      delete im[kind];
      return { ...x, images: im };
    });
    if (e) return setErr(e);
    void dropImage(current);
    onSaved("Picture removed");
  }

  return (
    <div className="space-y-3">
      <div>
        <h3 className="font-semibold">{kind === "card" ? "Course card picture" : "Landing page banner"}</h3>
        <p className="text-sm text-heather-700">
          {kind === "card"
            ? "Shown at the top of the course's card on students' dashboards. Any picture works: you choose how it fits."
            : "Shown across the full width of the course's Home page, under the title. Any picture works: you choose how it fits."}
        </p>
      </div>
      {kind === "card" ? (
        <div className="w-64 overflow-hidden rounded-xl bg-white ring-1 ring-heather-100">
          <div className="relative aspect-[5/2]">
            <CourseImage course={course} kind="card" className="h-full w-full" />
            <span className="absolute left-3 top-3 rounded-md bg-white/90 px-2 py-0.5 text-xs font-bold text-aub-950">{course.code}</span>
          </div>
          <p className="p-3 text-sm font-semibold leading-snug">{course.title}</p>
        </div>
      ) : (
        <div className="max-w-xl space-y-2 rounded-xl bg-white p-4 ring-1 ring-heather-100">
          <p className="text-lg font-semibold leading-snug text-aub-950">{course.title}</p>
          <div className="overflow-hidden rounded-lg bg-heather-100">
            <CourseImage course={course} kind="banner" sky="#f6eee4" className="aspect-[3/1] h-auto w-full" />
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <PickButton label={current ? "Change picture" : "Choose a picture"} busy={busy} onFile={setPicked} />
        {current && !busy && (
          <ConfirmButton
            kind="plain"
            icon={<Trash2 className="h-4 w-4" />}
            question="Remove this picture and show the mountains again? Students see the change straight away."
            confirmLabel="Remove picture"
            onConfirm={() => void remove()}
          >
            Use the mountains again
          </ConfirmButton>
        )}
        <span className="text-xs text-heather-600">JPG, PNG or WebP, any shape. You choose how it fits next.</span>
      </div>
      {picked && (
        <ImageCropper
          file={picked}
          shape={kind === "card" ? CARD : BANNER}
          title={kind === "card" ? "Fit the course card picture" : "Fit the banner"}
          onDone={(b) => void take(b)}
          onCancel={() => setPicked(null)}
        />
      )}
      {err && (
        <p role="alert" className="text-sm font-semibold text-due-600">
          {err}
        </p>
      )}
    </div>
  );
}

function Person({ course, m, onSaved }: { course: Course; m: Member; onSaved: (msg?: string) => void }) {
  const [name, setName] = useState(m.name);
  const [bio, setBio] = useState(m.bio);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const photo = imageUrl(m.photo);
  const [picked, setPicked] = useState<File | null>(null);

  async function save(next: { photo?: string | null } = {}) {
    setBusy(true);
    setErr(null);
    const newPhoto = next.photo === undefined ? m.photo : next.photo;
    const { error } = await db().rpc("save_profile", { p_user: m.userId, p_name: name.trim() || null, p_bio: bio, p_photo: newPhoto });
    setBusy(false);
    if (error) {
      setErr(error.message);
      return false;
    }
    if (next.photo !== undefined && m.photo && m.photo !== next.photo) void dropImage(m.photo);
    await loadTeam(course.id);
    onSaved(next.photo === undefined ? "Saved: students see it now" : "Photo saved");
    return true;
  }
  async function takePhoto(blob: Blob) {
    setPicked(null);
    setBusy(true);
    setErr(null);
    try {
      const { ref, error } = await storeImage(`person/${m.userId}`, blob);
      if (error || !ref) throw new Error(error ?? "Couldn't upload the photo.");
      if (!(await save({ photo: ref }))) void dropImage(ref);
    } catch (x) {
      setErr((x as Error).message);
      setBusy(false);
    }
  }

  return (
    <li className="rounded-xl bg-white p-4 ring-1 ring-heather-100">
      {picked && <ImageCropper file={picked} shape={PHOTO} title={`Fit ${m.name ? m.name + "'s" : "the"} photo`} onDone={(b) => void takePhoto(b)} onCancel={() => setPicked(null)} />}
      <div className="flex flex-wrap items-start gap-4">
        <div className="flex flex-col items-center gap-2">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt={m.name} className="h-24 w-24 rounded-full object-cover ring-2 ring-heather-100" />
          ) : (
            <span className="grid h-24 w-24 place-items-center rounded-full bg-heather-100 font-display text-2xl font-semibold text-heather-700">{initialsOf(m.name)}</span>
          )}
          {m.canEdit && (
            <div className="flex flex-col items-center gap-1">
              <PickButton label={photo ? "Change photo" : "Add a photo"} busy={busy} onFile={setPicked} />
              {photo && !busy && (
                <button type="button" className="text-xs font-semibold text-heather-600 underline" onClick={() => void save({ photo: null })}>
                  Remove photo
                </button>
              )}
            </div>
          )}
        </div>
        <form
          className="min-w-[16rem] flex-1 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <p className="text-xs font-bold uppercase tracking-wider text-rose-600">{roleLabel(m.role)}</p>
          {m.canEdit ? (
            <>
              <Field label="Name, as students see it">
                <input className={inputCls} value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
              </Field>
              <Field label="Short bio" hint={`${bio.length} / ${BIO_MAX} · about 4–5 lines. Who they are, what they bring, how students can reach them.`}>
                <textarea className={inputCls} rows={5} value={bio} maxLength={BIO_MAX} onChange={(e) => setBio(e.target.value)} placeholder="e.g. Taught in Gangtok schools for 12 years; now coaches new teachers. Ask me about…" />
              </Field>
              <Btn type="submit" icon={<Save className="h-4 w-4" />}>
                {busy ? "Saving…" : "Save"}
              </Btn>
            </>
          ) : (
            <>
              <p className="font-semibold">{m.name}</p>
              <p className="whitespace-pre-line text-sm text-heather-700">{m.bio || "No bio yet."}</p>
            </>
          )}
          {err && (
            <p role="alert" className="text-sm font-semibold text-due-600">
              {err}
            </p>
          )}
        </form>
      </div>
    </li>
  );
}

export default function CourseLook({ course, onSaved }: { course: Course; onSaved: (m?: string) => void }) {
  const { live, admin } = useSession();
  const team = useCourseTeam(course.id);
  return (
    <div className="space-y-6">
      <section className="space-y-6 rounded-xl bg-cream-50 p-5 ring-1 ring-heather-100">
        <h2 className="text-xl font-semibold">Course pictures</h2>
        <div className="grid gap-8 lg:grid-cols-2">
          <CoursePicture course={course} kind="card" onSaved={onSaved} />
          <CoursePicture course={course} kind="banner" onSaved={onSaved} />
        </div>
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <UserRound className="h-5 w-5 text-rose-500" /> Teaching team
          </h2>
          <p className="text-sm text-heather-700">
            Photo, name and a short bio for each person, shown on the course Home and Teaching Team pages. A person&apos;s photo and bio are the same in every
            course they teach. You can change your own and those of anyone you teach this course with.
          </p>
        </div>
        {!live ? (
          <p className="rounded-lg bg-heather-50 p-4 text-sm text-heather-700">Photos and bios are saved for each person on the live site, once people sign in.</p>
        ) : team === null ? (
          <p className="text-sm text-heather-600">Loading…</p>
        ) : team.length === 0 ? (
          <p className="rounded-lg bg-heather-50 p-4 text-sm text-heather-700">
            No one is assigned to teach this course yet.{" "}
            {admin ? (
              <>
                Add the Instructor and TAs on{" "}
                <Link href="/admin/people" className="font-semibold underline">
                  People
                </Link>
                .
              </>
            ) : (
              "The Admin adds the Instructor and TAs."
            )}
          </p>
        ) : (
          <ul className="space-y-3">
            {team.map((m) => (
              <Person key={m.userId + m.photo + m.bio} course={course} m={m} onSaved={onSaved} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/** The teaching page of a course whose outline isn't added yet: only pictures and team. */
export function LookOnly({ course, batch }: { course: Course; batch: string }) {
  const [flash, setFlash] = useState<string | null>(null);
  const saved = (msg = "Saved") => {
    setFlash(msg);
    window.setTimeout(() => setFlash(null), 2500);
  };
  return (
    <div className="mx-auto max-w-6xl space-y-5 px-6 py-6 lg:px-8">
      <Link href="/ta" className="inline-flex items-center gap-1 text-sm font-semibold text-heather-700 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Your courses
      </Link>
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-heather-600">
          {course.code} · {batch} · {course.termLabel} · outline not added yet
        </p>
        <h1 className="text-3xl font-semibold">{course.title}</h1>
        <p className="mt-1 text-sm text-heather-700">Sessions, assignments and grading appear here once the outline is added.</p>
      </div>
      {flash && (
        <p role="status" className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ok-600 px-4 py-2 text-sm font-semibold text-white shadow-lg">
          <CircleCheck className="mr-1.5 inline h-4 w-4" />
          {flash}
        </p>
      )}
      <CourseLook course={course} onSaved={saved} />
    </div>
  );
}
