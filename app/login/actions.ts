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
const back = (msg: string, next: string) => redirect(`/login?next=${encodeURIComponent(next)}&error=${encodeURIComponent(msg)}`);

export async function signInWithGoogle(form: FormData) {
  const next = safeNext(form.get("next"));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) back("Google sign-in isn't switched on yet. Please use the email link.", next);
  redirect(data.url!);
}

export async function sendMagicLink(form: FormData) {
  const email = String(form.get("email") ?? "").trim();
  const next = safeNext(form.get("next"));
  if (!/^\S+@\S+\.\S+$/.test(email)) back("Please enter a valid email address.", next);
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(next)}` } });
  if (error) {
    const m = error.message.toLowerCase();
    back(
      m.includes("rate") || m.includes("too many")
        ? "Too many sign-in emails in the last hour. Please wait a while, or use Continue with Google."
        : m.includes("seconds")
          ? "Please wait a minute before asking for another link."
          : "We couldn't send the email. Please check the address and try again.",
      next,
    );
  }
  redirect(`/login?sent=${encodeURIComponent(email)}`);
}

// For testers: accounts made by the office in Supabase (Authentication → Users → Add user, "Auto Confirm User").
export async function signInWithPassword(form: FormData) {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const next = safeNext(form.get("next"));
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) back(error.message.toLowerCase().includes("invalid") ? "Wrong email or password." : "Couldn't sign in. Please try again.", next);
  await supabase.rpc("claim_invites");
  redirect(next);
}
