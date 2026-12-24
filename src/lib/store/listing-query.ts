// Reads the listing filters from a page address (price, stock, search, sort, page) into the
// shape the product list call takes. Pure on purpose: no imports of anything that needs a
// browser or the server.

export type ListingParams = Record<string, string | string[] | undefined>;

export type ListingFilters = {
  min_price?: number;
  max_price?: number;
  availability: 'in_stock' | 'all';
  q?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'featured';
  page: number;
};

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

function number(v: string | string[] | undefined): number | undefined {
  const s = first(v);
  if (s == null || s === '') return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
}

export function readListingFilters(sp: ListingParams): ListingFilters {
  const sort = first(sp.sort);
  const page = Math.trunc(number(sp.page) ?? 1);
  return {
    min_price: number(sp.min_price),
    max_price: number(sp.max_price),
    availability: first(sp.availability) === 'in_stock' ? 'in_stock' : 'all',
    q: first(sp.q) || undefined,
    sort: sort === 'newest' || sort === 'price_asc' || sort === 'price_desc' || sort === 'featured' ? sort : undefined,
    page: Math.max(1, page),
  };
}
