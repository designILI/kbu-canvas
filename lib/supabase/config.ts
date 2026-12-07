// The two values pasted into Vercel (Project → Settings → Environment Variables). Both are safe to be public:
// the database's access rules decide what each person may see. Without them the app runs as the prototype.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const isLive = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
