import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { KeyRound, Mail, Phone } from "lucide-react";
import MountainBand from "@/components/MountainBand";
import { isLive } from "@/lib/supabase/config";
import { OFFICE_PHONE, OFFICE_TEL, SIGNIN_CODE } from "@/lib/contact";
import { sendMagicLink, signInWithGoogle, signInWithPassword, verifyCode } from "./actions";
import SubmitButton from "./SubmitButton";

export const metadata: Metadata = { title: "Sign in" };

// 16px text in fields, so phones don't zoom in when a field is tapped.
const input = "w-full rounded-lg border border-heather-200 bg-white px-3 py-2.5 text-base focus:border-heather-500 focus:outline-none focus:ring-2 focus:ring-rose-200";
const primary = "w-full rounded-lg bg-aub-950 py-3 font-semibold text-white hover:bg-aub-800";
// Google sign-in shows only once it is set up (Vercel: NEXT_PUBLIC_GOOGLE_SIGNIN = on), so nobody meets a broken button.
const GOOGLE_ON = process.env.NEXT_PUBLIC_GOOGLE_SIGNIN === "on";

// Fixed messages for the short error codes the sign-in steps send back.
const MESSAGES: Record<string, string> = {
  "bad-email": "Please check the email address: it should look like name@example.com.",
  "too-many": `Too many sign-in emails were sent in the last hour. Please wait a little, or call the programme office on ${OFFICE_PHONE}.`,
  wait: "Please wait a minute before asking for another email.",
  "send-failed": "We couldn't send the email. Please check the address and try again.",
  "link-failed": SIGNIN_CODE
    ? "That sign-in link didn't work. It may have expired, or opened in a different browser. Ask for a new email and type the code from it instead."
    : "That sign-in link didn't work. It may have expired, or opened in a different browser. Ask for a new email and open its link in this browser.",
  "bad-code": "Please type the code from the email: only the numbers.",
  "wrong-code": "That code didn't match. Check the newest email from KBU Canvas and try again.",
  "code-expired": "That code has expired. Ask for a new email below.",
  "google-off": "Google sign-in isn't switched on yet. Please use the email instead.",
  "wrong-password": "Wrong email or password.",
  failed: "Couldn't sign in. Please try again.",
};

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; sent?: string; next?: string; email?: string }> }) {
  if (!isLive) redirect("/dashboard");
  const { error, sent, next = "/dashboard", email = "" } = await searchParams;
  const message = error ? (MESSAGES[error] ?? MESSAGES.failed) : null;
  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-6 py-8 md:grid-cols-2 md:items-center md:py-10 lg:px-8">
      <section className="relative hidden overflow-hidden rounded-2xl bg-aub-950 text-white md:block">
        <MountainBand palette={1} className="h-40 w-full" />
        <div className="p-7">
          <Image src="/brand/kbu-mark.png" alt="" width={160} height={74} className="h-10 w-auto rounded bg-cream-50 p-1" />
          <h2 className="mt-4 text-2xl font-semibold">KBU Canvas</h2>
          <p className="mt-2 text-sm text-heather-200">Courses, readings, hand-ins and feedback for KBU&apos;s graduate programmes.</p>
        </div>
      </section>

      <section>
        {/* Phone: the KBU mark and a welcome line (the picture panel is for wider screens) */}
        <div className="mb-6 flex items-center gap-3 md:hidden">
          <Image src="/brand/kbu-mark.png" alt="" width={160} height={74} className="h-9 w-auto rounded bg-white p-1 ring-1 ring-heather-100" />
          <div>
            <p className="font-display text-lg font-semibold text-aub-950">KBU Canvas</p>
            <p className="text-xs text-heather-700">Khangchendzonga Buddhist University · MEL</p>
          </div>
        </div>

        <h1 className="text-3xl font-semibold">Sign in</h1>
        <p className="mt-1 text-sm text-heather-700">Use the email address you gave the programme office.</p>
        {message && (
          <p role="alert" className="mt-4 rounded-lg bg-due-50 p-3 text-sm font-semibold text-due-600">
            {message}
          </p>
        )}

        {sent ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl bg-ok-50 p-5 ring-1 ring-ok-600/20">
              <p className="font-semibold text-ok-700">Check your email</p>
              {SIGNIN_CODE ? (
                <p className="mt-1 text-sm text-aub-900">
                  We sent an email to <strong>{sent}</strong>. Type the <strong>code</strong> from it below, or tap the link in it. Not there after a minute? Look in
                  Spam.
                </p>
              ) : (
                <p className="mt-1 text-sm text-aub-900">
                  We sent a sign-in link to <strong>{sent}</strong>. Open the email on this phone or computer and tap the link: it opens KBU Canvas. It works once and
                  expires in an hour. Not there after a minute? Look in Spam.
                </p>
              )}
            </div>
            {SIGNIN_CODE && (
            <form action={verifyCode} className="space-y-2">
              <input type="hidden" name="email" value={sent} />
              <input type="hidden" name="next" value={next} />
              <label htmlFor="code" className="block text-sm font-semibold">
                Code from the email
              </label>
              <input
                id="code"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9 ]*"
                maxLength={12}
                required
                autoFocus
                placeholder="123456"
                className={`${input} text-center text-2xl tracking-[0.3em]`}
              />
              <SubmitButton busy="Checking…" className={primary}>
                Sign in
              </SubmitButton>
            </form>
            )}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <form action={sendMagicLink}>
                <input type="hidden" name="email" value={sent} />
                <input type="hidden" name="next" value={next} />
                <SubmitButton busy="Sending…" className="py-2 font-semibold text-aub-950 underline">
                  Send the email again
                </SubmitButton>
              </form>
              <Link href={`/login?${new URLSearchParams({ email: sent, ...(next !== "/dashboard" ? { next } : {}) })}`} className="py-2 font-semibold text-heather-700 underline">
                Use a different email
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            {/* Pilot: sign in with email and password (accounts given a password by the office in Supabase) */}
            <form action={signInWithPassword} className="space-y-2">
              <input type="hidden" name="next" value={next} />
              <label htmlFor="pw-email" className="flex items-center gap-1.5 text-sm font-semibold">
                <Mail className="h-4 w-4 text-rose-500" /> Your email
              </label>
              <input id="pw-email" name="email" type="email" required autoComplete="username" defaultValue={email} placeholder="name@example.com" className={input} />
              <label htmlFor="password" className="flex items-center gap-1.5 pt-1 text-sm font-semibold">
                <KeyRound className="h-4 w-4 text-rose-500" /> Password
              </label>
              <input id="password" name="password" type="password" required autoComplete="current-password" className={input} />
              <SubmitButton busy="Signing in…" className={primary}>
                Sign in
              </SubmitButton>
            </form>

            <details className="rounded-lg bg-cream-50 p-3 text-sm ring-1 ring-heather-100">
              <summary className="cursor-pointer py-1 font-semibold text-heather-700">No password? Get a sign-in email instead</summary>
            <form action={sendMagicLink} className="mt-3 space-y-2">
              <input type="hidden" name="next" value={next} />
              <label htmlFor="email" className="flex items-center gap-1.5 text-sm font-semibold">
                <Mail className="h-4 w-4 text-rose-500" /> Your email
              </label>
              <input id="email" name="email" type="email" required autoComplete="email" defaultValue={email} placeholder="name@example.com" className={input} />
              <SubmitButton busy="Sending…" className={primary}>
                {SIGNIN_CODE ? "Email me a sign-in code" : "Email me a sign-in link"}
              </SubmitButton>
              <p className="text-xs text-heather-700">{SIGNIN_CODE ? "We email you a code and a link." : "We email you a link that signs you in."} No password needed.</p>
            </form>
            </details>

            {GOOGLE_ON && (
              <form action={signInWithGoogle}>
                <input type="hidden" name="next" value={next} />
                <SubmitButton busy="Opening Google…" className="flex w-full items-center justify-center gap-3 rounded-lg bg-white py-3 font-semibold ring-1 ring-heather-200 hover:bg-heather-50">
                  <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
                    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.8 6.1C12.3 13.6 17.7 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
                    <path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.8-6.1z" />
                    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.7-4.1-13.6-9.8l-7.8 6.1C6.6 42.6 14.6 48 24 48z" />
                  </svg>
                  Continue with Google
                </SubmitButton>
              </form>
            )}

          </div>
        )}

        <p className="mt-8 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-heather-100 pt-4 text-sm text-heather-700">
          <Phone className="h-4 w-4 text-rose-500" /> Trouble signing in? Call the programme office on{" "}
          <a href={OFFICE_TEL} className="font-semibold text-aub-950 underline">
            {OFFICE_PHONE}
          </a>{" "}
          ·{" "}
          <Link href="/help" className="font-semibold underline">
            Help
          </Link>
        </p>
      </section>
    </div>
  );
}
