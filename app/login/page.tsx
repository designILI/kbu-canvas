import Image from "next/image";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { KeyRound, Mail } from "lucide-react";
import MountainBand from "@/components/MountainBand";
import { isLive } from "@/lib/supabase/config";
import { sendMagicLink, signInWithGoogle, signInWithPassword } from "./actions";

export const metadata: Metadata = { title: "Sign in" };

const input = "w-full rounded-lg border border-heather-200 bg-white px-3 py-2.5 text-[15px] focus:border-heather-500 focus:outline-none focus:ring-2 focus:ring-rose-200";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; sent?: string; next?: string }> }) {
  if (!isLive) redirect("/dashboard");
  const { error, sent, next = "/dashboard" } = await searchParams;
  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-6 py-10 md:grid-cols-2 md:items-center lg:px-8">
      <section className="relative hidden overflow-hidden rounded-2xl bg-aub-950 text-white md:block">
        <MountainBand palette={1} className="h-40 w-full" />
        <div className="p-7">
          <Image src="/brand/kbu-mark.png" alt="" width={160} height={74} className="h-10 w-auto rounded bg-cream-50 p-1" />
          <h2 className="mt-4 text-2xl font-semibold">KBU Canvas</h2>
          <p className="mt-2 text-sm text-heather-200">Courses, readings, hand-ins and feedback for KBU&apos;s graduate programmes.</p>
        </div>
      </section>

      <section>
        <h1 className="text-3xl font-semibold">Sign in</h1>
        <p className="mt-1 text-sm text-heather-700">Use the email address you gave the KBU programme office.</p>
        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-due-50 p-3 text-sm font-semibold text-due-600">
            {error}
          </p>
        )}
        {sent ? (
          <div className="mt-6 rounded-xl bg-ok-50 p-5 ring-1 ring-ok-600/20">
            <p className="font-semibold text-ok-700">Check your email</p>
            <p className="mt-1 text-sm text-aub-900">
              We sent a sign-in link to <strong>{sent}</strong>. Open it in this browser. It works once and expires in an hour. Not there? Look in Spam.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            <form action={signInWithGoogle}>
              <input type="hidden" name="next" value={next} />
              <button className="flex w-full items-center justify-center gap-3 rounded-lg bg-white py-2.5 font-semibold ring-1 ring-heather-200 hover:bg-heather-50">
                <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
                  <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.8 6.1C12.3 13.6 17.7 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
                  <path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.8-6.1z" />
                  <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.7-4.1-13.6-9.8l-7.8 6.1C6.6 42.6 14.6 48 24 48z" />
                </svg>
                Continue with Google
              </button>
            </form>

            <form action={sendMagicLink} className="space-y-2">
              <input type="hidden" name="next" value={next} />
              <label htmlFor="email" className="flex items-center gap-1.5 text-sm font-semibold">
                <Mail className="h-4 w-4 text-rose-500" /> Or get a sign-in link by email
              </label>
              <input id="email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" className={input} />
              <button className="w-full rounded-lg bg-aub-950 py-2.5 font-semibold text-white hover:bg-aub-800">Send link</button>
            </form>

            <details className="rounded-lg bg-cream-50 p-3 text-sm ring-1 ring-heather-100">
              <summary className="flex cursor-pointer items-center gap-1.5 font-semibold text-heather-700">
                <KeyRound className="h-4 w-4" /> Testing with a password?
              </summary>
              <form action={signInWithPassword} className="mt-3 space-y-2">
                <input type="hidden" name="next" value={next} />
                <input name="email" type="email" required autoComplete="username" placeholder="Email" aria-label="Email" className={input} />
                <input name="password" type="password" required autoComplete="current-password" placeholder="Password" aria-label="Password" className={input} />
                <button className="w-full rounded-lg bg-white py-2 font-semibold ring-1 ring-heather-200 hover:bg-heather-50">Sign in</button>
              </form>
            </details>
          </div>
        )}
      </section>
    </div>
  );
}
