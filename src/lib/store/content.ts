// What staff edit on the admin's Website screen (GET /store/content): banners, the top strip,
// menus, home page sections, questions and answers, links and delivery wording.
//
// The values here are the fallback: what the site shows when the server cannot be read, or an
// older server has no such call. Pure on purpose, so it runs under node:test.

import { faqs } from '../../content/faqs.ts';
import { departments } from '../site.ts';
import { KHAPLI_PATH } from './khapli.ts';
import { NO_TRACKING, readTracking, type Tracking } from '../tracking.ts';

export type Banner = {
  id: string;
  title: string;
  body: string;
  cta_label: string;
  cta_href: string;
  image_url: string;
  phone_image_url?: string | null;
  /**
   * A silent film that starts and ends on the still picture. Browsers keep media for a week, so a
   * new cut needs a new file name.
   */
  film_url?: string | null;
  phone_film_url?: string | null;
  alt: string;
  /** The banner's own plain left side, so the words can sit on it on phones too. */
  ground: string;
};

export type Department = {
  name: string;
  label: string;
  hidden?: boolean;
  image_url?: string | null;
  intro?: string | null;
};

export const SECTION_KEYS = [
  'departments',
  'starters',
  'meal_tabs',
  'snack_stall',
  'household',
  'stories',
  'kitchen',
  'family_film',
  'delivery',
  'club',
] as const;

export type Sections = Record<(typeof SECTION_KEYS)[number], boolean>;

export type StoreContent = {
  announcements: { text: string; href: string | null }[];
  banners: Banner[];
  departments: Department[];
  sections: Sections;
  /** Product slugs for "Start with these". */
  starters: string[];
  faqs: { q: string; a: string }[];
  links: {
    whatsapp_number: string | null;
    instagram: string | null;
    facebook: string | null;
    youtube: string | null;
  };
  delivery: { dispatch: string; transit: string; refund: string };
  closed_message: string | null;
  /** Visitor counting IDs staff set. Both empty means nothing is loaded and no banner shows. */
  tracking: Tracking;
};

export const FALLBACK_CONTENT: StoreContent = {
  announcements: [],
  banners: [
    {
      id: 'range',
      title: 'Poori rasoi, ek hi jagah.',
      body: 'Dals, atta, cold-pressed oil, gur and khand.',
      cta_label: 'Shop everything',
      cta_href: '/store/',
      image_url: '/media/home2/film/khet-se-rasoi-wide-v1.webp',
      phone_image_url: '/media/home2/film/khet-se-rasoi-phone-v1.webp',
      film_url: '/media/home2/film/khet-se-rasoi-wide-v2.mp4',
      phone_film_url: '/media/home2/film/khet-se-rasoi-phone-v2.mp4',
      ground: '#E9DCCB',
      alt: 'Khapli atta, toor dal, rajma, masoor malka, desi khand and mustard oil on a carved wooden table',
    },
    {
      id: 'sankranti',
      title: 'Sankranti ki khichdi.',
      body: 'Urad, moong and gur for the harvest table.',
      cta_label: 'Shop dals',
      cta_href: '/store/category/pulses/',
      image_url: '/media/home2/banner-sankranti.webp',
      ground: '#A9D6FD',
      alt: 'Khichdi, til laddoos and jaggery on a rooftop with kites flying',
    },
    {
      id: 'khapli',
      title: 'Phooli hui khapli roti.',
      body: 'Stone-ground khapli atta, in 2 kg and 5 kg.',
      cta_label: 'See khapli atta',
      cta_href: KHAPLI_PATH,
      image_url: '/media/home2/banner-khapli.webp',
      ground: '#E6CBA6',
      alt: 'A puffed khapli roti on a tawa beside a bag of Maharashtra khapli atta',
    },
  ],
  departments: departments.map((d) => ({ name: d.key, label: d.label })),
  sections: Object.fromEntries(SECTION_KEYS.map((k) => [k, true])) as Sections,
  starters: [
    'organic-toor-arhar-dal-1kg',
    'maharashtra-khapli-atta-5kg',
    'cold-pressed-yellow-mustard-oil-1l',
    'organic-rajma-kidney-beans-1kg',
    'desi-khand-raw-cane-sugar-1kg',
    'organic-moong-dal-split-1kg',
  ],
  faqs,
  links: { whatsapp_number: null, instagram: null, facebook: null, youtube: null },
  delivery: {
    dispatch: '1–2 business days',
    transit: '2–7 business days',
    refund: '5–7 business days',
  },
  closed_message: null,
  tracking: NO_TRACKING,
};

/** Our computer-made banner film. A film staff put in its place does not get the "AI" line. */
export const isAiFilm = (url: string | null | undefined) => /\/khet-se-rasoi-/.test(url ?? '');

const list = <T>(v: unknown, fallback: T[], ok: (x: T) => boolean): T[] =>
  Array.isArray(v) ? (v as T[]).filter((x) => x != null && ok(x)) : fallback;
const text = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

/** A server answer, with the fallback for any part that is missing or odd. */
export function readContent(raw: unknown): StoreContent {
  if (!raw || typeof raw !== 'object') return FALLBACK_CONTENT;
  const o = raw as Partial<StoreContent>;
  const f = FALLBACK_CONTENT;
  const words = (v: unknown, or: string) => (text(v) ? v : or);
  return {
    announcements: list(o.announcements, f.announcements, (a) => text(a.text)),
    banners: list(o.banners, f.banners, (b) => text(b.title) && text(b.image_url)),
    departments: list(o.departments, f.departments, (d) => text(d.name) && text(d.label)),
    sections: { ...f.sections, ...o.sections },
    starters: list(o.starters, f.starters, text),
    faqs: list(o.faqs, f.faqs, (x) => text(x.q) && text(x.a)),
    links: { ...f.links, ...o.links },
    delivery: {
      dispatch: words(o.delivery?.dispatch, f.delivery.dispatch),
      transit: words(o.delivery?.transit, f.delivery.transit),
      refund: words(o.delivery?.refund, f.delivery.refund),
    },
    closed_message: text(o.closed_message) ? o.closed_message : null,
    tracking: readTracking(o.tracking),
  };
}

/** "2–7 business days" → "2–7 days", for the big figures at the top of a policy page. */
export const shortDays = (wording: string) => wording.replace(/\s+(business|working)(?=\s+days?)/i, '');

/** The social pages that are filled in, ready to list as links. */
export function socialLinks(links: StoreContent['links']): { label: string; href: string }[] {
  return [
    ['Instagram', links.instagram],
    ['Facebook', links.facebook],
    ['YouTube', links.youtube],
    ['WhatsApp', links.whatsapp_number ? `https://wa.me/${links.whatsapp_number}` : null],
  ].flatMap(([label, href]) => (href ? [{ label: label!, href }] : []));
}
