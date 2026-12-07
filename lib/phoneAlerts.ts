"use client";
// Phone (and computer) notifications for deadline reminders, per device: the student turns them on on each phone.
// The device's push address is saved in push_subscriptions (0009, only their own); the server sends through it.
import { db } from "./supabase/client";

export const VAPID_PUBLIC = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

export type PhoneState = "on" | "off" | "blocked" | "install" | "unsupported";

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const installed = () => window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

function key(b64: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function registration() {
  return (await navigator.serviceWorker.getRegistration("/")) ?? navigator.serviceWorker.register("/sw.js", { scope: "/" });
}

/** Where this device stands. */
export async function phoneState(): Promise<PhoneState> {
  if (typeof window === "undefined") return "unsupported";
  const can = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  if (!can) return isIos() && !installed() ? "install" : "unsupported";
  if (Notification.permission === "denied") return "blocked";
  const reg = await navigator.serviceWorker.getRegistration("/");
  const sub = await reg?.pushManager.getSubscription();
  return sub && Notification.permission === "granted" ? "on" : "off";
}

/** Ask the phone for permission and save its push address. Resolves to an error message, or null. */
export async function turnPhoneOn(): Promise<string | null> {
  if (!VAPID_PUBLIC) return "Phone notifications aren't set up yet.";
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return "Notifications weren't allowed. You can allow them in your browser's settings for this site.";
  try {
    const reg = await registration();
    await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key(VAPID_PUBLIC) }));
    const j = sub.toJSON();
    const { error } = await db()
      .from("push_subscriptions")
      .upsert({ endpoint: sub.endpoint, p256dh: j.keys?.p256dh ?? "", auth: j.keys?.auth ?? "" }, { onConflict: "endpoint" });
    if (error) return "Couldn't save this phone. Please try again.";
    return null;
  } catch {
    return "This browser couldn't turn on notifications. Try Chrome on Android, or Safari on iPhone after Add to Home Screen.";
  }
}

export async function turnPhoneOff(): Promise<string | null> {
  const reg = await navigator.serviceWorker.getRegistration("/");
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return null;
  await db().from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
  await sub.unsubscribe().catch(() => undefined);
  return null;
}

/** A sample notification on this device, so the student sees what a reminder looks like. */
export async function testNotification() {
  const reg = await registration();
  await navigator.serviceWorker.ready;
  await reg.showNotification("Due in 30 min: Your reading response", {
    body: "This is how a deadline reminder will look on this device.",
    icon: "/icons/icon-192.png",
    data: { url: "/calendar" },
  });
}

export { isIos };
