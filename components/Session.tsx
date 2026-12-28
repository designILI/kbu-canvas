"use client";
// Who is using the app, for client components. Prototype: live = false and everything stays on this device.
// With the database: starts loading the teaching team's edits, grades and hand-ins this person may see.
import { createContext, useContext, useEffect, type ReactNode } from "react";
import { startLiveEdits } from "@/lib/edits";
import { startLiveHandIns } from "@/lib/submissions";
import { startLiveMessages } from "@/lib/messages";
import { startLiveMaterials } from "@/lib/materials";
import { startLiveCourseOrder } from "@/lib/courseOrder";
import { startLiveReminders } from "@/lib/reminders";
import { startLiveTicks } from "@/lib/ticks";

export type SessionInfo = {
  live: boolean;
  userId: string | null;
  /** In the Teaching view or previewing a batch the person doesn't belong to: student actions are off. */
  preview: boolean;
  /** Courses this person teaches, with their role (an Admin: every course, as instructor). */
  teaches: Record<string, "instructor" | "ta">;
  admin: boolean;
  /** Courses this person audits: they read them, but can't hand in and aren't graded. */
  auditing: string[];
};

const PROTOTYPE: SessionInfo = { live: false, userId: null, preview: false, teaches: {}, admin: false, auditing: [] };
const Ctx = createContext<SessionInfo>(PROTOTYPE);

export function SessionProvider({ value, children }: { value: SessionInfo; children: ReactNode }) {
  useEffect(() => {
    if (!value.live || !value.userId) return;
    startLiveEdits(value.userId);
    startLiveHandIns(value.userId);
    startLiveMessages(value.userId);
    startLiveMaterials(value.userId);
    startLiveCourseOrder(value.userId);
    startLiveReminders(value.userId);
    startLiveTicks(value.userId);
  }, [value.live, value.userId]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSession = () => useContext(Ctx);

/** The id grades and hand-ins are kept under for the person viewing (the prototype's sample student: "me"). */
export function useMyId(): string {
  const s = useSession();
  return s.live && s.userId ? s.userId : "me";
}
