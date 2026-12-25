export type Section = 'guides' | 'benefits' | 'compare' | 'research' | 'answers' | 'recipes';

export type LibraryBlock =
  | { type: 'p'; text: string }
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'table'; caption?: string; head: string[]; rows: string[][] }
  | { type: 'tip'; text: string };

export type LibraryRecipe = {
  prepMin: number;
  cookMin: number;
  servings: number;
  cuisine?: string;
  course?: string;
  ingredients: Array<{ group?: string; items: string[] }>;
  steps: string[];
};

export type LibraryPage = {
  slug: string;
  section: Section;
  topic: string;
  title: string;
  seoTitle: string;
  description: string;
  keyword: string;
  keywords: string[];
  intro: string;
  body: LibraryBlock[];
  faq: Array<{ q: string; a: string }>;
  sources: string[];
  related: string[];
  recipe: LibraryRecipe | null;
};

/** The light row used for listings, links and the sitemap. */
export type ManifestEntry = {
  slug: string;
  section: Section;
  topic: string;
  title: string;
  description: string;
  keyword: string;
  /** position in the release queue, 0-based */
  order: number;
  /** set on pages published by hand: the India date they went live */
  date?: string;
};
