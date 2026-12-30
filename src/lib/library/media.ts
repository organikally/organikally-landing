import data from '@/content/library/media.json';

/** Where the pictures are served from; set this to move them to a CDN or bucket. */
const BASE = process.env.NEXT_PUBLIC_LIBRARY_MEDIA_BASE || '/media/library';

type Panel = { w: number; h: number; alt: string; step?: number; block?: number; ingredients?: boolean };
type Entry = { cover?: string; panels?: Panel[]; ai?: boolean };

export type Figure = { src: string; alt: string; width: number; height: number };

const media = data as Record<string, Entry>;

/** Whether the page's step pictures carry the "created using AI" line. */
export const madeWithAi = (slug: string): boolean => media[slug]?.ai === true;

export function coverMedia(slug: string) {
  const alt = media[slug]?.cover;
  if (!alt) return null;
  const src = `${BASE}/${slug}/cover.webp`;
  return { src, small: `${BASE}/${slug}/cover-640.webp`, alt };
}

/** A page's smaller pictures, placed against its recipe steps, headings or ingredients. */
export function pageFigures(slug: string) {
  const steps: Record<number, Figure> = {};
  const blocks: Record<number, Figure> = {};
  const ingredients: Figure[] = [];
  const rest: Figure[] = [];
  const all = (media[slug]?.panels ?? []).map((p, i) => {
    const figure = { src: `${BASE}/${slug}/${i + 1}.webp`, alt: p.alt, width: p.w, height: p.h };
    if (p.step !== undefined) steps[p.step] = figure;
    else if (p.block !== undefined) blocks[p.block] = figure;
    else if (p.ingredients) ingredients.push(figure);
    else rest.push(figure);
    return figure;
  });
  return { all, steps, blocks, ingredients, rest };
}
