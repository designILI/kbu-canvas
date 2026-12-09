"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUnreadCount } from "@/lib/messages";
import { BookOpen, CalendarDays, CircleHelp, CircleUserRound, Inbox, LayoutDashboard, MessageSquarePlus } from "lucide-react";

const ITEMS = [
  { href: "/account", label: "Account", icon: CircleUserRound, match: "/people" },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/courses", label: "Courses", icon: BookOpen },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/inbox", label: "Inbox", icon: Inbox },
  { href: "/help", label: "Help", icon: CircleHelp },
];

/** The dark rail on the left of every page (a top bar on small screens, where all six items fit side by side). */
export default function GlobalRail() {
  const path = usePathname();
  const unread = useUnreadCount();
  // The sign-in page is the front door: no app menu there (its links would only lead back to sign-in).
  if (path.startsWith("/login")) return null;
  return (
    <nav
      aria-label="Main"
      className="flex items-center gap-0.5 bg-aub-950 px-1.5 py-1 md:sticky md:top-0 md:h-screen md:flex-col md:items-stretch md:overflow-visible md:px-0 md:py-3"
    >
      <Link href="/dashboard" className="mr-0.5 flex shrink-0 items-center justify-center rounded-md bg-cream-50 p-1 md:mx-3 md:mb-4 md:mr-3 md:rounded-lg md:p-2" title="KBU Canvas">
        <Image src="/brand/kbu-mark.png" alt="KBU" width={160} height={74} className="h-4 w-auto sm:h-5 md:h-auto md:w-full" priority />
      </Link>
      {ITEMS.map(({ href, label, icon: Icon, match }) => {
        const active = path === href || path.startsWith(href + "/") || (match && path.startsWith(match));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-md px-0 py-1.5 text-[10px] font-semibold tracking-tight sm:text-[11px] sm:tracking-normal md:mx-2 md:flex-none md:px-1 md:py-2.5 ${
              active ? "bg-white/10 text-white" : "text-heather-200 hover:bg-white/5 hover:text-white"
            }`}
          >
            {active && <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded bg-rose-500 md:-left-2 md:bottom-auto md:right-auto md:top-1.5 md:h-[calc(100%-12px)] md:w-1" />}
            <span className="relative">
              <Icon className={`h-5 w-5 ${active ? "text-rose-400" : ""}`} />
              {href === "/inbox" && unread > 0 && (
                <span className="absolute -right-2.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </span>
            <span className="max-w-full truncate">{label}</span>
            {href === "/inbox" && unread > 0 && <span className="sr-only">({unread} new)</span>}
          </Link>
        );
      })}
      {/* Computer: Feedback sits in the menu (the form is in FeedbackButton); phones have a small round button instead. */}
      {!path.startsWith("/login") && !path.startsWith("/auth") && (
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event("kbu:feedback"))}
          aria-haspopup="dialog"
          className="relative hidden shrink-0 flex-col items-center gap-1 rounded-md px-3 py-1.5 text-[11px] font-semibold text-heather-200 hover:bg-white/5 hover:text-white md:mx-2 md:mt-auto md:mb-2 md:flex md:py-2.5"
        >
          <MessageSquarePlus className="h-5 w-5" />
          Feedback
        </button>
      )}
    </nav>
  );
}
