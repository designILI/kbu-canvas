// Which reminder channels are set up in Vercel (server only). A channel that isn't set up is hidden from students.
import { SUPABASE_URL } from "./supabase/config";

export function reminderSetup() {
  const email = Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
  const phone = Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
  const server = Boolean(SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.CRON_SECRET);
  return { email: email && server, phone: phone && server, server };
}
