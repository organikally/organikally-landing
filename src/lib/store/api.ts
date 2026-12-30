// Server-side storefront API client (STORE_CONTRACT §2.4 wiring).
// Used by server components / route handlers ONLY — reads the server-only API_BASE.
// Marketing-side reads (legal details, policy numbers, recipes, the sitemap) are resilient:
// on a failure they return a safe fallback so those pages never crash when the backend is
// down. The SHOP reads (product list, product page) are the opposite on purpose: a failure
// throws, so a page that is cached keeps its last good copy instead of being replaced by a
// cached "no products" page. See StoreUnavailableError.
//
// Server-only by convention: reads the server-only `API_BASE` and is imported solely
// from server components / route handlers (never from a `'use client'` module).

import { cache } from 'react';
import { named } from './named.ts';
import type {
  Paginated,
  StorefrontProduct,
  StorefrontProductDetail,
  StoreCategory,
  StoreConfig,
  SitemapEntry,
  RecipeCard,
  RecipeDetail,
  RecipeType,
  ReviewsPage,
  MembershipPlan,
  MembershipView,
  LegalDetails,
  PolicyValues,
  SitemapCategory,
} from './types';
import { apiBaseProblems } from '../../../scripts/api-base-check.mjs';
import { FALLBACK_POLICY, readPolicy, type PolicyNumbers } from './policy-values.ts';
import { categorySlug } from './categories.ts';
import { readContent, type StoreContent } from './content.ts';

// Server-only base (e.g. https://api.organikaly.com/api/v1). Falls back to the
// public base, then to a local dev default, so a build without env still succeeds.
export const API_BASE =
  process.env.API_BASE ?? process.env.NEXT_PUBLIC_API_BASE ?? 'http://localhost:8000/api/v1';

const PRODUCTS_TAG = 'store-products';
/** Delivery fee, legal details, the Club plan. The server refreshes this tag when staff save them. */
const SETTINGS_TAG = 'store-settings';

/** Plain values only: they are passed on as text. */
type FetchOpts = { cache?: RequestCache; next?: { tags?: string[]; revalidate?: number } };

/**
 * The shop could not be read just now (server down, slow, or answering with an error).
 * Thrown by the shop reads instead of returning an empty list, so Next keeps serving the
 * last good copy of a cached page and shows the shop's error screen otherwise.
 */
export class StoreUnavailableError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = 'StoreUnavailableError';
    this.status = status;
  }
}

/** True while `next build` is collecting pages (there may be no server to read from yet). */
export function isBuildPhase(): boolean {
  return process.env.NEXT_PHASE === 'phase-production-build';
}

function assertBaseUsable(): void {
  // A live server that has lost its address would call localhost and see an empty shop.
  const problems = apiBaseProblems({
    SITE_ENV: process.env.SITE_ENV,
    VERCEL_ENV: process.env.VERCEL_ENV,
    API_BASE: process.env.API_BASE,
    NEXT_PUBLIC_API_BASE: process.env.NEXT_PUBLIC_API_BASE,
  });
  if (problems.length > 0)
    throw new StoreUnavailableError(`Store server address is wrong. ${problems[0]}`);
}

type Answer = { ok: boolean; status: number; body: string };

/**
 * One visit asks the server for the same thing once, however many parts of the page need it.
 * Next shares repeated fetches by itself, but not when they carry a time limit, and ours must:
 * a server that hangs must not hang the page with it. (A build reads many pages at once, so it
 * waits longer.) `cache` lasts for one visit only, so nothing is kept for the next visitor.
 * It compares its arguments by value, so the options are passed as text.
 */
const readOnce = cache(async (path: string, options: string): Promise<Answer> => {
  const res = await fetch(`${API_BASE}${path}`, {
    ...(JSON.parse(options) as FetchOpts),
    signal: AbortSignal.timeout(isBuildPhase() ? 20_000 : 6_000),
  });
  // A body that breaks off reads as empty, which is not valid JSON: the callers treat it as such.
  return { ok: res.ok, status: res.status, body: res.ok ? await res.text().catch(() => '') : '' };
});

const read = (path: string, opts: FetchOpts): Promise<Answer> =>
  readOnce(path, JSON.stringify(opts));

/** Every caller gets its own copy, so one part of a page cannot change what another part shows. */
const parse = <T>(answer: Answer): T => named(JSON.parse(answer.body) as T);

/** Like getJson, but a failure throws (a 404 can map to null when `notFoundIsNull`). */
async function getJsonStrict<T>(
  path: string,
  opts: FetchOpts,
  notFoundIsNull = false,
): Promise<T | null> {
  assertBaseUsable();
  let res: Answer;
  try {
    res = await read(path, opts);
  } catch {
    throw new StoreUnavailableError('The store server could not be reached.');
  }
  if (res.status === 404 && notFoundIsNull) return null;
  if (!res.ok)
    throw new StoreUnavailableError(`The store server answered ${res.status}.`, res.status);
  try {
    return parse<T>(res);
  } catch {
    throw new StoreUnavailableError(
      'The store server sent an answer we could not read.',
      res.status,
    );
  }
}

async function getJson<T>(path: string, opts: FetchOpts, fallback: T): Promise<T> {
  try {
    const res = await read(path, opts);
    if (!res.ok) return fallback;
    return parse<T>(res);
  } catch {
    // Backend unreachable (e.g. during a build with no API). Degrade gracefully.
    return fallback;
  }
}

export type ProductQuery = {
  category?: string;
  min_price?: number;
  max_price?: number;
  availability?: 'in_stock' | 'all';
  q?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'featured';
  page?: number;
  page_size?: number;
};

function productSearchParams(query: ProductQuery): string {
  const sp = new URLSearchParams();
  if (query.category) sp.set('category', query.category);
  if (query.min_price != null) sp.set('min_price', String(query.min_price));
  if (query.max_price != null) sp.set('max_price', String(query.max_price));
  if (query.availability) sp.set('availability', query.availability);
  if (query.q) sp.set('q', query.q);
  if (query.sort) sp.set('sort', query.sort);
  if (query.page) sp.set('page', String(query.page));
  if (query.page_size) sp.set('page_size', String(query.page_size));
  const s = sp.toString();
  return s ? `?${s}` : '';
}

/**
 * §5.2 listing — ISR + on-demand (tagged `store-products`).
 * A failure throws StoreUnavailableError: it never answers with an empty list, because an
 * empty list would be cached and shown as "no products" until the next refresh.
 */
export async function getProducts(query: ProductQuery = {}): Promise<Paginated<StorefrontProduct>> {
  const page = await getJsonStrict<Paginated<StorefrontProduct>>(
    `/store/products${productSearchParams(query)}`,
    { next: { tags: [PRODUCTS_TAG], revalidate: 300 } },
  );
  if (!page || !Array.isArray(page.items))
    throw new StoreUnavailableError('The product list came back in an unexpected shape.');
  return page;
}

/**
 * §5.2 PDP — request-time SSR; product fetch is `no-store` so stock/price are fresh.
 * Null only when the server says the product does not exist (404). Any other failure
 * throws, so a server hiccup is never shown to people and search engines as "not found".
 * `cache` makes the page and its title share one read.
 */
export const getProduct = cache(
  (slug: string): Promise<StorefrontProductDetail | null> =>
    getJsonStrict<StorefrontProductDetail>(
      `/store/products/${encodeURIComponent(slug)}`,
      { cache: 'no-store' },
      true,
    ),
);

export async function getRelated(slug: string): Promise<StorefrontProduct[]> {
  const data = await getJson<{ items: StorefrontProduct[] }>(
    `/store/products/${encodeURIComponent(slug)}/related`,
    { next: { tags: [PRODUCTS_TAG], revalidate: 300 } },
    { items: [] },
  );
  return data.items ?? [];
}

/** Banners, menus and the other wording staff edit. Falls back to what the site shipped with. */
export const getStoreContent = cache(async (): Promise<StoreContent> =>
  readContent(
    await getJson<unknown>(
      `/store/content`,
      { next: { tags: [SETTINGS_TAG], revalidate: 300 } },
      null,
    ),
  ),
);

/**
 * One product for a page that is built ahead and refreshed (the nutrition page a pack's code
 * opens). Null when it cannot be read, so that page can still show the figures it shipped with.
 */
export const getProductForFacts = (slug: string): Promise<StorefrontProductDetail | null> =>
  getJson<StorefrontProductDetail | null>(
    `/store/products/${encodeURIComponent(slug)}`,
    { next: { tags: [PRODUCTS_TAG, `store-product:${slug}`], revalidate: 300 } },
    null,
  );

export async function getCategories(): Promise<StoreCategory[]> {
  const data = await getJson<{ items: StoreCategory[] }>(
    `/store/categories`,
    { next: { tags: [PRODUCTS_TAG], revalidate: 300 } },
    { items: [] },
  );
  return data.items ?? [];
}

/** The category list for the category pages: a failure throws instead of reading as "no such category". */
export async function getCategoriesStrict(): Promise<StoreCategory[]> {
  const data = await getJsonStrict<{ items: StoreCategory[] }>(`/store/categories`, {
    next: { tags: [PRODUCTS_TAG], revalidate: 300 },
  });
  return data?.items ?? [];
}

export async function getStoreConfig(): Promise<StoreConfig | null> {
  return getJson<StoreConfig | null>(
    `/store/config`,
    { next: { tags: [SETTINGS_TAG], revalidate: 300 } },
    null,
  );
}

/** §2.4 / §10 — sitemap source; tagged `store-products` so publish revalidates it. */
export async function getSitemapEntries(): Promise<SitemapEntry[]> {
  const data = await getJson<{ items: SitemapEntry[] }>(
    `/store/sitemap`,
    { next: { tags: [PRODUCTS_TAG], revalidate: 3600 } },
    { items: [] },
  );
  return data.items ?? [];
}

/**
 * The category pages for the sitemap. The newer server lists them in the same answer as the
 * products; the older one does not, so they are worked out from the category list.
 */
export async function getSitemapCategories(): Promise<SitemapCategory[]> {
  const data = await getJson<{ items: SitemapEntry[]; categories?: SitemapCategory[] }>(
    `/store/sitemap`,
    { next: { tags: [PRODUCTS_TAG], revalidate: 3600 } },
    { items: [] },
  );
  if (Array.isArray(data.categories)) return data.categories;
  const cats = await getCategories();
  return cats.map((c) => ({ slug: categorySlug(c), updated_at: c.updated_at ?? null }));
}

/**
 * Shipping fee, free-shipping line and return window for the policy pages, the FAQ and the
 * checkout. Refreshed every 5 minutes. Falls back to the last known settings when the
 * call fails or the older server has no such call, so those pages always render.
 */
export async function getPolicyNumbers(): Promise<PolicyNumbers> {
  const raw = await getJson<PolicyValues | null>(
    `/store/policy-values`,
    { next: { tags: [SETTINGS_TAG], revalidate: 300 } },
    null,
  );
  return readPolicy(raw, FALLBACK_POLICY);
}

/** Reviews for a PDP. Staff approve them first, so a minute's delay is fine. */
export function getProductReviews(slug: string, page = 1): Promise<ReviewsPage> {
  return getJson(
    `/store/products/${encodeURIComponent(slug)}/reviews?page=${page}&page_size=10`,
    { next: { tags: [PRODUCTS_TAG], revalidate: 60 } },
    {
      items: [],
      total: 0,
      page: 1,
      page_size: 0,
      summary: { average: null, count: 0, histogram: {} },
    },
  );
}

// ---------------------------------------------------------------------------
// Recipes (RECIPES CONTRACT §2) — tagged `recipes`; an admin publish hits the
// /api/revalidate hook with that tag so pages refresh on demand.
const RECIPES_TAG = 'recipes';

export type RecipeQuery = {
  type?: string;
  q?: string;
  page?: number;
  page_size?: number;
};

export function getRecipes(query: RecipeQuery = {}): Promise<Paginated<RecipeCard>> {
  const sp = new URLSearchParams();
  if (query.type) sp.set('type', query.type);
  if (query.q) sp.set('q', query.q);
  if (query.page) sp.set('page', String(query.page));
  if (query.page_size) sp.set('page_size', String(query.page_size));
  const s = sp.toString();
  return getJson(
    `/store/recipes${s ? `?${s}` : ''}`,
    { next: { tags: [RECIPES_TAG], revalidate: 300 } },
    { items: [], total: 0, page: 1, page_size: 0 },
  );
}

export async function getRecipeTypes(): Promise<RecipeType[]> {
  const data = await getJson<{ items: RecipeType[] }>(
    `/store/recipes/types`,
    { next: { tags: [RECIPES_TAG], revalidate: 300 } },
    { items: [] },
  );
  return data.items ?? [];
}

export function getRecipe(slug: string): Promise<RecipeDetail | null> {
  return getJson<RecipeDetail | null>(
    `/store/recipes/${encodeURIComponent(slug)}`,
    { next: { tags: [RECIPES_TAG], revalidate: 300 } },
    null,
  );
}

export async function getRecipeSitemapEntries(): Promise<SitemapEntry[]> {
  const data = await getJson<{ items: SitemapEntry[] }>(
    `/store/recipes/sitemap`,
    { next: { tags: [RECIPES_TAG], revalidate: 3600 } },
    { items: [] },
  );
  return data.items ?? [];
}

// ---------------------------------------------------------------------------
// Organikally Club membership plan (MEMBERSHIP_CONTRACT §7). GET /store/membership
// is public and returns the plan for everyone; the server never carries a customer
// token, so it only reads `.plan`. If the backend is down (e.g. a build with no API)
// we fall back to the seeded default plan so `/store/membership` always renders.
// The bare INR / pct fields below mirror the backend's display-only derivations
// (price = price_paise / 100; member_discount_pct = member_discount_bps / 100).
export const DEFAULT_MEMBERSHIP_PLAN: MembershipPlan = {
  id: '',
  name: 'Organikally Club',
  slug: 'organikaly-club',
  price_paise: 120000,
  price: 1200,
  duration_days: 365,
  free_delivery_for_members: true,
  member_discount_bps: 1200,
  member_discount_pct: 12,
  coin_earn_paise_per_coin: 1000,
  member_earn_multiplier_pct: 200,
  coin_redeem_value_paise: 100,
  non_member_redeem_pct: 50,
  max_redeem_pct_of_order: 20,
  welcome_coins: 200,
  benefits: [
    'Free delivery on every order',
    'Up to 12% member savings, every day',
    'Earn Organikally Coins 2x faster',
    'Redeem coins at full value',
    'Early access to launches and sales',
    'Member-only pack sizes',
    'Seasonal gifts and birthday treats',
  ],
  active: true,
};

export async function getMembershipPlan(): Promise<MembershipPlan> {
  const view = await getJson<MembershipView | null>(
    `/store/membership`,
    { next: { tags: [SETTINGS_TAG], revalidate: 300 } },
    null,
  );
  return view?.plan ?? DEFAULT_MEMBERSHIP_PLAN;
}

/**
 * The seller's legal and contact details (GET /store/legal) for the footer, contact and
 * policy pages. Refreshed every 5 minutes. Returns null when the server cannot be
 * reached or answers badly, and each missing field is null too: callers then keep their
 * placeholder text.
 */
export function getLegal(): Promise<LegalDetails | null> {
  return getJson<LegalDetails | null>('/store/legal', { next: { tags: [SETTINGS_TAG], revalidate: 300 } }, null);
}
