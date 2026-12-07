"use server";
// Sends a teaching team message: saved by the database (which checks who may send to whom), then emailed
// when an email sender is set up in Vercel (RESEND_API_KEY + EMAIL_FROM, e.g. "KBU Canvas <canvas@mel.kbu.edu>").
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { allCourses } from "@/lib/mock/data";

export async function sendCourseMessage(
  courseId: string,
  subject: string,
  body: string,
  to: string[] | null,
  includeAuditors: boolean,
): Promise<{ error?: string; emailed?: "sent" | "off" | "failed"; count?: number }> {
  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("send_course_message", { c: courseId, p_subject: subject, p_body: body, p_to: to, p_include_auditors: includeAuditors });
  if (error || !id) return { error: error?.message ?? "Couldn't send the message." };
  const { data: list } = await supabase.rpc("message_recipient_list", { m: id });
  const people = (list ?? []) as { email: string; full_name: string }[];
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return { emailed: "off", count: people.length };

  const course = allCourses().find((r) => r.course.id === courseId)?.course;
  const h = await headers();
  const site = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const text = `${body.trim()}\n\n—\n${course ? `${course.code} · ${course.title}\n` : ""}Read it in KBU Canvas: ${site}/inbox`;
  const emails = people.filter((p) => p.email).map((p) => ({ from, to: [p.email], subject: `${course ? `[${course.code}] ` : ""}${subject.trim()}`, text }));
  try {
    for (let i = 0; i < emails.length; i += 100) {
      const r = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify(emails.slice(i, i + 100)),
      });
      if (!r.ok) return { emailed: "failed", count: people.length };
    }
  } catch {
    return { emailed: "failed", count: people.length };
  }
  await supabase.rpc("mark_message_emailed", { m: id });
  return { emailed: "sent", count: people.length };
}
