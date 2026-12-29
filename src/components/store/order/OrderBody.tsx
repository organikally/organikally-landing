import { ClubLabel } from '@/components/club/ClubPrice';
import { ExternalLink } from 'lucide-react';
import { formatDateTime } from '@/lib/format';
import { ours } from '@/components/market/data';
import { rupees } from '@/components/market/money';
import { SummaryRow } from '@/components/store/SummaryRows';
import { CARD, SIDE, SPLIT } from '@/components/store/ui/styles';
import StoreImage from '@/components/store/StoreImage';
import { safeHttpUrl } from '@/lib/store/order-state';
import type { StoreOrderView } from '@/lib/store/types';

export function OrderItems({ order }: { order: Pick<StoreOrderView, 'items'> }) {
  return (
    <section aria-label="Items in this order" className={`${CARD} !py-2 md:!py-4`}>
      <ul className="divide-y divide-line">
        {order.items.map((it) => (
          <li
            key={`${it.store_product_id}-${it.sku_id ?? ''}`}
            className="flex items-center gap-4 py-4"
          >
            <StoreImage
              src={ours(it.image)}
              alt=""
              width={160}
              height={160}
              className="h-20 w-20 shrink-0 rounded-2xl"
            />
            <div className="min-w-0 flex-1">
              <p className="break-words text-copy font-semibold text-ink">{it.name}</p>
              {/* The public tracking page leaves the money out. */}
              <p className="tnum mt-1 text-note text-ink-muted">
                {it.unit_price_paise != null
                  ? `${rupees(it.unit_price_paise)} × ${it.qty}`
                  : `Quantity ${it.qty}`}
              </p>
            </div>
            {it.line_total_paise != null && (
              <span className="tnum shrink-0 text-copy font-semibold text-ink">
                {rupees(it.line_total_paise)}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ShipmentCard({ order }: { order: Pick<StoreOrderView, 'shipment'> }) {
  const s = order.shipment;
  const link = safeHttpUrl(s.tracking_url);
  if (!s.courier && !s.awb && !link && !s.tracking_status) return null;
  return (
    <div className={CARD}>
      <h2 className="text-title">Shipment</h2>
      <dl className="mt-4 grid grid-cols-[7rem_1fr] gap-y-2 text-copy">
        {s.courier && (
          <>
            <dt className="text-ink-muted">Courier</dt>
            <dd className="break-words text-ink">{s.courier}</dd>
          </>
        )}
        {s.awb && (
          <>
            <dt className="text-ink-muted">Tracking no.</dt>
            <dd className="tnum break-all text-ink">{s.awb}</dd>
          </>
        )}
        {s.tracking_status && (
          <>
            <dt className="text-ink-muted">Latest</dt>
            <dd className="break-words text-ink">
              {s.tracking_status}
              {s.last_tracking_at ? (
                <span className="text-ink-muted"> · {formatDateTime(s.last_tracking_at)}</span>
              ) : null}
            </dd>
          </>
        )}
        {link && (
          <>
            <dt className="text-ink-muted">Track</dt>
            <dd>
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-yellow-ink hover:text-ink"
              >
                Open courier tracking <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </dd>
          </>
        )}
      </dl>
    </div>
  );
}

export function OrderTotals({ order }: { order: StoreOrderView }) {
  const member = order.member_discount_paise ?? 0;
  const coins = order.coin_discount_paise ?? 0;
  const pending = order.refund_pending_paise ?? 0;
  return (
    <section aria-label="What it cost" className={SIDE}>
      <h2 className="text-title">Summary</h2>
      <div className="mt-6 space-y-3">
        <SummaryRow label="Subtotal">{rupees(order.subtotal_paise)}</SummaryRow>
        {member > 0 && (
          <SummaryRow label={<ClubLabel>Club savings</ClubLabel>} saving>
            −{rupees(member)}
          </SummaryRow>
        )}
        {order.coupon_discount_paise > 0 && (
          <SummaryRow label={order.coupon_code ? `Coupon ${order.coupon_code}` : 'Coupon'} saving>
            −{rupees(order.coupon_discount_paise)}
          </SummaryRow>
        )}
        {(order.offer_discount_paise ?? 0) > 0 && (
          <SummaryRow label={order.offer_name || 'Offer'} saving>
            −{rupees(order.offer_discount_paise ?? 0)}
          </SummaryRow>
        )}
        {coins > 0 && (
          <SummaryRow label="Coins used" saving>
            −{rupees(coins)}
          </SummaryRow>
        )}
        <SummaryRow label="Delivery">
          {order.shipping_fee_paise === 0 ? 'Free' : rupees(order.shipping_fee_paise)}
        </SummaryRow>
      </div>
      <div className="mt-6 flex items-baseline justify-between border-t border-ink/15 pt-6">
        <span className="text-lead font-semibold text-ink">Total</span>
        <span className="tnum text-[2rem] font-semibold leading-10 text-ink">
          {rupees(order.total_paise)}
        </span>
      </div>
      {order.paid_with && (
        <p className="mt-1 text-right text-note text-ink-muted">
          Paid with {order.paid_with.label}
        </p>
      )}
      {(order.refund_total_paise > 0 || pending > 0) && (
        <div className="mt-4 space-y-3 border-t border-ink/15 pt-4">
          {order.refund_total_paise > 0 && (
            <SummaryRow label="Refunded">{rupees(order.refund_total_paise)}</SummaryRow>
          )}
          {pending > 0 && <SummaryRow label="Refund on its way">{rupees(pending)}</SummaryRow>}
        </div>
      )}
      {(order.coins_earned ?? 0) > 0 && PAID_LIKE.has(order.status) && (
        <p className="mt-4 text-note text-ink-muted">
          You earn {order.coins_earned} Organikally Coins on this order.
        </p>
      )}
    </section>
  );
}

const PAID_LIKE = new Set(['paid', 'confirmed', 'packed', 'shipped', 'delivered']);

export function NoteCard({ order }: { order: Pick<StoreOrderView, 'customer_note'> }) {
  if (!order.customer_note?.trim()) return null;
  return (
    <div className={CARD}>
      <h2 className="text-title">Your note</h2>
      <p className="mt-4 whitespace-pre-wrap break-words text-copy text-ink">{order.customer_note}</p>
    </div>
  );
}

export function AddressCard({ order }: { order: StoreOrderView }) {
  const a = order.shipping_address;
  const street = [a.line1, a.line2].filter((x) => x && x.trim()).join(', ');
  return (
    <div className={CARD}>
      <h2 className="text-title">Delivery address</h2>
      <address className="mt-4 break-words text-copy not-italic text-ink">
        {a.name}
        <br />
        {street && (
          <>
            {street}
            <br />
          </>
        )}
        {[a.city, a.state].filter(Boolean).join(', ')} {a.pincode}
        {a.phone && (
          <>
            <br />
            {a.phone}
          </>
        )}
      </address>
    </div>
  );
}

// Items, totals, address and shipment, for pages that only need to show the order.
export default function OrderBody({ order }: { order: StoreOrderView }) {
  return (
    <div className={SPLIT}>
      <div className="min-w-0 space-y-6">
        <OrderItems order={order} />
        <ShipmentCard order={order} />
      </div>
      <aside className="min-w-0 space-y-6">
        <OrderTotals order={order} />
        <AddressCard order={order} />
        <NoteCard order={order} />
      </aside>
    </div>
  );
}
