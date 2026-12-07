// Indian formats: "7 Dec 2026", India time.
const TZ = "Asia/Kolkata";

export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
}

export function dayMonth(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: TZ });
}

export function weekdayDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: TZ });
}

export function time(iso: string): string {
  return new Date(iso)
    .toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: TZ })
    .replace(" ", " ")
    .toLowerCase();
}

const DAY = 24 * 60 * 60 * 1000;

/** Whole days from `today` to `iso` (negative = in the past). */
export function daysUntil(iso: string, today: string): number {
  const a = Date.parse(today.slice(0, 10));
  const b = Date.parse(iso.slice(0, 10));
  return Math.round((b - a) / DAY);
}

export function dueLabel(iso: string, today: string): string {
  const d = daysUntil(iso, today);
  if (d < -1) return `${-d} days overdue`;
  if (d === -1) return "Overdue since yesterday";
  if (d === 0) return "Due today";
  if (d === 1) return "Due tomorrow";
  if (d <= 7) return `Due in ${d} days`;
  return `Due ${dayMonth(iso)}`;
}

export function greeting(today: string): string {
  const h = Number(new Date(today).toLocaleString("en-IN", { hour: "numeric", hour12: false, timeZone: TZ }));
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

/** "Mon, 8 Feb · 6:00 pm", India time. */
export function dateTime(iso: string): string {
  return `${weekdayDate(iso)} · ${time(iso)}`;
}

/** How late something was: "2 hours late", "3 days late"; "" if on time. */
export function lateBy(at: string, due: string): string {
  const m = Math.round((Date.parse(at) - Date.parse(due)) / 60000);
  if (m <= 0) return "";
  if (m < 60) return `${m} min late`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} ${h === 1 ? "hour" : "hours"} late`;
  return `${Math.round(h / 24)} days late`;
}

/** "in 25 min", "in 2 hours" until a time; "" once it has passed. */
export function timeLeft(iso: string, now = Date.now()): string {
  const m = Math.ceil((Date.parse(iso) - now) / 60000);
  if (m <= 0) return "";
  if (m < 60) return `in ${m} min`;
  const h = Math.round(m / 60);
  return `in ${h} ${h === 1 ? "hour" : "hours"}`;
}

/** Today as the app should use it: the real date and time on the live site, the prototype's fixed day otherwise. */
export function todayFor(live: boolean, sample: string): string {
  if (!live) return sample;
  return new Date(Date.now() + 5.5 * 3600_000).toISOString().replace("Z", "+05:30");
}
