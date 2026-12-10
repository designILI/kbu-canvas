"use client";
import { useUnsaved } from "@/lib/unsaved";
// Course materials. Students: the materials their teaching team has shown (MaterialsView). Teaching team: add
// files or links and choose who sees each one: hidden, shown now, or shown from a date and time (MaterialsTab).
import { useEffect, useRef, useState } from "react";
import { Clock, ExternalLink, Eye, EyeOff, FileText, FolderOpen, Link2, Pencil, Plus, Trash2, Upload } from "lucide-react";
import type { Course } from "@/lib/types";
import {
  MATERIAL_ACCEPT,
  MATERIAL_MAX_MB,
  addMaterial,
  checkMaterialFile,
  fromIndiaInput,
  isOpen,
  refreshMaterials,
  removeMaterial,
  toIndiaInput,
  updateMaterial,
  useMaterials,
  visibilityOf,
  type Material,
  type Visibility,
} from "@/lib/materials";
import { openStored, sizeLabel } from "@/lib/submissions";
import { dateTime, shortDate } from "@/lib/format";
import { useSession } from "./Session";
import CourseShell from "./CourseShell";
import { Card } from "./ui";
import { Btn, ConfirmButton, Field, inputCls } from "./ta/bits";

function useNow(everyMs = 60000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(t);
  }, [everyMs]);
  return now;
}

function OpenButton({ m, live }: { m: Material; live: boolean }) {
  const [err, setErr] = useState<string | null>(null);
  if (m.link)
    return (
      <a href={m.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-aub-950 px-3 py-1.5 text-sm font-semibold text-white hover:bg-aub-800">
        <ExternalLink className="h-4 w-4" /> Open link
      </a>
    );
  if (!m.filePath || !live) return <span className="text-xs text-heather-600">{live ? "" : "Files open on the live site"}</span>;
  return (
    <span className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={() => void openStored("course-files", m.filePath!).then(setErr)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-aub-950 px-3 py-1.5 text-sm font-semibold text-white hover:bg-aub-800"
      >
        <FileText className="h-4 w-4" /> Open file
      </button>
      {err && <span className="text-xs font-semibold text-due-600">{err}</span>}
    </span>
  );
}

const Icon = ({ m }: { m: Material }) => (
  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-700">{m.link ? <Link2 className="h-5 w-5" /> : <FileText className="h-5 w-5" />}</span>
);

/* ---------------- students ---------------- */

export function MaterialsView({ course }: { course: Course }) {
  const session = useSession();
  const now = useNow();
  const all = useMaterials();
  useEffect(() => {
    void refreshMaterials();
  }, [now]);
  // The database only sends what may be seen; on this device (prototype) the same rule is applied here.
  const list = all.filter((m) => m.courseId === course.id && isOpen(m, now)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <CourseShell course={course} active="materials" pageLabel="Materials">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-semibold">Materials</h1>
          <p className="mt-1 text-sm text-heather-700">Slides, handouts and links from your teaching team. New ones appear here when they share them.</p>
        </div>
        {list.length === 0 ? (
          <Card className="p-10 text-center">
            <FolderOpen className="mx-auto h-9 w-9 text-heather-400" />
            <p className="mt-3 font-semibold">Nothing here yet</p>
            <p className="mt-1 text-sm text-heather-700">When your teaching team shares slides or handouts, they appear here.</p>
          </Card>
        ) : (
          <ul className="space-y-3">
            {list.map((m) => (
              <li key={m.id}>
                <Card className="flex flex-wrap items-start gap-4 p-5">
                  <Icon m={m} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-snug">{m.title}</p>
                    {m.note && <p className="mt-1 whitespace-pre-line text-sm text-aub-900">{m.note}</p>}
                    <p className="mt-1 text-xs text-heather-600">
                      {m.fileName ? `${m.fileName}${m.size ? ` · ${sizeLabel(m.size)}` : ""} · ` : ""}Shared {shortDate(m.showFrom && !m.shown ? m.showFrom : m.createdAt)}
                    </p>
                  </div>
                  <OpenButton m={m} live={session.live} />
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </CourseShell>
  );
}

/* ---------------- teaching team ---------------- */

function VisibilityPicker({ value, from, onChange }: { value: Visibility; from: string; onChange: (v: Visibility, from: string) => void }) {
  const opts: { v: Visibility; label: string; hint: string; icon: React.ReactNode }[] = [
    { v: "hidden", label: "Hidden", hint: "Only the teaching team sees it", icon: <EyeOff className="h-4 w-4" /> },
    { v: "shown", label: "Show now", hint: "Students see it straight away", icon: <Eye className="h-4 w-4" /> },
    { v: "later", label: "Show from…", hint: "Students see it from a date and time", icon: <Clock className="h-4 w-4" /> },
  ];
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 block text-xs font-bold uppercase tracking-wider text-heather-600">Who can see it</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {opts.map((o) => (
          <label
            key={o.v}
            className={`flex cursor-pointer gap-2 rounded-xl p-3 ring-1 ${value === o.v ? "bg-aub-950 text-white ring-aub-950" : "bg-white text-aub-950 ring-heather-200 hover:bg-heather-50"}`}
          >
            <input type="radio" className="sr-only" checked={value === o.v} onChange={() => onChange(o.v, from)} />
            <span className="mt-0.5">{o.icon}</span>
            <span>
              <span className="block text-sm font-semibold">{o.label}</span>
              <span className={`block text-xs ${value === o.v ? "text-heather-200" : "text-heather-600"}`}>{o.hint}</span>
            </span>
          </label>
        ))}
      </div>
      {value === "later" && (
        <Field label="Show from (India time)">
          <input type="datetime-local" className={`${inputCls} sm:max-w-xs`} value={from} onChange={(e) => onChange("later", e.target.value)} required />
        </Field>
      )}
    </fieldset>
  );
}

function StatusPill({ m, now }: { m: Material; now: number }) {
  const v = visibilityOf(m);
  if (v === "shown")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-ok-50 px-2.5 py-0.5 text-xs font-semibold text-ok-700">
        <Eye className="h-3.5 w-3.5" /> Students see it
      </span>
    );
  if (v === "later")
    return isOpen(m, now) ? (
      <span className="inline-flex items-center gap-1 rounded-full bg-ok-50 px-2.5 py-0.5 text-xs font-semibold text-ok-700">
        <Eye className="h-3.5 w-3.5" /> Students see it (since {dateTime(m.showFrom!)})
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 rounded-full bg-peach-100 px-2.5 py-0.5 text-xs font-semibold text-aub-900">
        <Clock className="h-3.5 w-3.5" /> Shows {dateTime(m.showFrom!)}
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-heather-100 px-2.5 py-0.5 text-xs font-semibold text-heather-700">
      <EyeOff className="h-3.5 w-3.5" /> Hidden from students
    </span>
  );
}

function AddForm({ course, onSaved, onClose }: { course: Course; onSaved: (m?: string) => void; onClose: () => void }) {
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [kind, setKind] = useState<"file" | "link">("file");
  const [file, setFile] = useState<File | null>(null);
  const [link, setLink] = useState("");
  const [vis, setVis] = useState<Visibility>("hidden");
  useUnsaved(!!title.trim() || !!note.trim() || !!file || !!link.trim());
  const [from, setFrom] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function save() {
    setBusy(true);
    setErr(null);
    const e = await addMaterial(course.id, {
      title,
      note,
      file: kind === "file" ? (file ?? undefined) : undefined,
      link: kind === "link" ? link : undefined,
      visibility: vis,
      showFrom: fromIndiaInput(from),
    });
    setBusy(false);
    if (e) return setErr(e);
    onSaved(vis === "hidden" ? "Saved, hidden from students" : vis === "shown" ? "Saved: students see it now" : "Saved: students see it from the time you chose");
    onClose();
  }

  return (
    <form
      className="space-y-4 rounded-2xl bg-cream-50 p-5 ring-1 ring-heather-100"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <Field label="Title">
        <input className={inputCls} value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Session 3 slides" required />
      </Field>
      <div className="flex gap-2">
        {(["file", "link"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKind(k)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold ring-1 ${kind === k ? "bg-aub-950 text-white ring-aub-950" : "bg-white text-heather-700 ring-heather-200"}`}
          >
            {k === "file" ? <Upload className="h-4 w-4" /> : <Link2 className="h-4 w-4" />} {k === "file" ? "A file" : "A link"}
          </button>
        ))}
      </div>
      {kind === "file" ? (
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={input}
            type="file"
            accept={MATERIAL_ACCEPT}
            className="sr-only"
            aria-label="Choose a file"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              e.target.value = "";
              if (f) {
                const bad = checkMaterialFile(f);
                setErr(bad);
                setFile(bad ? null : f);
                if (!bad && !title) setTitle(f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
              }
            }}
          />
          <Btn kind="plain" icon={<Upload className="h-4 w-4" />} onClick={() => input.current?.click()}>
            {file ? "Choose another file" : "Choose a file"}
          </Btn>
          <span className="text-sm text-heather-700">{file ? `${file.name} · ${sizeLabel(file.size)}` : `PDF, Word, PowerPoint, Excel or picture, up to ${MATERIAL_MAX_MB} MB`}</span>
        </div>
      ) : (
        <Field label="Link" hint="e.g. a Google Drive or YouTube link">
          <input className={inputCls} type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" required />
        </Field>
      )}
      <Field label="Note for students (optional)">
        <textarea className={inputCls} rows={2} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Look at slides 4–9 before Thursday." />
      </Field>
      <VisibilityPicker
        value={vis}
        from={from}
        onChange={(v, f) => {
          setVis(v);
          setFrom(f);
        }}
      />
      {err && (
        <p role="alert" className="text-sm font-semibold text-due-600">
          {err}
        </p>
      )}
      <div className="flex gap-2">
        <Btn type="submit" icon={<Plus className="h-4 w-4" />}>
          {busy ? "Saving…" : "Add material"}
        </Btn>
        <Btn kind="plain" onClick={onClose}>
          Cancel
        </Btn>
      </div>
    </form>
  );
}

function Row({ m, now, live, onSaved }: { m: Material; now: number; live: boolean; onSaved: (msg?: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(m.title);
  const [note, setNote] = useState(m.note);
  const [vis, setVis] = useState<Visibility>(visibilityOf(m));
  const [from, setFrom] = useState(toIndiaInput(m.showFrom));
  const [err, setErr] = useState<string | null>(null);
  const open = isOpen(m, now);

  async function run(p: Promise<string | null>, msg: string) {
    const e = await p;
    setErr(e);
    if (!e) {
      onSaved(msg);
      setEditing(false);
    }
  }

  return (
    <li className="rounded-2xl bg-white p-5 ring-1 ring-heather-100">
      <div className="flex flex-wrap items-start gap-4">
        <Icon m={m} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-snug">{m.title}</p>
          <p className="mt-0.5 text-xs text-heather-600">{m.link ? m.link : `${m.fileName ?? "File"}${m.size ? ` · ${sizeLabel(m.size)}` : ""}`}</p>
          <div className="mt-2">
            <StatusPill m={m} now={now} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {open ? (
            <Btn kind="plain" icon={<EyeOff className="h-4 w-4" />} onClick={() => void run(updateMaterial(m, { visibility: "hidden" }), "Hidden from students")}>
              Hide
            </Btn>
          ) : (
            <Btn icon={<Eye className="h-4 w-4" />} onClick={() => void run(updateMaterial(m, { visibility: "shown" }), "Students see it now")}>
              Show now
            </Btn>
          )}
          <Btn kind="plain" icon={<Pencil className="h-4 w-4" />} onClick={() => setEditing((x) => !x)}>
            Edit
          </Btn>
          <OpenButton m={m} live={live} />
        </div>
      </div>
      {editing && (
        <form
          className="mt-4 space-y-4 border-t border-heather-100 pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            void run(updateMaterial(m, { title, note, visibility: vis, showFrom: fromIndiaInput(from) }), "Saved");
          }}
        >
          <Field label="Title">
            <input className={inputCls} value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} required />
          </Field>
          <Field label="Note for students (optional)">
            <textarea className={inputCls} rows={2} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <VisibilityPicker
            value={vis}
            from={from}
            onChange={(v, f) => {
              setVis(v);
              setFrom(f);
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Btn type="submit">Save</Btn>
            <Btn kind="plain" onClick={() => setEditing(false)}>
              Cancel
            </Btn>
            <ConfirmButton
              icon={<Trash2 className="h-4 w-4" />}
              question={<>Remove “{m.title}”? Students won&apos;t see it any more.</>}
              confirmLabel="Remove"
              onConfirm={() => void run(removeMaterial(m), "Removed")}
            >
              Remove
            </ConfirmButton>
          </div>
        </form>
      )}
      {err && (
        <p role="alert" className="mt-2 text-sm font-semibold text-due-600">
          {err}
        </p>
      )}
    </li>
  );
}

export function MaterialsTab({ course, onSaved }: { course: Course; onSaved: (m?: string) => void }) {
  const session = useSession();
  const now = useNow();
  const list = useMaterials()
    .filter((m) => m.courseId === course.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const [adding, setAdding] = useState(false);
  const shown = list.filter((m) => isOpen(m, now)).length;

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Course materials</h2>
          <p className="text-sm text-heather-700">
            Slides, handouts and links. Keep one hidden until you need it, show it now, or set a time for it to appear.
            {list.length > 0 && ` ${shown} of ${list.length} visible to students.`}
          </p>
        </div>
        {!adding && (
          <Btn icon={<Plus className="h-4 w-4" />} onClick={() => setAdding(true)}>
            Add material
          </Btn>
        )}
      </div>
      {adding && <AddForm course={course} onSaved={onSaved} onClose={() => setAdding(false)} />}
      {list.length === 0 && !adding ? (
        <Card className="p-10 text-center">
          <FolderOpen className="mx-auto h-9 w-9 text-heather-400" />
          <p className="mt-3 font-semibold">No materials yet</p>
          <p className="mt-1 text-sm text-heather-700">Add slides, handouts or links. Students see only the ones you choose to show.</p>
        </Card>
      ) : (
        <ul className="space-y-3">
          {list.map((m) => (
            <Row key={m.id + m.shown + m.showFrom} m={m} now={now} live={session.live} onSaved={onSaved} />
          ))}
        </ul>
      )}
      {!session.live && <p className="text-xs text-heather-600">Prototype: materials are kept on this device; files open on the live site.</p>}
    </section>
  );
}
