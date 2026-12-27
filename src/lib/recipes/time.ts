/** 35 → "35 min", 105 → "1 h 45 min". */
export function timeLabel(min: number): string {
  if (min < 60) return `${min} min`;
  const rest = min % 60;
  return `${Math.floor(min / 60)} h${rest ? ` ${rest} min` : ''}`;
}

/** The longest wait written in a step: "1 minute, then 10 to 12 minutes" → { from: 10, to: 12 }. */
export function stepTime(text: string): { from: number; to: number } | null {
  let longest: { from: number; to: number } | null = null;
  for (const m of text.matchAll(
    /(\d+)(?:\s*(?:–|-|to|or)\s*(\d+))?(?:\s+more)?[\s-]*(minutes?|mins?|hours?)\b/gi,
  )) {
    const unit = /^h/i.test(m[3]!) ? 60 : 1;
    const from = Number(m[1]) * unit;
    const to = Number(m[2] ?? m[1]) * unit;
    if (!longest || to > longest.to) longest = { from, to };
  }
  return longest;
}

export const stepTimeLabel = ({ from, to }: { from: number; to: number }) => {
  if (from === to) return timeLabel(from);
  return from >= 60 ? `${from / 60} to ${to / 60} h` : `${from} to ${to} min`;
};

/** 75 seconds → "1:15". */
export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
