// The farming year behind the shelf: the usual sowing and harvest months across India for the
// crops we sell. They move by a few weeks with the state, the variety and the rain, and the
// page says so. This is general farming knowledge, not a diary of particular farms.

export type Stage = 'sow' | 'grow' | 'cut';
export type Season = 'winter' | 'harvest' | 'summer' | 'monsoon' | 'autumn';

export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export type Crop = {
  key: string;
  /** The plant, as people call it. */
  name: string;
  /** What it becomes on the shelf, and where that is sold. */
  makes: string;
  href: string;
  sow: readonly number[];
  cut: readonly number[];
};

/** Months are 1 to 12. Everything between sowing and cutting is growing. */
export const crops: readonly Crop[] = [
  {
    key: 'mustard',
    name: 'Mustard',
    makes: 'Mustard oil',
    href: '/store/cold-pressed-yellow-mustard-oil-1l/',
    sow: [10, 11],
    cut: [3],
  },
  {
    key: 'khapli',
    name: 'Khapli wheat',
    makes: 'Khapli atta',
    href: '/store/maharashtra-khapli-atta-2kg/',
    sow: [11],
    cut: [3, 4],
  },
  {
    key: 'toor',
    name: 'Toor',
    makes: 'Toor dal',
    href: '/store/organic-toor-arhar-dal-1kg/',
    sow: [6, 7],
    cut: [12, 1, 2],
  },
  {
    key: 'moong',
    name: 'Moong',
    makes: 'Moong dal',
    href: '/store/organic-moong-dal-split-1kg/',
    sow: [6, 7],
    cut: [9, 10],
  },
  {
    key: 'rajma',
    name: 'Rajma',
    makes: 'Rajma',
    href: '/store/organic-rajma-kidney-beans-1kg/',
    sow: [5, 6],
    cut: [9, 10],
  },
  {
    key: 'cane',
    name: 'Sugarcane',
    makes: 'Gur and khand',
    href: '/store/category/sweeteners/',
    sow: [2, 3],
    cut: [11, 12, 1, 2, 3],
  },
];

/** What a crop is doing in a month. Cane is cut and planted again in the same weeks. */
export function stagesIn(crop: Crop, month: number): Stage[] {
  const now: Stage[] = [];
  if (crop.cut.includes(month)) now.push('cut');
  if (crop.sow.includes(month)) now.push('sow');
  if (now.length > 0) return now;
  const from = crop.sow[crop.sow.length - 1]!;
  const length = (crop.cut[0]! - from + 12) % 12;
  const passed = (month - from + 12) % 12;
  return passed < length ? ['grow'] : [];
}

export const seasonOf = (month: number): Season =>
  month === 12 || month <= 2
    ? 'winter'
    : month <= 4
      ? 'harvest'
      : month === 5
        ? 'summer'
        : month <= 9
          ? 'monsoon'
          : 'autumn';

/** One line on the fields for each month, January first. */
export const FIELD_NOTES: readonly string[] = [
  'Mustard is in full flower. Toor is being cut.',
  'Wheat fills its grain. New cane is planted.',
  'Harvest. Mustard first, then the wheat.',
  'The last wheat comes in.',
  'The plains rest in the heat. In the hills, rajma is sown.',
  'First rain. Toor and moong go into wet earth.',
  'Rain, and the last of the monsoon sowing.',
  'Nothing to cut. Everything is green and growing.',
  'Moong and rajma are ready.',
  'Fields are turned over and mustard is sown.',
  'Khapli is sown. Cane cutting starts, so fresh gur is close.',
  'Mustard comes into flower. Toor and cane are being cut.',
];

/** The month it is now in India, 1 to 12. */
export const monthInIndia = (now: Date = new Date()): number =>
  Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', month: 'numeric' }).format(now));
