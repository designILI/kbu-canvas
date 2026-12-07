"use client";
// How a student gets their deadline reminders (for the courses they turned on): the red bar on the site,
// an email, and a notification on each phone they turn it on for. Email and phone show only once they are set up
// in Vercel (lib/reminderSetup.ts); in the prototype they show as a preview.
import { useEffect, useState } from "react";
import { AlarmClock, Mail, Share, Smartphone } from "lucide-react";
import { setReminderEmail, useReminderEmail } from "@/lib/reminders";
import { phoneState, testNotification, turnPhoneOff, turnPhoneOn, type PhoneState } from "@/lib/phoneAlerts";
import { useSession } from "./Session";

function Switch({ on, label, onChange }: { on: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <label className="relative inline-flex shrink-0 cursor-pointer">
      <input type="checkbox" role="switch" aria-label={label} checked={on} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span aria-hidden className={`relative h-6 w-11 rounded-full transition peer-focus-visible:ring-2 peer-focus-visible:ring-rose-300 ${on ? "bg-rose-500" : "bg-heather-200"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
      </span>
    </label>
  );
}

function Row({ icon, title, sub, children }: { icon: React.ReactNode; title: string; sub: React.ReactNode; children?: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 py-2.5">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-heather-50 text-heather-700">{icon}</span>
      <span className="min-w-0 flex-1 text-sm">
        <span className="block font-semibold text-aub-950">{title}</span>
        <span className="block text-xs text-heather-600">{sub}</span>
      </span>
      {children}
    </li>
  );
}

export default function ReminderChannels({ email: emailReady, phone: phoneReady }: { email: boolean; phone: boolean }) {
  const session = useSession();
  const email = useReminderEmail();
  const [phone, setPhone] = useState<PhoneState | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const preview = !session.live;

  useEffect(() => {
    void phoneState().then(setPhone);
  }, []);

  async function phoneOn() {
    setBusy(true);
    setMsg(null);
    if (preview) {
      const p = await Notification.requestPermission().catch(() => "denied");
      if (p === "granted") await testNotification().catch(() => setMsg("Couldn't show a sample notification on this device."));
      else setMsg("Notifications weren't allowed on this device.");
    } else {
      const err = await turnPhoneOn();
      if (err) setMsg(err);
      else await testNotification().catch(() => undefined);
    }
    setPhone(await phoneState());
    setBusy(false);
  }
  async function phoneOff() {
    setBusy(true);
    setMsg(await turnPhoneOff());
    setPhone(await phoneState());
    setBusy(false);
  }

  const showEmail = emailReady || preview;
  const showPhone = phoneReady || preview;

  return (
    <div id="how-reminded" className="mt-4 border-t border-heather-100 pt-3">
      <h3 className="text-xs font-bold uppercase tracking-wider text-heather-600">How you&apos;re reminded</h3>
      <ul className="divide-y divide-heather-100">
        <Row icon={<AlarmClock className="h-4 w-4" />} title="On KBU Canvas" sub="A red bar at the top while it's open" />
        {showEmail && (
          <Row icon={<Mail className="h-4 w-4" />} title="Email" sub={email ? "On: an email 30 minutes before" : "Off"}>
            <Switch on={email} label="Email reminders" onChange={(v) => void setReminderEmail(v).then(setMsg)} />
          </Row>
        )}
        {showPhone && (
          <Row
            icon={<Smartphone className="h-4 w-4" />}
            title="Notifications on this device"
            sub={
              phone === "on"
                ? "On for this phone or computer"
                : phone === "blocked"
                  ? "Blocked. Allow notifications for this site in your browser settings"
                  : phone === "install"
                    ? <>On iPhone: tap <Share className="inline h-3 w-3" /> Share → Add to Home Screen, then open KBU Canvas from there</>
                    : phone === "unsupported"
                      ? "This browser can't show notifications"
                      : "Off. Turn on for each phone you use"
            }
          >
            {phone === "on" ? (
              <Switch on label="Notifications on this device" onChange={() => void phoneOff()} />
            ) : phone === "off" ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void phoneOn()}
                className="shrink-0 rounded-lg bg-aub-950 px-3 py-1.5 text-xs font-semibold text-white hover:bg-aub-800 disabled:opacity-50"
              >
                {busy ? "…" : "Turn on"}
              </button>
            ) : null}
          </Row>
        )}
      </ul>
      {preview && (showEmail || showPhone) && <p className="mt-1 text-xs text-heather-500">Prototype: email and phone reminders are sent on the live site.</p>}
      {msg && <p className="mt-1 text-xs font-semibold text-due-600">{msg}</p>}
    </div>
  );
}
