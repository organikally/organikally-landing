export const kinds = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'mains', label: 'Mains' },
  { key: 'sides', label: 'Snacks and sides' },
  { key: 'sweets', label: 'Sweets' },
  { key: 'pickles', label: 'Pickles' },
  { key: 'drinks', label: 'Drinks' },
] as const;

export type Kind = (typeof kinds)[number]['key'];

/** The store and the kitchen guides name their courses differently. One word for both. */
export function kindOf(course: string | null | undefined): Kind {
  const c = (course ?? '').toLowerCase();
  if (/breakfast/.test(c)) return 'breakfast';
  if (/sweet|dessert/.test(c)) return 'sweets';
  if (/drink|beverage/.test(c)) return 'drinks';
  if (/condiment|pickle/.test(c)) return 'pickles';
  if (/side|salad|snack|starter/.test(c)) return 'sides';
  return 'mains';
}

export const times = [
  { key: 'quick', label: 'Up to 20 min', dial: 20, fits: (m: number) => m <= 20 },
  { key: 'dinner', label: '20 min to an hour', dial: 45, fits: (m: number) => m > 20 && m <= 60 },
  { key: 'slow', label: 'Over an hour', dial: 60, fits: (m: number) => m > 60 },
] as const;

export type TimeKey = (typeof times)[number]['key'];

/** "Murgir Jhol: Bengali Chicken Curry" → the dish, and the rest as a second line. */
export function cardTitle(title: string): { name: string; note: string | null } {
  const m = title.match(/^(.+?)\s*(?::\s*|\s*\(|,\s+)(.+?)\)?$/);
  const name = (m ? m[1]! : title).replace(/\s+recipes?\b/i, '');
  const note = m ? m[2]! : null;
  return { name, note: note ? note.charAt(0).toUpperCase() + note.slice(1) : null };
}
