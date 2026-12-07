import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Hourglass } from "lucide-react";
import { getAccess } from "@/lib/access";
import { currentView } from "@/lib/currentStudent";

export const metadata: Metadata = { title: "Welcome" };

/** Signed in, but the programme office hasn't added this email to a batch or a course yet. */
export default async function Welcome() {
  const a = await getAccess();
  if (!a) redirect("/dashboard");
  if ((await currentView()) !== "none") redirect("/dashboard");
  return (
    <div className="mx-auto max-w-xl px-6 py-12">
      <div className="rounded-2xl bg-white p-8 text-center ring-1 ring-heather-100">
        <Hourglass className="mx-auto h-8 w-8 text-rose-500" />
        <h1 className="mt-3 text-2xl font-semibold">You&apos;re signed in</h1>
        <p className="mt-2 text-sm text-heather-700">
          The KBU programme office hasn&apos;t added <strong>{a.email}</strong> to a batch or a course yet. Please send them this email address, then sign in again.
        </p>
        <p className="mt-4 text-sm text-heather-700">
          Used a different email with the office? <a className="font-semibold underline" href="/login">Sign in with that one</a> after signing out.
        </p>
        <form action="/auth/signout" method="post" className="mt-6">
          <button className="rounded-lg border border-heather-200 px-4 py-2 text-sm font-semibold hover:bg-heather-50">Sign out</button>
        </form>
      </div>
    </div>
  );
}
