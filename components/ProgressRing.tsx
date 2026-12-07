export default function ProgressRing({ done, total, size = 88 }: { done: number; total: number; size?: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const part = total ? done / total : 0;
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" role="img" aria-label={`${done} of ${total} done`}>
      <circle cx="40" cy="40" r={r} fill="none" stroke="#ebe5ef" strokeWidth="8" />
      <circle
        cx="40"
        cy="40"
        r={r}
        fill="none"
        stroke="#c48397"
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={`${c * part} ${c}`}
        transform="rotate(-90 40 40)"
      />
      <text x="40" y="38" textAnchor="middle" className="fill-aub-950" style={{ font: "700 18px var(--font-display)" }}>
        {done}/{total}
      </text>
      <text x="40" y="53" textAnchor="middle" className="fill-heather-600" style={{ font: "600 9px var(--font-sans)" }}>
        done
      </text>
    </svg>
  );
}
