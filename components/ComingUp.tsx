import { CalendarDays, MapPin } from "lucide-react";
import type { CalendarEvent } from "@/lib/types";
import { time, weekdayDate } from "@/lib/format";
import { ToConfirmFlag } from "./ui";

export default function ComingUp({ events }: { events: CalendarEvent[] }) {
  if (!events.length) return <p className="text-sm text-heather-600">Nothing coming up.</p>;
  return (
    <ul className="space-y-3">
      {events.map((e) => (
        <li key={e.id} className="flex gap-3">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-heather-100 text-heather-700">
            <CalendarDays className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold leading-snug">
              {e.title} {e.confirm && <ToConfirmFlag id={e.confirm} />}
            </span>
            <span className="block text-xs text-heather-700">
              {weekdayDate(e.when)} · {time(e.when)}
            </span>
            <span className="flex items-center gap-1 text-xs text-heather-600">
              <MapPin className="h-3 w-3" /> {e.where}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
