import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FeedbackInbox from "@/components/FeedbackInbox";
import { getAccess } from "@/lib/access";
import { isLive } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Feedback" };

/** The programme office (Admins only; prototype: anyone, for the messages sent on this device). */
export default async function FeedbackPage() {
  if (isLive) {
    const a = await getAccess();
    if (!a?.admin) notFound();
  }
  return (
    <div className="mx-auto max-w-3xl px-6 py-8 lg:px-8">
      <h1 className="font-display text-3xl font-semibold text-aub-950">Feedback</h1>
      <p className="mt-1 max-w-2xl text-[15px] text-heather-700">
        What students and staff sent with the Feedback button, newest first. Mark each one <strong>Seen</strong> once read, and <strong>Done</strong> once it is dealt
        with. Only the programme office sees this page.
        {isLive ? "" : " Prototype: the messages sent on this device."}
      </p>
      <div className="mt-6">
        <FeedbackInbox />
      </div>
    </div>
  );
}
