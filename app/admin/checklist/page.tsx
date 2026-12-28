import type { Metadata } from "next";
import { notFound } from "next/navigation";
import OfficeChecklist from "@/components/admin/OfficeChecklist";
import { getAccess } from "@/lib/access";
import { dataFor } from "@/lib/mock/data";

export const metadata: Metadata = { title: "Student onboarding" };

/** The programme office (Admins only): tick the office's onboarding tasks for each Batch 2 student. */
export default async function OnboardingOffice() {
  const a = await getAccess();
  if (!a?.admin) notFound();
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-6 py-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-semibold">Student onboarding</h1>
        <p className="mt-1 text-sm text-heather-700">
          Batch 2. Tick a task when you have received or checked it, or when it doesn&apos;t apply to that student. They see it on their checklist. Students appear here after
          they first sign in.
        </p>
      </div>
      <OfficeChecklist batch="b2" tasks={dataFor("b2").tasks.filter((t) => t.season === "onboarding")} />
    </div>
  );
}
