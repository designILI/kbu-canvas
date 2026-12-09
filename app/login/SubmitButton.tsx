"use client";
// A form button that says "Sending…" and can't be pressed twice while the form is on its way (slow data).
import { useFormStatus } from "react-dom";

export default function SubmitButton({ children, busy, className }: { children: React.ReactNode; busy: string; className: string }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} aria-busy={pending} className={`${className} disabled:cursor-wait disabled:opacity-60`}>
      {pending ? busy : children}
    </button>
  );
}
