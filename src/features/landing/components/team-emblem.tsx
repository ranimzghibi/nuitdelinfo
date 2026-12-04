/**
 * Deterministic team identity: colour and wave glyph derived from the group
 * name (no stored assets). Used in arenas and leaderboards.
 */
const PALETTES = [
  ["#4de0d0", "#087e95"],
  ["#f3c969", "#ce8a2e"],
  ["#ff7a6b", "#b5543f"],
  ["#5fd3a8", "#1f9f7c"],
  ["#bfe9f1", "#1b4d72"],
];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function TeamEmblem({ name, size = 40 }: { name: string; size?: number }) {
  const h = hash(name);
  const [light, dark] = PALETTES[h % PALETTES.length];
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  const waves = 1 + (h % 3);
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className="shrink-0">
      <defs>
        <linearGradient id={`em-${h}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
      </defs>
      <path d="M20 2 L35 9 V22 C35 30 28 36 20 38 C12 36 5 30 5 22 V9 Z" fill={`url(#em-${h})`} />
      {Array.from({ length: waves }, (_, i) => (
        <path key={i} d={`M9 ${27 + i * 3} q2.75 -2.5 5.5 0 t5.5 0 t5.5 0 t5.5 0`} fill="none" stroke="#071b2c" strokeOpacity="0.45" strokeWidth="1.4" />
      ))}
      <text x="20" y="21" textAnchor="middle" fontSize="11" fontWeight="800" fill="#071b2c" fontFamily="var(--font-archivo), sans-serif">
        {initials}
      </text>
    </svg>
  );
}
