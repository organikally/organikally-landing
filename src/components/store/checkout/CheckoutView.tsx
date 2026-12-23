'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Loader2, CheckCircle2, AlertCircle, ArrowLeft } from 'lucide-react';
import { useCart } from '@/lib/store/cart-context';
import { useAuth } from '@/lib/store/auth-context';
import { storeApi, ApiError, newIdempotencyKey } from '@/lib/store/client';
import { usePayment } from '@/lib/store/use-payment';
import { loadRazorpay } from '@/lib/store/razorpay';
import { outcomeNotice, type OutcomeNotice } from '@/lib/store/payment-flow';
import { needsPayment, supportsLifecycle } from '@/lib/store/order-state';
import {
  ATTEMPT_STORAGE_KEY,
  attemptKey,
  checkoutFingerprint,
  forgetAttempt,
  isStaleKeyMessage,
  type KeyValueStorage,
} from '@/lib/store/checkout-attempt';
import { isNewOrderNeededMessage, isTooManyUnpaidMessage } from '@/lib/store/errors';
import { LIMITS } from '@/lib/store/limits';
import { formatPaise } from '@/lib/format';
import { FIELD } from '@/components/store/ui/styles';
import { Notice } from '@/components/store/ui/Notice';
import type { Address, RazorpayBlock, ShippingQuote } from '@/lib/store/types';

type AddressTextField = 'name' | 'phone' | 'line1' | 'line2' | 'city' | 'state' | 'pincode';

const EMPTY_ADDRESS: Address = {
  name: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  pincode: '',
};

function attemptStorage(): KeyValueStorage | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

const UNPAID_ORDERS_HREF = '/store/orders/?filter=awaiting_payment';

// Checkout is refused while five unpaid orders are open: the way out is to pay for one or
// cancel one, so the sentence comes with the link to them.
function UnpaidOrdersLink({ message }: { message: string | null }) {
  if (!message || !isTooManyUnpaidMessage(message)) return null;
  return (
    <Link href={UNPAID_ORDERS_HREF} className="mt-2 inline-block font-semibold underline">
      See my unpaid orders
    </Link>
  );
}

const sameAddress = (a: Address, b: Address) =>
  (['name', 'phone', 'line1', 'line2', 'city', 'state', 'pincode'] as const).every(
    (k) => (a[k] ?? '').toString().trim().toLowerCase() === (b[k] ?? '').toString().trim().toLowerCase(),
  );

// An order this visit has already created and that is still waiting for payment.
// `block` is the payment the server prepared with it. `lifecycle` is false when the server
// is the older one with no "pay again" or "cancel" calls: there the saved block is what
// reopens the same payment.
type PendingOrder = { code: string; totalPaise: number; block: RazorpayBlock; lifecycle: boolean };

export default function CheckoutView() {
  const { items, itemCount, subtotalPaise, couponCode, couponDiscountPaise, refresh, clearLocal } =
    useCart();
  const { customer, setCustomer } = useAuth();
  const router = useRouter();

  const addresses = useMemo(() => customer?.addresses ?? [], [customer]);
  const [selectedId, setSelectedId] = useState<string>(
    () => customer?.default_address_id || addresses[0]?.id || '',
  );
  const [form, setForm] = useState<Address>(EMPTY_ADDRESS);
  const [saveAddress, setSaveAddress] = useState(true);
  const usingNew = selectedId === '' || addresses.length === 0;
  // The account keeps at most 20 addresses; past that the order still goes ahead, the
  // address is just not saved.
  const addressBookFull = addresses.length >= LIMITS.savedAddresses;

  const [quote, setQuote] = useState<ShippingQuote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [quoteError, setQuoteError] = useState(false);
  const [quoteTry, setQuoteTry] = useState(0);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<OutcomeNotice | null>(null);
  const [pending, setPending] = useState<PendingOrder | null>(null);
  const { busy: paying, open: openPayment, payExisting } = usePayment();
  const working = placing || paying;
  const placingRef = useRef(false); // blocks a second click before React re-renders
  const savedAddressFor = useRef<string | null>(null); // an address is saved once per distinct address

  // A checkout key left in this tab means an order may have been placed and its cart emptied.
  const [hadAttempt, setHadAttempt] = useState(false);
  useEffect(() => {
    setHadAttempt(!!attemptStorage()?.getItem(ATTEMPT_STORAGE_KEY));
  }, []);

  useEffect(() => {
    void refresh();
    // Start downloading the payment window now so it is ready when Pay is pressed.
    void loadRazorpay();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pincode = useMemo(() => {
    if (usingNew) return form.pincode.trim();
    return addresses.find((a) => a.id === selectedId)?.pincode ?? '';
  }, [usingNew, form.pincode, addresses, selectedId]);

  // Live serviceability + shipping quote whenever the pincode (or coupon/subtotal) changes.
  useEffect(() => {
    if (pincode.length < 6 || subtotalPaise <= 0) {
      setQuote(null);
      setQuoteError(false);
      return;
    }
    let cancelled = false;
    setQuoting(true);
    setQuoteError(false);
    storeApi
      .shippingQuote({
        pincode,
        subtotal_paise: subtotalPaise,
        coupon_code: couponCode ?? undefined,
      })
      .then((q) => {
        if (!cancelled) setQuote(q);
      })
      .catch(() => {
        if (!cancelled) {
          setQuote(null);
          setQuoteError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setQuoting(false);
      });
    return () => {
      cancelled = true;
    };
  }, [pincode, subtotalPaise, couponCode, quoteTry]);

  const shippingFeePaise = quote?.shipping_fee_paise ?? null;
  const displayTotalPaise =
    subtotalPaise - couponDiscountPaise + (shippingFeePaise ?? 0);
  const serviceable = quote ? quote.serviceable : null;
  const hasOOS = items.some((l) => !l.in_stock);

  const setField = (k: AddressTextField, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const validNewAddress =
    form.name && form.phone && form.line1 && form.city && form.state && form.pincode.length === 6;

  const canPay =
    items.length > 0 &&
    !hasOOS &&
    serviceable === true &&
    (usingNew ? validNewAddress : !!selectedId);

  const selectedAddress = !usingNew ? addresses.find((a) => a.id === selectedId) : undefined;

  const finish = (code: string, hint?: 'paid') => {
    forgetAttempt(attemptStorage());
    setPending(null);
    clearLocal();
    void refresh();
    router.push(`/store/order/${encodeURIComponent(code)}/${hint ? `?${hint}=1` : ''}`);
  };

  // Saving the address is a convenience, so it happens only once the order exists, and
  // once per distinct address, never again on a retry.
  const saveNewAddress = async (shipTo: Address) => {
    if (!usingNew || !saveAddress || addressBookFull) return;
    const marker = JSON.stringify(shipTo);
    if (savedAddressFor.current === marker) return;
    savedAddressFor.current = marker;
    if (addresses.some((a) => sameAddress(a, shipTo))) return;
    try {
      setCustomer(await storeApi.addAddress(shipTo));
    } catch {
      /* the order is placed with this address either way */
    }
  };

  const afterPayment = (pend: PendingOrder, outcome: Awaited<ReturnType<typeof openPayment>>) => {
    if (!outcome) return;
    if (outcome.kind === 'paid') return finish(pend.code);
    if (outcome.kind === 'confirming') return finish(pend.code, 'paid');
    // Not paid yet: the order exists and is saved. Offer to pay it, not to start over.
    setPending(pend);
    setNotice(outcomeNotice(outcome));
  };

  const placeOrder = async () => {
    if (placingRef.current) return;
    setError(null);
    setNotice(null);
    if (!canPay) return;
    placingRef.current = true;
    setPlacing(true);
    try {
      if (!usingNew && !selectedAddress) {
        setError('Choose a delivery address first.');
        return;
      }
      const typed: Address = {
        ...form,
        name: form.name.trim(),
        phone: form.phone.trim(),
        line1: form.line1.trim(),
        line2: form.line2?.trim() || null,
        city: form.city.trim(),
        state: form.state.trim(),
      };
      const address: Address = usingNew ? typed : (selectedAddress as Address);
      const body = {
        ...(usingNew ? { shipping_address: typed } : { address_id: selectedId }),
        coupon_code: couponCode ?? undefined,
      };
      const fingerprint = checkoutFingerprint({
        items: items.map((l) => ({ id: l.store_product_id, qty: l.qty })),
        coupon: couponCode,
        address,
      });
      const store = attemptStorage();

      // Same cart + coupon + address = same key, so a second click or a lost reply gives
      // back the order that exists instead of creating another.
      let res;
      try {
        res = await storeApi.checkout(body, attemptKey(store, fingerprint, newIdempotencyKey));
      } catch (err) {
        if (err instanceof ApiError && err.status === 409 && isStaleKeyMessage(err.message)) {
          // That earlier attempt is over (expired or cancelled): this is a fresh purchase.
          forgetAttempt(store);
          res = await storeApi.checkout(body, attemptKey(store, fingerprint, newIdempotencyKey));
        } else {
          throw err;
        }
      }

      const order = res.store_order;
      const block = res.razorpay;
      void saveNewAddress(typed);

      // A free order (a discount covers everything) has nothing to pay: no payment window.
      if (!block || !block.order_id) return finish(order.code);
      // A repeated request can hand back an order that has since been paid, shipped or
      // cancelled: never open the payment window for those; the order page tells the truth.
      if (!needsPayment(order)) return finish(order.code);

      const pend: PendingOrder = {
        code: order.code,
        totalPaise: order.total_paise,
        block: block as RazorpayBlock,
        lifecycle: supportsLifecycle(order),
      };
      const outcome = await openPayment(pend.block, pend.code);
      afterPayment(pend, outcome);
    } catch (err) {
      if (err instanceof ApiError) {
        // Stock or price changed under the shopper: show the real cart again.
        if (err.status === 409 || err.status === 422) void refresh();
        setError(
          err.uncertain
            ? `${err.message} If you tap Pay again, your order will not be placed twice.`
            : err.message,
        );
      } else {
        setError('Checkout did not complete. No payment was taken. Please try again.');
      }
    } finally {
      placingRef.current = false;
      setPlacing(false);
    }
  };

  // The order exists and is waiting: pay it through the server, which reuses the same payment.
  const payPending = async () => {
    if (!pending || placingRef.current) return;
    placingRef.current = true;
    setError(null);
    setNotice(null);
    try {
      if (!pending.lifecycle) {
        // Older server: no "pay again" call. The payment it prepared at checkout is reopened.
        const outcome = await openPayment(pending.block, pending.code);
        afterPayment(pending, outcome);
        return;
      }
      const result = await payExisting(pending.code);
      if (result) afterPayment({ ...pending, totalPaise: result.order.total_paise }, result.outcome);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError(
          isNewOrderNeededMessage(err.message)
            ? `${err.message} Cancel this order below to put your items back in your cart, then check out again.`
            : `${err.message} Open the order to see where it stands.`,
        );
      } else {
        setError(err instanceof ApiError ? err.message : 'We could not start the payment. Please try again.');
      }
    } finally {
      placingRef.current = false;
    }
  };

  // Changing the cart or address means cancelling the unpaid order; the server puts the
  // items back in the cart.
  const cancelPending = async () => {
    if (!pending || placingRef.current) return;
    placingRef.current = true;
    setPlacing(true);
    setError(null);
    try {
      const cancelled = await storeApi.cancelOrder(pending.code);
      forgetAttempt(attemptStorage());
      if (cancelled.cancel_requested) {
        // The payment had gone through after all (for example a bank app finished it):
        // this is now a refund in progress, not an unpaid order. The order page says so.
        setPending(null);
        setNotice(null);
        router.push(`/store/orders/${encodeURIComponent(pending.code)}/`);
        return;
      }
      setPending(null);
      setNotice(null);
      await refresh();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? `${err.message} Open the order to see where it stands.`
          : 'We could not cancel that order. Please try again.',
      );
    } finally {
      placingRef.current = false;
      setPlacing(false);
    }
  };

  if (pending) {
    return (
      <div className="mx-auto max-w-xl px-5 pb-24 pt-10 md:px-0">
        <h1 className="t-headline font-semibold text-ink">Your order is saved</h1>
        <p className="mt-3 text-ink-muted">
          Order <span className="font-semibold text-ink">{pending.code}</span> is waiting for payment
          {pending.totalPaise > 0 ? (
            <>
              {' '}
              of <span className="tnum font-semibold text-ink">{formatPaise(pending.totalPaise)}</span>
            </>
          ) : null}
          . Your items are held for a short while.
        </p>
        {notice && (
          <Notice tone={notice.tone} className="mt-5">
            {notice.text}
          </Notice>
        )}
        {error && (
          <Notice tone="error" className="mt-5">
            {error}
          </Notice>
        )}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={payPending}
            disabled={working}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-yellow px-6 py-3.5 font-semibold text-ink transition hover:bg-yellow-deep disabled:cursor-not-allowed disabled:opacity-50"
          >
            {working && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Pay now
          </button>
          <Link
            href={`/store/orders/${encodeURIComponent(pending.code)}/`}
            className="inline-flex items-center justify-center rounded-full border border-ink/15 px-6 py-3.5 font-semibold text-ink transition hover:bg-surface"
          >
            View order
          </Link>
        </div>
        {pending.lifecycle && (
          <button
            type="button"
            onClick={cancelPending}
            disabled={working}
            className="mt-5 text-sm font-semibold text-yellow-ink hover:text-ink disabled:opacity-50"
          >
            Cancel this order to change my cart or address
          </button>
        )}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-container px-5 py-24 text-center md:px-10">
        <h1 className="t-title font-semibold text-ink">Your cart is empty</h1>
        <p className="mt-2 text-ink-muted">Add something before checking out.</p>
        <Link
          href="/store/"
          className="mt-8 inline-flex rounded-full bg-yellow px-7 py-3.5 font-semibold text-ink transition hover:bg-yellow-deep"
        >
          Browse the shop
        </Link>
        {hadAttempt && (
          <p className="mt-6 text-sm text-ink-muted">
            Did you just place an order? It is saved as an{' '}
            <Link href={UNPAID_ORDERS_HREF} className="font-semibold text-yellow-ink hover:text-ink">
              unpaid order
            </Link>{' '}
            and you can pay for it from your orders.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-container px-5 pb-24 pt-8 md:px-10">
      <Link href="/store/cart/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-yellow-ink hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Back to cart
      </Link>
      <h1 className="t-headline mt-5 font-semibold text-ink">Checkout</h1>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:gap-14">
        {/* Address + shipping */}
        <div>
          <h2 className="t-subtitle font-semibold text-ink">Delivery address</h2>

          {addresses.length > 0 && (
            <div className="mt-4 space-y-3">
              {addresses.map((a) => (
                <label
                  key={a.id}
                  className={`flex cursor-pointer gap-3 rounded-card border p-4 transition ${
                    selectedId === a.id ? 'border-ink bg-surface' : 'border-line hover:border-ink/30'
                  }`}
                >
                  <input
                    type="radio"
                    name="address"
                    checked={selectedId === a.id}
                    onChange={() => setSelectedId(a.id ?? '')}
                    className="mt-1 h-4 w-4 accent-[#1B5E20]"
                  />
                  <span className="text-sm">
                    <span className="font-semibold text-ink">{a.name}</span>
                    {a.label && <span className="ml-2 text-ink-faint">({a.label})</span>}
                    <span className="mt-0.5 block text-ink-muted">
                      {a.line1}
                      {a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} — {a.pincode}
                    </span>
                    <span className="block text-ink-faint">{a.phone}</span>
                  </span>
                </label>
              ))}
              <label
                className={`flex cursor-pointer items-center gap-3 rounded-card border p-4 transition ${
                  usingNew ? 'border-ink bg-surface' : 'border-line hover:border-ink/30'
                }`}
              >
                <input
                  type="radio"
                  name="address"
                  checked={usingNew}
                  onChange={() => setSelectedId('')}
                  className="h-4 w-4 accent-[#1B5E20]"
                />
                <span className="text-sm font-semibold text-ink">Use a new address</span>
              </label>
            </div>
          )}

          {usingNew && (
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                placeholder="Full name"
                aria-label="Full name"
                maxLength={LIMITS.name}
                value={form.name}
                onChange={(e) => setField('name', e.target.value)}
                className={FIELD}
              />
              <input
                placeholder="Phone"
                aria-label="Phone"
                maxLength={LIMITS.phone}
                value={form.phone}
                onChange={(e) => setField('phone', e.target.value)}
                className={FIELD}
              />
              <input
                placeholder="Address line 1"
                aria-label="Address line 1"
                maxLength={LIMITS.addressLine}
                value={form.line1}
                onChange={(e) => setField('line1', e.target.value)}
                className={`${FIELD} sm:col-span-2`}
              />
              <input
                placeholder="Address line 2 (optional)"
                aria-label="Address line 2"
                maxLength={LIMITS.addressLine}
                value={form.line2 ?? ''}
                onChange={(e) => setField('line2', e.target.value)}
                className={`${FIELD} sm:col-span-2`}
              />
              <input
                placeholder="City"
                aria-label="City"
                maxLength={LIMITS.city}
                value={form.city}
                onChange={(e) => setField('city', e.target.value)}
                className={FIELD}
              />
              <input
                placeholder="State"
                aria-label="State"
                maxLength={LIMITS.state}
                value={form.state}
                onChange={(e) => setField('state', e.target.value)}
                className={FIELD}
              />
              <input
                placeholder="Pincode"
                aria-label="Pincode"
                inputMode="numeric"
                maxLength={LIMITS.pincode}
                value={form.pincode}
                onChange={(e) => setField('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))}
                className={FIELD}
              />
              <label className="flex items-center gap-2 text-sm text-ink-muted sm:col-span-2">
                <input
                  type="checkbox"
                  checked={saveAddress && !addressBookFull}
                  disabled={addressBookFull}
                  onChange={(e) => setSaveAddress(e.target.checked)}
                  className="h-4 w-4 accent-[#1B5E20]"
                />
                {addressBookFull
                  ? `Your account already keeps ${LIMITS.savedAddresses} addresses, so this one is used for this order only`
                  : 'Save this address to my account'}
              </label>
            </div>
          )}

          {/* Serviceability feedback */}
          {pincode.length === 6 && (
            <div className="mt-4 text-sm">
              {quoting ? (
                <span className="inline-flex items-center gap-2 text-ink-faint">
                  <Loader2 className="h-4 w-4 animate-spin" /> Checking serviceability…
                </span>
              ) : serviceable === true ? (
                <span className="inline-flex items-center gap-2 text-[#1B5E20]">
                  <CheckCircle2 className="h-4 w-4" /> We deliver to {pincode}.
                </span>
              ) : quoteError ? (
                <span className="inline-flex flex-wrap items-center gap-2 text-red-700" role="alert">
                  <AlertCircle className="h-4 w-4" /> We could not check delivery to {pincode}.
                  <button
                    type="button"
                    onClick={() => setQuoteTry((n) => n + 1)}
                    className="font-semibold underline"
                  >
                    Try again
                  </button>
                </span>
              ) : serviceable === false ? (
                <span className="inline-flex items-center gap-2 text-red-700">
                  <AlertCircle className="h-4 w-4" /> Sorry, we don&apos;t deliver to {pincode} yet.
                </span>
              ) : null}
            </div>
          )}
        </div>

        {/* Summary */}
        <aside className="h-fit rounded-card border border-line bg-surface p-6 lg:sticky lg:top-28">
          <h2 className="font-display text-xl text-ink">Order summary</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {items.map((l) => (
              <li key={l.store_product_id} className="flex justify-between gap-3">
                <span className="text-ink-muted">
                  {l.name} <span className="text-ink-faint">× {l.qty}</span>
                </span>
                <span className="tnum text-ink">{formatPaise(l.line_total_paise)}</span>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-muted">Subtotal ({itemCount})</span>
              <span className="tnum text-ink">{formatPaise(subtotalPaise)}</span>
            </div>
            {couponDiscountPaise > 0 && (
              <div className="flex justify-between text-yellow-ink">
                <span>Discount {couponCode ? `(${couponCode})` : ''}</span>
                <span className="tnum">−{formatPaise(couponDiscountPaise)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-ink-muted">Shipping</span>
              <span className="tnum text-ink">
                {shippingFeePaise == null
                  ? '—'
                  : shippingFeePaise === 0
                    ? 'Free'
                    : formatPaise(shippingFeePaise)}
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
            <span className="font-semibold text-ink">Total</span>
            <span className="tnum text-xl font-semibold text-ink">
              {shippingFeePaise == null ? '—' : formatPaise(displayTotalPaise)}
            </span>
          </div>
          <p className="mt-1 text-xs text-ink-faint">
            Final amount is confirmed by the server before payment.
          </p>

          {hasOOS && (
            <Notice tone="warn" className="mt-4">
              Some items in your cart are out of stock. Remove them from your cart to continue.
            </Notice>
          )}
          {error && (
            <Notice tone="error" className="mt-4">
              <p>{error}</p>
              <UnpaidOrdersLink message={error} />
            </Notice>
          )}

          <button
            type="button"
            onClick={placeOrder}
            disabled={!canPay || working}
            aria-busy={working}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-yellow px-6 py-3.5 font-semibold text-ink transition hover:bg-yellow-deep disabled:cursor-not-allowed disabled:opacity-50"
          >
            {working && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {shippingFeePaise != null && displayTotalPaise <= 0 ? 'Place order' : 'Pay securely'}
          </button>
          <p className="mt-3 text-center text-xs text-ink-faint">
            Payments are processed securely by Razorpay.
          </p>
        </aside>
      </div>
    </div>
  );
}
