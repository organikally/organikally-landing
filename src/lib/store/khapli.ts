// The khapli atta page. It is the one page for the search "khapli atta", so every link
// that says "khapli atta" points here. No product may use the slug "khapli-atta": this
// fixed page would hide it.
//
// Pure on purpose (no browser or server imports), so it runs under node:test.

export const KHAPLI_PATH = '/store/khapli-atta/';

/** A product or page about khapli, by its name or slug. */
export const isKhapli = (text: string): boolean => /khapli/i.test(text);

/** 250 g of atta makes 8 rotis in our khapli roti recipe. */
export const ROTI_GRAMS = 250 / 8;
export const ROTIS_PER_PERSON = 4;

/** "5 kg" → 5, "500 g" → 0.5. Null when the label says neither. */
export function packKg(label: string | null | undefined): number | null {
  const m = /^\s*(\d+(?:\.\d+)?)\s*(kg|g)\s*$/i.exec(label ?? '');
  if (!m) return null;
  const n = Number(m[1]) / (m[2]!.toLowerCase() === 'g' ? 1000 : 1);
  return n > 0 ? n : null;
}

export const perKgPaise = (pricePaise: number, kg: number): number => Math.round(pricePaise / kg);

/** What the flour in one roti costs. */
export const perRotiPaise = (pricePaise: number, kg: number): number =>
  Math.round((pricePaise * ROTI_GRAMS) / (kg * 1000));

export const gramsADay = (people: number): number => people * ROTIS_PER_PERSON * ROTI_GRAMS;

/** Whole days, to the nearest day, that a pack feeds this many people. */
export const daysLasting = (kg: number, people: number): number =>
  Math.round((kg * 1000) / gramsADay(people));
