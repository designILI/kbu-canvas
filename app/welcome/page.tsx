import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Hourglass, Phone } from "lucide-react";
import { OFFICE_PHONE, OFFICE_TEL } from "@/lib/contact";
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
        <p className="mt-2 text-[15px] text-heather-700">
          The programme office hasn&apos;t added <strong>{a.email}</strong> to a batch or a course yet. They usually do this within a day.
        </p>
        <p className="mt-4 flex flex-wrap items-center justify-center gap-x-2 text-[15px] text-aub-900">
          <Phone className="h-4 w-4 text-rose-500" /> Call the programme office on{" "}
          <a href={OFFICE_TEL} className="font-semibold underline">
            {OFFICE_PHONE}
          </a>
        </p>
        <p className="mt-4 text-sm text-heather-700">Gave the office a different email? Sign out, then sign in with that one.</p>
        <form action="/auth/signout" method="post" className="mt-5">
          <button className="min-h-11 rounded-lg bg-aub-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-aub-800">Sign out and use another email</button>
        </form>
      </div>
    </div>
  );
}
