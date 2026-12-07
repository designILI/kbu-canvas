// A band of overlapping mountains in KBU colours, echoing the logo. Each course gets
// its own arrangement (palette 0–5) so cards are easy to tell apart.
const COLOURS = {
  aub: "#1e0e2a",
  heather: "#6f5c7b",
  rose: "#c48397",
  cream: "#f2ead3",
  peach: "#fedac2",
  lilac: "#a593b1",
};

const SETS: string[][] = [
  [COLOURS.heather, COLOURS.aub, COLOURS.rose, COLOURS.cream],
  [COLOURS.aub, COLOURS.rose, COLOURS.heather, COLOURS.peach],
  [COLOURS.rose, COLOURS.heather, COLOURS.aub, COLOURS.cream],
  [COLOURS.lilac, COLOURS.heather, COLOURS.cream, COLOURS.aub],
  [COLOURS.heather, COLOURS.peach, COLOURS.aub, COLOURS.rose],
  [COLOURS.aub, COLOURS.lilac, COLOURS.rose, COLOURS.cream],
];

export default function MountainBand({ palette = 0, className = "", sky }: { palette?: number; className?: string; sky?: string }) {
  const [a, b, c, d] = SETS[palette % SETS.length];
  const shift = (palette % 3) * 18;
  return (
    <svg viewBox="0 0 300 100" preserveAspectRatio="none" className={className} aria-hidden="true">
      <rect width="300" height="100" fill={sky ?? "#f6f3f8"} />
      <polygon points={`${-20 + shift},100 ${60 + shift},18 ${150 + shift},100`} fill={a} />
      <polygon points={`${70 + shift},100 ${70 + shift},10 ${170 + shift},70 ${170 + shift},100`} fill={b} opacity="0.95" />
      <polygon points={`${110 - shift / 2},100 ${195 - shift / 2},34 ${290 - shift / 2},100`} fill={c} />
      <polygon points="215,100 300,12 300,100" fill={b} />
      <polygon points={`${10 + shift},100 ${40 + shift},70 ${95 + shift},100`} fill={d} />
      <polygon points="190,100 240,64 270,100" fill={d} />
    </svg>
  );
}
