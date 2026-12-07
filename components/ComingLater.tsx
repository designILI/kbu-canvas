import Link from "next/link";
import { Hammer } from "lucide-react";
import { Card } from "./ui";

export default function ComingLater({ what }: { what: string }) {
  return (
    <Card className="p-8 text-center">
      <Hammer className="mx-auto h-8 w-8 text-rose-500" />
      <h1 className="mt-3 text-2xl font-semibold">{what}</h1>
      <p className="mt-2 text-sm text-heather-700">This part of KBU Canvas comes in a later step.</p>
      <Link href="/dashboard" className="mt-5 inline-block rounded-lg bg-aub-950 px-4 py-2 text-sm font-semibold text-white hover:bg-aub-800">
        Back to Dashboard
      </Link>
    </Card>
  );
}
