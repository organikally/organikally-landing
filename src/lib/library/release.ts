import { PAGES_PER_DAY, previewAll, startDate } from './config';
import type { ManifestEntry } from './types';

const DAY_MS = 86_400_000;
const IST_OFFSET_MS = 5.5 * 3_600_000;

const todayIst = () => Math.floor((Date.now() + IST_OFFSET_MS) / DAY_MS);

function startDay(): number | null {
  const start = startDate();
  if (!start) return null;
  const ms = Date.parse(`${start}T00:00:00Z`);
  return Number.isNaN(ms) ? null : Math.floor(ms / DAY_MS);
}

/** How many pages, counted from the front of the release queue, are live now. */
export function releasedCount(): number {
  if (previewAll()) return Number.MAX_SAFE_INTEGER;
  const first = startDay();
  if (first === null) return 0;
  return Math.max(0, todayIst() - first + 1) * PAGES_PER_DAY;
}

/** A dated page is live from that day; the rest follow the daily queue. */
export function isLive(e: Pick<ManifestEntry, 'order' | 'date'>): boolean {
  if (previewAll()) return true;
  if (e.date) return Date.parse(`${e.date}T00:00:00Z`) / DAY_MS <= todayIst();
  return e.order < releasedCount();
}

/** ISO date a page goes (or went) live. */
export function releaseDate({ order, date }: Pick<ManifestEntry, 'order' | 'date'>): string {
  if (date) return date;
  const first = startDay() ?? todayIst();
  return new Date((first + Math.floor(order / PAGES_PER_DAY)) * DAY_MS).toISOString().slice(0, 10);
}
