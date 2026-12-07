"use client";

import { useState } from "react";
import { ChevronsDownUp, ChevronsUpDown } from "lucide-react";

/** Opens or closes every <details> inside the element with id `target`. */
export default function ExpandAll({ target }: { target: string }) {
  const [open, setOpen] = useState(false);
  function toggle() {
    const next = !open;
    document.getElementById(target)?.querySelectorAll("details").forEach((d) => (d.open = next));
    setOpen(next);
  }
  return (
    <button
      type="button"
      onClick={toggle}
      className="inline-flex items-center gap-1.5 rounded-lg border border-heather-200 bg-white px-3 py-1.5 text-sm font-semibold text-heather-700 hover:bg-heather-50"
    >
      {open ? <ChevronsDownUp className="h-4 w-4" /> : <ChevronsUpDown className="h-4 w-4" />}
      {open ? "Close all" : "Open all"}
    </button>
  );
}
