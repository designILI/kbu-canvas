// The programme office's phone number, shown wherever someone may be stuck (sign-in, Help, "not added yet").
export const OFFICE_PHONE = "+91 74783 19561";
export const OFFICE_TEL = "tel:+917478319561";

// The 6-digit sign-in code: on once the Supabase email templates include {{ .Token }} (Vercel: NEXT_PUBLIC_SIGNIN_CODE = on).
// Until then the sign-in email has only the link, so the pages talk about the link only.
export const SIGNIN_CODE = process.env.NEXT_PUBLIC_SIGNIN_CODE === "on";
