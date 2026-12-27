import { ExternalLink } from 'lucide-react';
import { formatPaise, formatDateTime } from '@/lib/format';
import StoreImage from '@/components/store/StoreImage';
import OrderStatusPill from '@/components/store/OrderStatusPill';
import { safeHttpUrl } from '@/lib/store/order-state';
import type { StoreOrderView } from '@/lib/store/types';

export function OrderItems({ order }: { order: Pick<StoreOrderView, 'items'> }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {order.items.map((it) => (
        <li key={`${it.store_product_id}-${it.sku_id ?? ''}`} className="flex gap-4 py-4">
          <StoreImage
            src={it.image}
            alt={it.name}
            width={120}
            height={120}
            className="h-20 w-20 shrink-0 rounded-media"
          />
          <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="break-words font-semibold text-ink">{it.name}</p>
              <p className="tnum mt-1 text-sm text-ink-muted">
                {formatPaise(it.unit_price_paise)} × {it.qty}
              </p>
            </div>
            <span className="tnum shrink-0 font-semibold text-ink">{formatPaise(it.line_total_paise)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ShipmentCard({ order }: { order: Pick<StoreOrderView, 'shipment'> }) {
  const s = order.shipment;
  const link = safeHttpUrl(s.tracking_url);
  if (!s.courier && !s.awb && !link && !s.tracking_status) return null;
  return (
    <div className="rounded-card border border-line bg-surface p-5">
      <h3 className="font-semibold text-ink">Shipment</h3>
      <dl className="mt-2 grid grid-cols-[7rem_1fr] gap-y-1.5 text-sm">
        {s.courier && (
          <>
            <dt className="text-ink-faint">Courier</dt>
            <dd className="break-words text-ink">{s.courier}</dd>
          </>
        )}
        {s.awb && (
          <>
            <dt className="text-ink-faint">Tracking no.</dt>
            <dd className="tnum break-all text-ink">{s.awb}</dd>
          </>
        )}
        {s.tracking_status && (
          <>
            <dt className="text-ink-faint">Latest</dt>
            <dd className="break-words text-ink">
              {s.tracking_status}
              {s.last_tracking_at ? (
                <span className="text-ink-faint"> · {formatDateTime(s.last_tracking_at)}</span>
              ) : null}
            </dd>
          </>
        )}
        {link && (
          <>
            <dt className="text-ink-faint">Track</dt>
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
    <div className="rounded-card border border-line bg-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-lg text-ink">Order {order.code}</h3>
        <OrderStatusPill status={order.status} order={order} />
      </div>
      <p className="mt-1 text-sm text-ink-faint">Placed {formatDateTime(order.created_at)}</p>

      <div className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
        <div className="flex justify-between gap-3">
          <span className="text-ink-muted">Subtotal</span>
          <span className="tnum text-ink">{formatPaise(order.subtotal_paise)}</span>
        </div>
        {member > 0 && (
          <div className="flex justify-between gap-3 text-yellow-ink">
            <span>Club discount</span>
            <span className="tnum">−{formatPaise(member)}</span>
          </div>
        )}
        {order.coupon_discount_paise > 0 && (
          <div className="flex justify-between gap-3 text-yellow-ink">
            <span className="break-words">Discount {order.coupon_code ? `(${order.coupon_code})` : ''}</span>
            <span className="tnum">−{formatPaise(order.coupon_discount_paise)}</span>
          </div>
        )}
        {coins > 0 && (
          <div className="flex justify-between gap-3 text-yellow-ink">
            <span>Coins used</span>
            <span className="tnum">−{formatPaise(coins)}</span>
          </div>
        )}
        <div className="flex justify-between gap-3">
          <span className="text-ink-muted">Shipping</span>
          <span className="tnum text-ink">
            {order.shipping_fee_paise === 0 ? 'Free' : formatPaise(order.shipping_fee_paise)}
          </span>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">
        <span className="font-semibold text-ink">Total</span>
        <span className="tnum text-lg font-semibold text-ink">{formatPaise(order.total_paise)}</span>
      </div>
      {order.paid_with && (
        <p className="mt-1 text-right text-sm text-ink-faint">Paid with {order.paid_with.label}</p>
      )}
      {(order.refund_total_paise > 0 || pending > 0) && (
        <div className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm text-ink-muted">
          {order.refund_total_paise > 0 && (
            <div className="flex justify-between gap-3">
              <span>Refunded</span>
              <span className="tnum">{formatPaise(order.refund_total_paise)}</span>
            </div>
          )}
          {pending > 0 && (
            <div className="flex justify-between gap-3">
              <span>Refund on its way</span>
              <span className="tnum">{formatPaise(pending)}</span>
            </div>
          )}
        </div>
      )}
      {(order.coins_earned ?? 0) > 0 && PAID_LIKE.has(order.status) && (
        <p className="mt-3 text-xs text-ink-faint">You earn {order.coins_earned} Organikally Coins on this order.</p>
      )}
    </div>
  );
}

const PAID_LIKE = new Set(['paid', 'confirmed', 'packed', 'shipped', 'delivered']);

export function AddressCard({ order }: { order: StoreOrderView }) {
  const a = order.shipping_address;
  const street = [a.line1, a.line2].filter((x) => x && x.trim()).join(', ');
  return (
    <div className="rounded-card border border-line p-6">
      <h3 className="font-semibold text-ink">Delivery address</h3>
      <address className="mt-2 break-words not-italic text-sm leading-relaxed text-ink-muted">
        {a.name}
        <br />
        {street && (
          <>
            {street}
            <br />
          </>
        )}
        {[a.city, a.state].filter(Boolean).join(', ')} {a.pincode ? `— ${a.pincode}` : ''}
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
    <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr]">
      <div className="min-w-0 space-y-6">
        <OrderItems order={order} />
        <ShipmentCard order={order} />
      </div>
      <aside className="h-fit min-w-0 space-y-6">
        <OrderTotals order={order} />
        <AddressCard order={order} />
      </aside>
    </div>
  );
}
