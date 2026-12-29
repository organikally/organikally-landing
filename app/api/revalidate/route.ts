// On-demand revalidation (STORE_CONTRACT §2.3). The backend calls this after a
// catalog change (publish/unpublish/archive/price/marketing-flag) to refresh the
// ISR listing + sitemap. The PDP is request-time SSR and needs no revalidation.
//
// Auth: header `x-revalidate-secret` must equal env REVALIDATE_SECRET (else 401).
// Body: { tags?: string[], paths?: string[] }. Default backend payload:
//   { tags:["store-products","store-product:<slug>"], paths:["/store/","/sitemap.xml"] }

import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';

export const dynamic = 'force-dynamic';

// A price or publish change must show on the next visit, not after one more stale page.
// (Next 16's 'max' would serve the old copy once more; so would any number above 0.)
const EXPIRE_NOW = { expire: 0 };

/** Closed when the secret is not set. How long the answer takes says nothing about how close a
 *  guess was; hashing first makes the two the same length, which the comparison needs. */
function allowed(provided: string | null): boolean {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || !provided) return false;
  const hash = (text: string) => createHash('sha256').update(text).digest();
  return timingSafeEqual(hash(provided), hash(secret));
}

export async function POST(request: Request) {
  if (!allowed(request.headers.get('x-revalidate-secret'))) {
    return NextResponse.json({ detail: 'Unauthorized' }, { status: 401 });
  }

  let body: { tags?: unknown; paths?: unknown } = {};
  try {
    body = (await request.json()) as { tags?: unknown; paths?: unknown };
  } catch {
    // Empty/invalid body → fall back to revalidating the listing tag.
    body = {};
  }

  const tags = Array.isArray(body.tags) ? body.tags.filter((t): t is string => typeof t === 'string') : [];
  const paths = Array.isArray(body.paths)
    ? body.paths.filter((p): p is string => typeof p === 'string')
    : [];

  // Belt-and-suspenders: if nothing was supplied, refresh the listing tag so the
  // grid + sitemap (both tagged `store-products`, §2.4) regenerate.
  if (tags.length === 0 && paths.length === 0) {
    revalidateTag('store-products', EXPIRE_NOW);
  } else {
    for (const tag of tags) revalidateTag(tag, EXPIRE_NOW);
    for (const path of paths) revalidatePath(path);
  }

  return NextResponse.json({ revalidated: true, now: new Date().toISOString() });
}
