"use client";
// The people who teach a course (with logins): name, role, photo and bio, from course_team() in the database.
// Without logins, or before anyone is assigned to the course, pages show the outline's sample team instead.
import { useEffect, useSyncExternalStore } from "react";
import { isLive } from "./supabase/config";
import { db } from "./supabase/client";
import { imageUrl } from "./media";
import type { TeamMember } from "./mock/courseContent";

export type Member = {
  userId: string;
  name: string;
  email: string; // only for the teaching team and the Admin
  role: "instructor" | "ta";
  photo: string | null; // stored path
  bio: string;
  canEdit: boolean;
};

const cache = new Map<string, Member[]>();
const asked = new Set<string>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Load (again) a course's team from the database. */
export async function loadTeam(courseId: string): Promise<void> {
  if (!isLive) return;
  asked.add(courseId);
  const { data, error } = await db().rpc("course_team", { c: courseId });
  if (error) return;
  cache.set(
    courseId,
    (data as { user_id: string; full_name: string; email: string; role: string; photo_path: string | null; bio: string; can_edit: boolean }[]).map((r) => ({
      userId: r.user_id,
      name: r.full_name,
      email: r.email,
      role: r.role === "ta" ? "ta" : "instructor",
      photo: r.photo_path,
      bio: r.bio,
      canEdit: r.can_edit,
    })),
  );
  notify();
}

/** The course's real team, or null while loading / without logins. */
export function useCourseTeam(courseId: string): Member[] | null {
  useEffect(() => {
    if (isLive && !asked.has(courseId)) void loadTeam(courseId);
  }, [courseId]);
  return useSyncExternalStore(
    subscribe,
    () => cache.get(courseId) ?? null,
    () => null,
  );
}

export const roleLabel = (r: Member["role"]): TeamMember["role"] => (r === "ta" ? "Teaching Assistant (TA)" : "Instructor");

export function initialsOf(name: string): string {
  const w = name.replace(/^(Ms|Mr|Mrs|Dr|Prof|Pr)\.?\s+/i, "").split(/\s+/).filter(Boolean);
  return ((w[0]?.[0] ?? "") + (w.length > 1 ? w[w.length - 1][0] : "")).toUpperCase() || "?";
}

/** What the course pages show: the real team when there is one (keeping the sample's office hours and "helps with"
 *  for each role, and any visiting resource people), otherwise the sample team. */
export function shownTeam(sample: TeamMember[], real: Member[] | null): TeamMember[] {
  if (!real?.length) return sample;
  const template = (role: TeamMember["role"]) => sample.find((m) => m.role === role) ?? sample[0];
  return [
    ...real.map((m) => {
      const t = template(roleLabel(m.role));
      return {
        ...t,
        key: m.userId,
        role: roleLabel(m.role),
        name: m.name,
        initials: initialsOf(m.name),
        about: m.bio || t.about,
        photo: imageUrl(m.photo),
      };
    }),
    ...sample.filter((m) => m.role === "Visiting Resource Person"),
  ];
}
