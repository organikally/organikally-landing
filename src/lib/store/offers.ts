// Automatic offers, as the cart shows them: "Add ₹120 more for Festive 10% off". The server
// decides what an order really gets; this only tells the shopper what is near.

import { rupees } from '../../components/market/money.ts';
import type { PublicOffer, Serviceability } from './types.ts';

/**
 * The live offer with a minimum order that this cart has not reached yet, nearest first.
 * Only offers for the whole shop count: for one category or product the cart screen cannot
 * tell whether the right items are in it.
 */
export function nearestOffer(
  offers: PublicOffer[],
  paidPaise: number,
): { offer: PublicOffer; gapPaise: number } | null {
  let best: { offer: PublicOffer; gapPaise: number } | null = null;
  for (const offer of offers) {
    const min = offer.min_order_value_paise ?? 0;
    if (offer.applies_to !== 'all' || min <= 0 || paidPaise <= 0 || paidPaise >= min) continue;
    const gapPaise = min - paidPaise;
    if (!best || gapPaise < best.gapPaise) best = { offer, gapPaise };
  }
  return best;
}

/** The whole-shop offer this cart has already reached (the one with the highest minimum). */
export function reachedOffer(offers: PublicOffer[], paidPaise: number): PublicOffer | null {
  let best: PublicOffer | null = null;
  for (const offer of offers) {
    const min = offer.min_order_value_paise ?? 0;
    if (offer.applies_to !== 'all' || min <= 0 || paidPaise < min) continue;
    if (!best || min > (best.min_order_value_paise ?? 0)) best = offer;
  }
  return best;
}

export const offerReachedText = (name: string) =>
  `You qualify for ${name}. Your final total shows at checkout.`;

export const offerNudgeText = (gapPaise: number, name: string) =>
  `Add ${rupees(gapPaise)} more for ${name}`;

/**
 * What this pincode's area charges, for the product page. Null when the server has not sent
 * an area (no areas set, or an older server): the page then says what it always said.
 */
export function areaDelivery(res: Pick<
  Serviceability,
  'area_name' | 'flat_fee_paise' | 'free_shipping_threshold_paise' | 'transit'
>): { transit: string | null; fee: string } | null {
  if (!res.area_name || typeof res.flat_fee_paise !== 'number') return null;
  const free = res.free_shipping_threshold_paise;
  const fee =
    res.flat_fee_paise === 0
      ? 'Delivery is free.'
      : free != null
        ? `Delivery ${rupees(res.flat_fee_paise)}, free on orders of ${rupees(free)} or more.`
        : `Delivery ${rupees(res.flat_fee_paise)}.`;
  return { transit: res.transit?.trim() || null, fee };
}
