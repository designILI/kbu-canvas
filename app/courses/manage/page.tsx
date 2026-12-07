import type { Metadata } from "next";
import { redirect } from "next/navigation";
import OfferingsManager from "@/components/OfferingsManager";
import { currentView } from "@/lib/currentStudent";
import { getAccess } from "@/lib/access";
import { todayFor } from "@/lib/format";
import { isLive } from "@/lib/supabase/config";
import { SAMPLE_TODAY } from "@/lib/mock/data";

export const metadata: Metadata = { title: "Manage More learning" };

/** The programme office keeps the More learning list (Admins only; prototype: anyone, on this device). */
export default async function ManageMoreLearning() {
  if ((await currentView()) === "none") redirect("/welcome");
  const allowed = !isLive || Boolean((await getAccess())?.admin);
  return (
    <div className="mx-auto max-w-4xl px-6 py-6">
      <OfferingsManager today={todayFor(isLive, SAMPLE_TODAY)} allowed={allowed} />
    </div>
  );
}
