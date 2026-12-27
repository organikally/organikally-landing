// What a year in the Club is worth, worked out from the live plan and delivery terms. Pure,
// so the sums on the page are unit-tested. Coins are left out on purpose: they are only
// worth something on a later order, so the page mentions them separately.
import type { MembershipPlan } from './types';

export type ClubYear = {
  /** Saved on prices over twelve orders. */
  pricePaise: number;
  /** Delivery charges not paid. */
  deliveryPaise: number;
  totalPaise: number;
  /** Total minus the price of the Club. Below zero, the Club costs more than it saves. */
  aheadPaise: number;
};

/** One order a month, each of `orderPaise` at normal prices. */
export function clubYear(
  orderPaise: number,
  plan: Pick<MembershipPlan, 'price_paise' | 'member_discount_bps' | 'free_delivery_for_members'>,
  delivery: { flatPaise: number; freeFromPaise: number | null } | null,
): ClubYear {
  const pricePaise = Math.round((orderPaise * plan.member_discount_bps) / 10_000) * 12;
  const pays =
    delivery != null && (delivery.freeFromPaise == null || orderPaise < delivery.freeFromPaise);
  const deliveryPaise = pays && plan.free_delivery_for_members ? delivery.flatPaise * 12 : 0;
  const totalPaise = pricePaise + deliveryPaise;
  return { pricePaise, deliveryPaise, totalPaise, aheadPaise: totalPaise - plan.price_paise };
}
