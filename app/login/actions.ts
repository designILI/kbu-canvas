"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function origin() {
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
}

// Only go back to a page on this site.
const safeNext = (v: FormDataEntryValue | null) => {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/dashboard";
};
const q = (o: Record<string, string>) => new URLSearchParams(Object.entries(o).filter(([, v]) => v)).toString();
// Errors travel as short codes; the page shows a fixed message for each (so nobody can put their own text on it).
const back = (code: string, next: string, email = "") => redirect(`/login?${q({ next: next === "/dashboard" ? "" : next, error: code, email })}`);

export async function signInWithGoogle(form: FormData) {
  const next = safeNext(form.get("next"));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(next)}`, queryParams: { prompt: "select_account" } },
  });
  if (error || !data.url) back("google-off", next);
  redirect(data.url!);
}

/** Sends one email with both a sign-in link and a 6-digit code (the code is shown if the email template includes it). */
export async function sendMagicLink(form: FormData) {
  const email = String(form.get("email") ?? "").trim();
  const next = safeNext(form.get("next"));
  if (!/^\S+@\S+\.\S+$/.test(email)) back("bad-email", next, email);
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(next)}` } });
  if (error) {
    const m = error.message.toLowerCase();
    back(m.includes("rate") || m.includes("too many") ? "too-many" : m.includes("seconds") ? "wait" : "send-failed", next, email);
  }
  redirect(`/login?${q({ sent: email, next: next === "/dashboard" ? "" : next })}`);
}

/** The code from the email, typed on the same page: works whichever app or browser opened the email. */
export async function verifyCode(form: FormData) {
  const email = String(form.get("email") ?? "").trim();
  const token = String(form.get("code") ?? "").replace(/\s+/g, "");
  const next = safeNext(form.get("next"));
  const again = (code: string) => redirect(`/login?${q({ sent: email, next: next === "/dashboard" ? "" : next, error: code })}`);
  if (!/^\d{6,10}$/.test(token)) again("bad-code");
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) again(error.message.toLowerCase().includes("expired") ? "code-expired" : "wrong-code");
  await supabase.rpc("claim_invites");
  redirect(next);
}

// Email + password (pilot): accounts given a password by the office in Supabase (Authentication → Users → Add user, "Auto Confirm User").
export async function signInWithPassword(form: FormData) {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const next = safeNext(form.get("next"));
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect(`/login?${q({ error: error.message.toLowerCase().includes("invalid") ? "wrong-password" : "failed", email })}`);
  await supabase.rpc("claim_invites");
  redirect(next);
}
