const CURATED_ACCENTS = [
  '#eab308',
  '#f59e0b',
  '#ff6b35',
  '#ef4444',
  '#f43f5e',
  '#ec4899',
  '#d946ef',
  '#a855f7',
  '#8b5cf6',
  '#6366f1',
  '#3b82f6',
  '#0ea5e9',
  '#06b6d4',
  '#14b8a6',
  '#2dd4bf',
  '#10b981',
  '#22c55e',
  '#84cc16',
  '#d4a373',
  '#fb7185',
  '#38bdf8',
  '#c084fc',
  '#34d399',
  '#fbbf24',
];

function hslToHex(h: number, s: number, l: number): string {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sNorm * Math.min(lNorm, 1 - lNorm);
  const f = (n: number) =>
    lNorm - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x: number) =>
    Math.round(255 * x)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}

/**
 * Picks a vibrant random accent hex color that avoids any colors in `excludeHexes`.
 */
export function pickRandomAccent(excludeHexes: string[] = []): string {
  const excluded = new Set(
    excludeHexes.map((hex) => hex.trim().toLowerCase()).filter(Boolean)
  );

  const available = CURATED_ACCENTS.filter((hex) => !excluded.has(hex.toLowerCase()));
  if (available.length > 0) {
    return available[Math.floor(Math.random() * available.length)];
  }

  for (let i = 0; i < 30; i++) {
    const hue = Math.floor(Math.random() * 360);
    const candidate = hslToHex(hue, 78, 58);
    if (!excluded.has(candidate.toLowerCase())) {
      return candidate;
    }
  }

  return CURATED_ACCENTS[Math.floor(Math.random() * CURATED_ACCENTS.length)];
}
