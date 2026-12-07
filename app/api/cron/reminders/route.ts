// Deadline reminders by email and phone notification, sent about 30 minutes before each deadline.
// A timer in Supabase calls this every 5 minutes (docs/SETUP.md Part 7) with the secret CRON_SECRET.
// Needs in Vercel: SUPABASE_SERVICE_ROLE_KEY and CRON_SECRET; for email RESEND_API_KEY + EMAIL_FROM (Part 6);
// for phones NEXT_PUBLIC_VAPID_PUBLIC_KEY + VAPID_PRIVATE_KEY. A part that isn't set up is skipped.
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { SUPABASE_URL } from "@/lib/supabase/config";
import { dueSoon, type DueItem } from "@/lib/reminderPlan";
import type { RunEdits } from "@/lib/mock/courseContent";
import { time, weekdayDate } from "@/lib/format";
import { reminderSetup } from "@/lib/reminderSetup";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Target = { user_id: string; full_name: string; email: string | null; course_id: string; assignment_id: string; due: string; devices: { endpoint: string; p256dh: string; auth: string }[] };

async function run(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  const setup = reminderSetup();
  if (!setup.server) return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY is missing in Vercel." }, { status: 500 });
  if (!setup.email && !setup.phone) return NextResponse.json({ sent: 0, note: "Neither email nor phone notifications are set up." });

  const db = createClient(SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const { data: rows, error: e1 } = await db.from("course_edits").select("course_id, edits");
  if (e1) return NextResponse.json({ error: "Couldn't read the courses." }, { status: 500 });
  const edits = Object.fromEntries((rows ?? []).map((r) => [r.course_id as string, r.edits as RunEdits]));
  const items = dueSoon(Date.now(), edits);
  if (!items.length) return NextResponse.json({ deadlines: 0, sent: 0 });

  const { data, error } = await db.rpc("deadline_reminder_targets", { p_items: items.map(({ course, assignment, due }) => ({ course, assignment, due })) });
  if (error) return NextResponse.json({ error: "Couldn't work out who to remind." }, { status: 500 });
  const targets = (data ?? []) as Target[];
  const site = process.env.SITE_URL || `https://${request.headers.get("host")}`;
  const find = (t: Target) => items.find((i) => i.course === t.course_id && i.assignment === t.assignment_id)!;

  let emails = 0;
  let pushes = 0;
  if (setup.email) {
    const list = targets.filter((t) => t.email).map((t) => emailFor(t, find(t), site));
    for (let i = 0; i < list.length; i += 100) {
      const r = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify(list.slice(i, i + 100)),
      }).catch(() => null);
      if (r?.ok) emails += list.slice(i, i + 100).length;
    }
  }
  if (setup.phone) {
    webpush.setVapidDetails(site, process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
    await Promise.all(
      targets.flatMap((t) =>
        t.devices.map(async (d) => {
          const it = find(t);
          const payload = JSON.stringify({
            title: `Due in ${Math.max(1, Math.round((Date.parse(it.due) - Date.now()) / 60000))} min: ${it.title}`,
            body: `${it.code} · due at ${time(it.due)}. You haven't handed it in yet.`,
            url: `/courses/${it.course}/assignments/${it.assignment}`,
            tag: `${it.course}/${it.assignment}`,
          });
          try {
            await webpush.sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, payload, { TTL: 1800, urgency: "high" });
            pushes++;
          } catch (err) {
            const code = (err as { statusCode?: number }).statusCode;
            if (code === 404 || code === 410) await db.rpc("forget_push_device", { p_endpoint: d.endpoint });
          }
        }),
      ),
    );
  }
  return NextResponse.json({ deadlines: items.length, people: targets.length, emails, pushes });
}

function emailFor(t: Target, it: DueItem, site: string) {
  const first = t.full_name.trim().split(/\s+/)[0] || "there";
  const link = `${site}/courses/${it.course}/assignments/${it.assignment}`;
  return {
    from: process.env.EMAIL_FROM!,
    to: [t.email!],
    subject: `Due at ${time(it.due)}: ${it.title} (${it.code})`,
    text: [
      `Hello ${first},`,
      "",
      `"${it.title}" for ${it.code} · ${it.courseTitle} is due at ${time(it.due)} on ${weekdayDate(it.due)} (India time). You haven't handed it in yet.`,
      "",
      `Hand it in: ${link}`,
      "",
      "—",
      `You get this because you turned on deadline reminders for this course in KBU Canvas. To change it, open the course's Assignments page or the Calendar: ${site}/calendar`,
    ].join("\n"),
  };
}

export const GET = run;
export const POST = run;
