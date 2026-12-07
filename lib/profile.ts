"use client";
// Everyone's own profile (Account → My profile) and the profile cards others see.
// With the database: profiles (name, photo, About me) + profile_details (the optional details and who sees each),
// read through person_card() so each viewer gets only what they may see (0011). Prototype: kept on this device.
import { db } from "./supabase/client";
import { isLive } from "./supabase/config";

export type Visibility = "everyone" | "teachers" | "me";
export const VIS_LABEL: Record<Visibility, string> = {
  everyone: "People in my courses",
  teachers: "Teaching team only",
  me: "Only me",
};

export type DetailKey = "pronouns" | "role_title" | "workplace" | "location" | "years_in_education" | "interests" | "languages" | "hopes" | "phone" | "link";
export type Field = { key: DetailKey | "email"; label: string; hint?: string; max?: number; long?: boolean; kind?: "text" | "number" | "tel" | "url" };

/** The optional details, in the order they appear, grouped. */
export const SECTIONS: { title: string; fields: Field[] }[] = [
  {
    title: "Your work",
    fields: [
      { key: "role_title", label: "Your role", hint: "For example: Teacher, Grade 6 · Head of school · Teacher educator", max: 120 },
      { key: "workplace", label: "School or organisation", max: 120 },
      { key: "location", label: "Where", hint: "Town or district", max: 120 },
      { key: "years_in_education", label: "Years in education", kind: "number" },
    ],
  },
  {
    title: "Learning together",
    fields: [
      { key: "interests", label: "Subjects and interests", hint: "What you teach, care about or would like to talk about", max: 300, long: true },
      { key: "languages", label: "Languages you speak", max: 200 },
      { key: "hopes", label: "What you hope to learn and share in MEL", max: 500, long: true },
    ],
  },
  {
    title: "Contact",
    fields: [
      { key: "phone", label: "Phone / WhatsApp", kind: "tel", max: 20 },
      { key: "link", label: "LinkedIn or website", hint: "Starts with https://", kind: "url", max: 300 },
      { key: "email", label: "Email", hint: "The email you sign in with" },
    ],
  },
];

export const defaultVis = (k: string): Visibility => (k === "phone" || k === "link" || k === "email" ? "me" : "everyone");

export type MyProfile = {
  name: string;
  email: string;
  photo: string | null;
  bio: string;
  pronouns: string;
  details: Partial<Record<DetailKey, string>>;
  visibility: Partial<Record<DetailKey | "email", Visibility>>;
};

export type Card = {
  id: string;
  name: string;
  photo: string | null;
  bio: string;
  isMe: boolean;
  roles: string[];
  details: Partial<Record<DetailKey | "email", string>>;
};

export type CoursePerson = { id: string; name: string; photo: string | null; role: string };

const KEY = "kbu.canvas.profile.v1";
const SAMPLE: MyProfile = { name: "Sample Student", email: "you@example.org", photo: null, bio: "", pronouns: "", details: {}, visibility: {} };

function readLocal(): MyProfile {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...SAMPLE, ...(JSON.parse(raw) as MyProfile) };
  } catch {
    /* blocked */
  }
  return SAMPLE;
}

const DETAIL_KEYS: DetailKey[] = ["pronouns", "role_title", "workplace", "location", "years_in_education", "interests", "languages", "hopes", "phone", "link"];

/** My own profile, everything in it. */
export async function loadMyProfile(userId: string | null): Promise<MyProfile | { error: string }> {
  if (!isLive || !userId) return readLocal();
  const { data, error } = await db().rpc("person_card", { p: userId });
  if (error || !data) return { error: error?.message.includes("person_card") ? "Profiles need the latest database update (setup.sql)." : "Couldn't load your profile." };
  const d = data as Record<string, unknown>;
  const { data: me } = await db().from("profiles").select("email").eq("id", userId).maybeSingle();
  return {
    name: String(d.name ?? ""),
    email: String(d.email ?? me?.email ?? ""),
    photo: (d.photo as string | null) ?? null,
    bio: String(d.bio ?? ""),
    pronouns: String(d.pronouns ?? ""),
    details: Object.fromEntries(DETAIL_KEYS.filter((k) => d[k] != null).map((k) => [k, String(d[k])])),
    visibility: (d.visibility as MyProfile["visibility"]) ?? {},
  };
}

/** Save my profile. Resolves to an error message, or null. */
export async function saveMyProfile(userId: string | null, p: MyProfile): Promise<string | null> {
  const name = p.name.trim();
  if (!name) return "Please enter your name.";
  if (p.bio.length > 700) return "Please keep About me to about 5 lines (700 characters).";
  const years = p.details.years_in_education?.trim();
  if (years && !/^\d{1,2}$/.test(years)) return "Years in education: a number, like 8.";
  const phone = p.details.phone?.trim();
  if (phone && !/^\+?[0-9 ]{7,20}$/.test(phone)) return "Phone: digits only, like +91 98000 00000.";
  const link = p.details.link?.trim();
  if (link && !/^https?:\/\/\S+$/i.test(link)) return "The link should start with https://";
  if (!isLive || !userId) {
    try {
      localStorage.setItem(KEY, JSON.stringify(p));
    } catch {
      return "Couldn't save on this device.";
    }
    return null;
  }
  const supabase = db();
  const { error: e1 } = await supabase.rpc("save_profile", { p_user: userId, p_name: name, p_bio: p.bio, p_photo: p.photo });
  if (e1) return e1.message;
  const row: Record<string, unknown> = { user_id: userId, visibility: p.visibility, updated_at: new Date().toISOString() };
  for (const k of DETAIL_KEYS) {
    const v = (k === "pronouns" ? p.pronouns : p.details[k])?.trim() ?? "";
    row[k] = k === "years_in_education" ? (v ? Number(v) : null) : v;
  }
  const { error: e2 } = await supabase.from("profile_details").upsert(row, { onConflict: "user_id" });
  if (e2) return e2.message.includes("check constraint") ? "One of the details isn't in the right form. Please check the phone and the link." : "Couldn't save your details. Please try again.";
  return null;
}

/** Someone's profile, with only what I may see. null = not found or not shared with me. */
export async function loadCard(id: string, meId: string | null): Promise<Card | null> {
  if (!isLive || !meId) {
    if (id !== "me") return null;
    const p = readLocal();
    return { id: "me", name: p.name, photo: p.photo, bio: p.bio, isMe: true, roles: ["Student"], details: { ...p.details, pronouns: p.pronouns, email: p.email } };
  }
  const { data } = await db().rpc("person_card", { p: id === "me" ? meId : id });
  if (!data) return null;
  const d = data as Record<string, unknown>;
  const details: Card["details"] = {};
  for (const k of [...DETAIL_KEYS, "email"] as const) if (d[k] != null && d[k] !== "") details[k] = String(d[k]);
  return { id: String(d.id), name: String(d.name), photo: (d.photo as string | null) ?? null, bio: String(d.bio ?? ""), isMe: Boolean(d.is_me), roles: (d.roles as string[]) ?? [], details };
}

/** Everyone in a course (teaching team, students, audit students). */
export async function loadCoursePeople(courseId: string): Promise<CoursePerson[] | null> {
  if (!isLive) return null;
  const { data, error } = await db().rpc("course_people", { c: courseId });
  if (error) return null;
  return (data as { user_id: string; full_name: string; photo_path: string | null; role: string }[]).map((r) => ({ id: r.user_id, name: r.full_name, photo: r.photo_path, role: r.role }));
}
