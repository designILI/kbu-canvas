"use client";
// Profiles: Account → My profile (everyone fills in their own), a person's profile card, and a course's People page.
// Name, photo and About me are seen by the people in your courses; every other detail is optional and has its own
// "Who sees this" choice (lib/profile.ts, database 0011).
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Briefcase,
  Camera,
  Check,
  Eye,
  GraduationCap,
  Languages,
  Link2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  UserRound,
  Users,
} from "lucide-react";
import type { Course } from "@/lib/types";
import {
  SECTIONS,
  VIS_LABEL,
  defaultVis,
  loadCard,
  loadCoursePeople,
  loadMyProfile,
  saveMyProfile,
  type Card as PersonCard,
  type CoursePerson,
  type DetailKey,
  type MyProfile,
  type Visibility,
} from "@/lib/profile";
import { dropImage, IMAGE_TYPES, imageUrl, storeImage } from "@/lib/media";
import { PHOTO } from "@/lib/pictureShapes";
import { initialsOf, shownTeam, useCourseTeam } from "@/lib/team";
import { teamFor } from "@/lib/mock/courseContent";
import { useRun } from "@/lib/edits";
import ImageCropper from "./ImageCropper";
import CourseShell from "./CourseShell";
import { Card } from "./ui";
import { useSession } from "./Session";

const inputCls =
  "w-full rounded-lg border border-heather-200 bg-white px-3 py-2 text-base text-aub-950 placeholder:text-heather-500 sm:text-sm focus:border-heather-500 focus:outline-none focus:ring-2 focus:ring-rose-200";

export function Avatar({ name, photo, size = "md" }: { name: string; photo: string | null; size?: "sm" | "md" | "lg" | "xl" }) {
  const s = { sm: "h-9 w-9 text-xs", md: "h-12 w-12 text-sm", lg: "h-20 w-20 text-2xl", xl: "h-28 w-28 text-3xl" }[size];
  const url = imageUrl(photo);
  // eslint-disable-next-line @next/next/no-img-element
  if (url) return <img src={url} alt={name} className={`shrink-0 rounded-full object-cover ring-2 ring-white ${s}`} />;
  return <span className={`grid shrink-0 place-items-center rounded-full bg-heather-100 font-display font-semibold text-heather-700 ring-2 ring-white ${s}`}>{initialsOf(name)}</span>;
}

const ICON: Record<string, ReactNode> = {
  role_title: <Briefcase className="h-4 w-4" />,
  workplace: <GraduationCap className="h-4 w-4" />,
  location: <MapPin className="h-4 w-4" />,
  years_in_education: <Sparkles className="h-4 w-4" />,
  interests: <Sparkles className="h-4 w-4" />,
  languages: <Languages className="h-4 w-4" />,
  hopes: <Sparkles className="h-4 w-4" />,
  phone: <Phone className="h-4 w-4" />,
  link: <Link2 className="h-4 w-4" />,
  email: <Mail className="h-4 w-4" />,
};

/* ---------------- Who sees this ---------------- */

function VisPicker({ value, onChange, label }: { value: Visibility; onChange: (v: Visibility) => void; label: string }) {
  return (
    <label className="inline-flex items-center gap-1.5 text-xs text-heather-700">
      {value === "me" ? <Lock className="h-3.5 w-3.5" /> : value === "teachers" ? <GraduationCap className="h-3.5 w-3.5" /> : <Users className="h-3.5 w-3.5" />}
      <span className="sr-only">Who sees {label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as Visibility)}
        className="rounded-md border border-heather-200 bg-white py-1 pl-2 pr-7 text-xs font-semibold text-aub-950 focus:outline-none focus:ring-2 focus:ring-rose-200"
      >
        {(Object.keys(VIS_LABEL) as Visibility[]).map((v) => (
          <option key={v} value={v}>
            {VIS_LABEL[v]}
          </option>
        ))}
      </select>
    </label>
  );
}

/* ---------------- Account → My profile ---------------- */

export function MyProfilePage() {
  const { live, userId } = useSession();
  const [p, setP] = useState<MyProfile | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<File | null>(null);
  const [previewAs, setPreviewAs] = useState<"everyone" | "teachers" | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  // The profile as last saved: to know what isn't saved yet, and to save a photo on its own.
  const [saved, setSaved] = useState<MyProfile | null>(null);
  const [fieldErr, setFieldErr] = useState<{ key: string; text: string } | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [photoMsg, setPhotoMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    void loadMyProfile(live ? userId : null).then((r) => {
      if ("error" in r) return setLoadErr(r.error);
      setP(r);
      setSaved(r);
    });
  }, [live, userId]);

  const dirty = !!p && !!saved && JSON.stringify(p) !== JSON.stringify(saved);
  // Changes not saved: warn before closing the tab, and before following a link inside KBU Canvas.
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.origin !== location.origin) return;
      if (!window.confirm("Your profile has changes that aren't saved. Leave without saving?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  const filled = useMemo(() => {
    if (!p) return 0;
    const all = [p.photo, p.bio, ...SECTIONS.flatMap((s) => s.fields.filter((f) => f.key !== "email").map((f) => p.details[f.key as DetailKey]))];
    return Math.round((all.filter((x) => x && String(x).trim()).length / all.length) * 100);
  }, [p]);

  if (loadErr) return <p className="rounded-xl bg-white p-6 text-sm text-due-600 ring-1 ring-heather-100">{loadErr}</p>;
  if (!p) return <p className="p-6 text-sm text-heather-600">Opening your profile…</p>;

  const vis = (k: DetailKey | "email") => p.visibility[k] ?? defaultVis(k);
  const set = (x: Partial<MyProfile>) => {
    setMsg(null);
    setFieldErr(null);
    setP({ ...p, ...x });
  };
  const setDetail = (k: DetailKey, v: string) => set({ details: { ...p.details, [k]: v } });
  const setVis = (k: DetailKey | "email", v: Visibility) => set({ visibility: { ...p.visibility, [k]: v } });

  async function save() {
    setBusy(true);
    const err = await saveMyProfile(live ? userId : null, p!);
    setBusy(false);
    if (err) {
      // Show the problem under its field, and take the person there.
      const key = errorField(err);
      setFieldErr({ key, text: err });
      setMsg({ ok: false, text: "Not saved yet: please fix the field marked in red." });
      requestAnimationFrame(() => {
        const box = document.getElementById(`field-${key}`);
        box?.scrollIntoView({ behavior: "smooth", block: "center" });
        box?.querySelector<HTMLElement>("input, textarea")?.focus({ preventScroll: true });
      });
      return false;
    }
    setSaved(p);
    setMsg({ ok: true, text: "Saved. Each detail is seen only by the people you chose." });
    return true;
  }
  // The photo saves on its own (with what was last saved), so a half-typed field elsewhere can't block it.
  async function savePhoto(photo: string | null, done: string) {
    const base = saved ?? p!;
    const err = await saveMyProfile(live ? userId : null, { ...base, photo });
    if (err) return err;
    setSaved({ ...base, photo });
    setP((cur) => (cur ? { ...cur, photo } : cur));
    setPhotoMsg({ ok: true, text: done });
    return null;
  }
  async function takePhoto(blob: Blob) {
    setPicked(null);
    setBusy(true);
    setPhotoMsg({ ok: true, text: "Uploading your photo…" });
    const { ref, error } = await storeImage(`person/${live && userId ? userId : "me"}`, blob);
    if (error || !ref) {
      setBusy(false);
      return setPhotoMsg({ ok: false, text: error ?? "Couldn't upload the photo. Check your connection and try again." });
    }
    const old = (saved ?? p!).photo;
    const err = await savePhoto(ref, "Photo saved.");
    setBusy(false);
    if (err) {
      void dropImage(ref);
      return setPhotoMsg({ ok: false, text: `Photo not saved: ${err}` });
    }
    void dropImage(old);
  }
  async function removePhoto() {
    setConfirmRemove(false);
    setBusy(true);
    const old = (saved ?? p!).photo;
    const err = await savePhoto(null, "Photo removed. People see your initials instead.");
    setBusy(false);
    if (err) return setPhotoMsg({ ok: false, text: `Photo not removed: ${err}` });
    void dropImage(old);
  }

  return (
    <div className="space-y-6">
      {picked && <ImageCropper file={picked} shape={PHOTO} title="Fit your photo" onDone={(b) => void takePhoto(b)} onCancel={() => setPicked(null)} />}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">My profile</h1>
          <p className="mt-1 max-w-xl text-sm text-heather-700">
            Help your classmates and teachers get to know you. Everything except your name is optional, and you choose who sees each detail.
          </p>
        </div>
        <div className="flex gap-2" role="group" aria-label="Preview">
          <button
            type="button"
            onClick={() => setPreviewAs(previewAs === "everyone" ? null : "everyone")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold ring-1 ${previewAs === "everyone" ? "bg-aub-950 text-white ring-aub-950" : "bg-white text-heather-700 ring-heather-200 hover:bg-heather-50"}`}
          >
            <Eye className="h-4 w-4" /> As a classmate
          </button>
          <button
            type="button"
            onClick={() => setPreviewAs(previewAs === "teachers" ? null : "teachers")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold ring-1 ${previewAs === "teachers" ? "bg-aub-950 text-white ring-aub-950" : "bg-white text-heather-700 ring-heather-200 hover:bg-heather-50"}`}
          >
            <Eye className="h-4 w-4" /> As a teacher
          </button>
        </div>
      </div>

      {previewAs && (
        <div>
          <p className="mb-2 text-sm font-semibold text-heather-700">
            This is what {previewAs === "everyone" ? "a classmate" : "your teaching team"} sees:
          </p>
          <CardView card={previewCard(p, previewAs)} />
        </div>
      )}

      <div>
        <p className="mb-1 text-xs font-semibold text-heather-700">Your profile is {filled}% filled in</p>
        <div className="h-2 overflow-hidden rounded-full bg-heather-100" aria-hidden>
          <div className="h-full rounded-full bg-rose-400 transition-all" style={{ width: `${filled}%` }} />
        </div>
      </div>

      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        {/* About you */}
        <Card className="p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <UserRound className="h-5 w-5 text-rose-500" /> About you
          </h2>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-heather-600">
            <Users className="h-3.5 w-3.5" /> Your name, photo and About me are seen by the people in your courses.
          </p>
          <div className="mt-4 flex flex-col gap-5 sm:flex-row">
            <div className="flex flex-col items-center gap-2">
              <Avatar name={p.name || "?"} photo={p.photo} size="xl" />
              <input
                ref={fileInput}
                type="file"
                accept={IMAGE_TYPES}
                className="sr-only"
                aria-label="Choose a photo"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) setPicked(f);
                }}
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => fileInput.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-aub-950 ring-1 ring-heather-200 hover:bg-heather-50 disabled:opacity-50"
              >
                <Camera className="h-4 w-4" /> {p.photo ? "Change photo" : "Add a photo"}
              </button>
              {p.photo && !confirmRemove && (
                <button type="button" disabled={busy} onClick={() => setConfirmRemove(true)} className="min-h-11 px-2 text-sm font-semibold text-heather-700 underline">
                  Remove photo
                </button>
              )}
              {confirmRemove && (
                <div role="alertdialog" aria-label="Remove your photo?" className="w-56 rounded-xl bg-peach-100 p-3 text-center text-sm text-aub-950">
                  <p>Remove your photo? People will see your initials instead.</p>
                  <div className="mt-2 flex justify-center gap-2">
                    <button type="button" onClick={() => void removePhoto()} className="rounded-lg bg-aub-950 px-3 py-2 font-semibold text-white hover:bg-aub-800">
                      Remove
                    </button>
                    <button type="button" onClick={() => setConfirmRemove(false)} className="rounded-lg px-3 py-2 font-semibold text-heather-700 hover:bg-white">
                      Cancel
                    </button>
                  </div>
                </div>
              )}
              {photoMsg && (
                <p role="status" className={`max-w-56 text-center text-xs font-semibold ${photoMsg.ok ? "text-ok-700" : "text-due-600"}`}>
                  {photoMsg.text}
                </p>
              )}
              <p className="max-w-56 text-center text-xs text-heather-700">Your photo saves straight away.</p>
            </div>
            <div className="min-w-0 flex-1 space-y-4">
              <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
                <TextField label="Your name" required fieldKey="name" error={fieldErr?.key === "name" ? fieldErr.text : undefined}>
                  <input className={inputCls} value={p.name} maxLength={120} onChange={(e) => set({ name: e.target.value })} />
                </TextField>
                <TextField label="Pronouns" hint="Optional, e.g. she/her" vis={<VisPicker label="pronouns" value={vis("pronouns")} onChange={(v) => setVis("pronouns", v)} />}>
                  <input className={inputCls} value={p.pronouns} maxLength={40} onChange={(e) => set({ pronouns: e.target.value })} />
                </TextField>
              </div>
              <TextField
                label="About me"
                hint={`${p.bio.length}/700 · A few lines: who you are, what you do, something you enjoy`}
                fieldKey="bio"
                error={fieldErr?.key === "bio" ? fieldErr.text : undefined}
              >
                <textarea className={`${inputCls} min-h-28`} value={p.bio} maxLength={700} onChange={(e) => set({ bio: e.target.value })} />
              </TextField>
            </div>
          </div>
        </Card>

        {SECTIONS.map((s) => (
          <Card key={s.title} className="p-5 sm:p-6">
            <h2 className="text-lg font-semibold">{s.title}</h2>
            <p className="mt-1 text-xs text-heather-600">Optional. Choose who sees each one.</p>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              {s.fields.map((f) => (
                <div key={f.key} className={f.long ? "sm:col-span-2" : ""}>
                  <TextField
                    label={f.label}
                    hint={f.hint}
                    fieldKey={f.key}
                    error={fieldErr?.key === f.key ? fieldErr.text : undefined}
                    vis={<VisPicker label={f.label} value={vis(f.key)} onChange={(v) => setVis(f.key, v)} />}
                  >
                    {f.key === "email" ? (
                      <p className="rounded-lg bg-heather-50 px-3 py-2 text-sm text-aub-950">{p.email || "—"}</p>
                    ) : f.long ? (
                      <textarea
                        className={`${inputCls} min-h-20`}
                        value={p.details[f.key as DetailKey] ?? ""}
                        maxLength={f.max}
                        onChange={(e) => setDetail(f.key as DetailKey, e.target.value)}
                      />
                    ) : (
                      <input
                        className={inputCls}
                        type={f.kind === "number" ? "number" : f.kind === "tel" ? "tel" : f.kind === "url" ? "url" : "text"}
                        min={f.kind === "number" ? 0 : undefined}
                        max={f.kind === "number" ? 60 : undefined}
                        inputMode={f.kind === "number" ? "numeric" : undefined}
                        value={p.details[f.key as DetailKey] ?? ""}
                        maxLength={f.max}
                        placeholder={f.kind === "url" ? "https://" : undefined}
                        onChange={(e) => setDetail(f.key as DetailKey, e.target.value)}
                      />
                    )}
                  </TextField>
                </div>
              ))}
            </div>
          </Card>
        ))}

        {/* Only when something changed (or to show what happened), so it doesn't sit over the page. Room on the right for the phone's Feedback button. */}
        <div
          className={`sticky bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-2xl bg-white/95 p-3 pr-16 shadow-lg ring-1 ring-heather-100 backdrop-blur md:pr-3 ${
            dirty || msg ? "" : "hidden"
          }`}
        >
          <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-aub-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-aub-800 disabled:opacity-50">
            <Check className="h-4 w-4" /> {busy ? "Saving…" : "Save profile"}
          </button>
          {dirty && !msg && <p className="text-sm text-heather-700">You have changes that aren&apos;t saved yet.</p>}
          {msg && (
            <p role="status" className={`text-sm font-semibold ${msg.ok ? "text-ok-700" : "text-due-600"}`}>
              {msg.text}
              {msg.ok && (
                <button type="button" onClick={() => setPreviewAs("everyone")} className="ml-2 font-semibold text-aub-950 underline">
                  See what a classmate sees
                </button>
              )}
            </p>
          )}
          {!live && <p className="text-xs text-heather-600">Prototype: saved on this device only.</p>}
        </div>
      </form>
    </div>
  );
}

/** Which field a save error is about (the messages come from saveMyProfile). */
function errorField(err: string): string {
  if (err.startsWith("Please enter your name")) return "name";
  if (err.includes("About me")) return "bio";
  if (err.startsWith("Years in education")) return "years_in_education";
  if (err.startsWith("Phone") || err.includes("the phone")) return "phone";
  if (err.includes("link")) return "link";
  return "name";
}

function TextField({
  label,
  hint,
  vis,
  required,
  fieldKey,
  error,
  children,
}: {
  label: string;
  hint?: string;
  vis?: ReactNode;
  required?: boolean;
  fieldKey?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div id={fieldKey ? `field-${fieldKey}` : undefined} className={`scroll-mt-24 ${error ? "rounded-lg ring-2 ring-due-600/40 ring-offset-4" : ""}`}>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-heather-600">
          {label}
          {required && <span className="text-due-600"> *</span>}
        </span>
        {vis}
      </div>
      {children}
      {error && (
        <span role="alert" className="mt-1 block text-sm font-semibold text-due-600">
          {error}
        </span>
      )}
      {hint && <span className="mt-1 block text-xs text-heather-600">{hint}</span>}
    </div>
  );
}

/** What a classmate or a teacher would see, worked out from the form (the database applies the same rule). */
function previewCard(p: MyProfile, as: "everyone" | "teachers"): PersonCard {
  const details: PersonCard["details"] = {};
  const allowed = (k: DetailKey | "email") => {
    const v = p.visibility[k] ?? defaultVis(k);
    return v === "everyone" || (v === "teachers" && as === "teachers");
  };
  if (p.pronouns.trim() && allowed("pronouns")) details.pronouns = p.pronouns.trim();
  for (const s of SECTIONS)
    for (const f of s.fields) {
      const v = f.key === "email" ? p.email : p.details[f.key as DetailKey];
      if (v && String(v).trim() && allowed(f.key)) details[f.key] = String(v).trim();
    }
  return { id: "preview", name: p.name, photo: p.photo, bio: p.bio, isMe: false, roles: [], details };
}

/* ---------------- A person's profile ---------------- */

export function CardView({ card }: { card: PersonCard }) {
  const d = card.details;
  const work = [d.role_title, d.workplace].filter(Boolean).join(" · ");
  const facts = (["location", "years_in_education", "languages"] as const).filter((k) => d[k]);
  const contact = (["phone", "email", "link"] as const).filter((k) => d[k]);
  return (
    <Card className="overflow-hidden">
      <div className="h-16 bg-gradient-to-r from-heather-100 via-rose-50 to-cream-100" />
      <div className="-mt-10 px-5 pb-5 sm:px-6">
        <Avatar name={card.name} photo={card.photo} size="lg" />
        <h2 className="mt-3 text-2xl font-semibold text-aub-950">
          {card.name} {d.pronouns && <span className="text-base font-normal text-heather-600">({d.pronouns})</span>}
        </h2>
        {work && <p className="mt-0.5 text-sm font-semibold text-aub-900">{work}</p>}
        {card.roles.length > 0 && (
          <p className="mt-1 flex flex-wrap gap-1.5">
            {card.roles.map((r) => (
              <span key={r} className="rounded-full bg-heather-50 px-2.5 py-0.5 text-xs font-semibold text-heather-700">
                {r}
              </span>
            ))}
          </p>
        )}
        {card.bio && <p className="mt-4 whitespace-pre-line text-sm text-aub-900">{card.bio}</p>}
        {facts.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-heather-700">
            {facts.map((k) => (
              <li key={k} className="inline-flex items-center gap-1.5">
                <span className="text-rose-500">{ICON[k]}</span>
                {k === "years_in_education" ? `${d[k]} years in education` : d[k]}
              </li>
            ))}
          </ul>
        )}
        {d.interests && <Block title="Subjects and interests">{d.interests}</Block>}
        {d.hopes && <Block title="Hopes to learn and share in MEL">{d.hopes}</Block>}
        {contact.length > 0 && (
          <ul className="mt-4 space-y-1.5 border-t border-heather-100 pt-4 text-sm">
            {contact.map((k) => (
              <li key={k} className="flex items-center gap-2">
                <span className="text-rose-500">{ICON[k]}</span>
                {k === "phone" ? (
                  <a href={`tel:${d[k]!.replace(/\s/g, "")}`} className="font-semibold text-aub-950 hover:underline">
                    {d[k]}
                  </a>
                ) : k === "email" ? (
                  <a href={`mailto:${d[k]}`} className="font-semibold text-aub-950 hover:underline">
                    {d[k]}
                  </a>
                ) : (
                  <a href={d[k]} target="_blank" rel="noreferrer" className="truncate font-semibold text-aub-950 hover:underline">
                    {d[k]!.replace(/^https?:\/\/(www\.)?/, "")}
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
        {!card.bio && !work && !facts.length && !d.interests && !d.hopes && !contact.length && (
          <p className="mt-4 text-sm text-heather-600">{card.isMe ? "You haven't added anything yet." : "Nothing more shared yet."}</p>
        )}
      </div>
    </Card>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-4">
      <p className="text-xs font-bold uppercase tracking-wider text-heather-600">{title}</p>
      <p className="mt-1 whitespace-pre-line text-sm text-aub-900">{children}</p>
    </div>
  );
}

export function PersonPage({ id }: { id: string }) {
  const { live, userId } = useSession();
  const [card, setCard] = useState<PersonCard | null | undefined>(undefined);
  useEffect(() => {
    void loadCard(id, live ? userId : null).then(setCard);
  }, [id, live, userId]);
  return (
    <div className="mx-auto max-w-2xl space-y-4 px-6 py-6">
      <button type="button" onClick={() => history.back()} className="inline-flex items-center gap-1.5 text-sm font-semibold text-heather-700 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>
      {card === undefined ? (
        <p className="text-sm text-heather-600">Opening…</p>
      ) : card === null ? (
        <Card className="p-6 text-sm text-heather-700">This profile isn&apos;t shared with you. You see the profiles of people in your own courses.</Card>
      ) : (
        <>
          <CardView card={card} />
          {card.isMe && (
            <Link href="/account" className="inline-flex items-center gap-1.5 rounded-lg bg-aub-950 px-4 py-2 text-sm font-semibold text-white hover:bg-aub-800">
              Edit my profile
            </Link>
          )}
        </>
      )}
    </div>
  );
}

/* ---------------- A course's People page ---------------- */

export function PeopleView({ course }: { course: Course }) {
  const { live, userId } = useSession();
  const [people, setPeople] = useState<CoursePerson[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const sample = shownTeam(teamFor(course, useRun(course).outline), useCourseTeam(course.id));
  useEffect(() => {
    if (!live) return;
    setFailed(false);
    void loadCoursePeople(course.id).then((list) => {
      // null = it didn't load (poor signal): say so, instead of "Opening…" for ever.
      if (list === null) setFailed(true);
      else setPeople(list);
    });
  }, [live, course.id, attempt]);

  const shown: CoursePerson[] = live
    ? (people ?? [])
    : [
        ...sample.filter((m) => m.name).map((m) => ({ id: "", name: m.name!, photo: m.photo ?? null, role: m.role })),
        { id: "me", name: "Sample Student", photo: null, role: "Student" },
      ];
  const groups = ["Instructor", "Teaching Assistant", "Teaching Assistant (TA)", "Student", "Audit student"]
    .map((r) => ({ role: r, list: shown.filter((p) => p.role === r) }))
    .filter((g) => g.list.length);

  return (
    <CourseShell course={course} active="people" pageLabel="People">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-semibold">People</h1>
            <p className="mt-1 text-sm text-heather-700">Your teaching team and classmates. Open a name to see their profile.</p>
          </div>
          <Link href="/account" className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-heather-700 ring-1 ring-heather-200 hover:bg-white">
            <UserRound className="h-4 w-4" /> My profile
          </Link>
        </div>
        {live && failed ? (
          <div role="alert" className="rounded-xl bg-peach-100 p-5 text-sm text-aub-900">
            <p className="font-semibold text-due-600">Couldn&apos;t load the list of people. Check your connection and try again.</p>
            <button type="button" onClick={() => setAttempt((n) => n + 1)} className="mt-3 rounded-lg bg-aub-950 px-4 py-2 font-semibold text-white hover:bg-aub-800">
              Try again
            </button>
          </div>
        ) : live && people === null ? (
          <p className="text-sm text-heather-700">Loading the list of people…</p>
        ) : (
          groups.map((g) => (
            <section key={g.role}>
              <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-heather-600">
                {g.role === "Teaching Assistant (TA)" ? "Teaching Assistant" : g.role}
                {g.list.length > 1 ? `s · ${g.list.length}` : ""}
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {g.list.map((p, i) => {
                  const body = (
                    <span className={`flex items-center gap-3 rounded-xl bg-white p-3 ring-1 ring-heather-100 ${p.id ? "transition hover:ring-heather-300" : ""}`}>
                      <Avatar name={p.name} photo={p.photo} />
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-aub-950">{p.name}</span>
                        <span className="block text-xs text-heather-600">{p.id === userId || p.id === "me" ? `You · ${p.role}` : p.role}</span>
                      </span>
                    </span>
                  );
                  return <li key={p.id || i}>{p.id ? <Link href={`/people/${p.id}`}>{body}</Link> : body}</li>;
                })}
              </ul>
            </section>
          ))
        )}
        {!live && <p className="text-xs text-heather-600">Prototype: on the live site everyone in the course appears here.</p>}
      </div>
    </CourseShell>
  );
}
