'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ClubLabel } from '@/components/club/ClubPrice';
import { Loader2, Lock, CheckCircle2, AlertCircle, ArrowLeft } from 'lucide-react';
import { useCart } from '@/lib/store/cart-context';
import { lineProblem } from '@/lib/store/guest-cart';
import CartUnavailable from '@/components/store/CartUnavailable';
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
import { ours } from '@/components/market/data';
import { rupees } from '@/components/market/money';
import { useCheckoutPreview } from '@/lib/store/use-checkout-preview';
import { clampCoins, coinsAdjustedMessage } from '@/lib/store/coins';
import { refundSummary, type PolicyNumbers } from '@/lib/store/policy-values';
import ConsentLine from '@/components/store/ConsentLine';
import VerifyEmailNotice from '@/components/store/VerifyEmailNotice';
import AddressFields, {
  addressGaps,
  goToGap,
  type AddressTextField,
} from '@/components/store/AddressFields';
import CouponField from '@/components/store/CouponField';
import StoreImage from '@/components/store/StoreImage';
import { SummaryRow } from '@/components/store/SummaryRows';
import OfferNudge from '@/components/store/OfferNudge';
import { track } from '@/lib/analytics';
import { LoadingBlock, Notice } from '@/components/store/ui/Notice';
import { choice } from '@/components/store/ui/styles';
import { addressClash, fillFromPincode } from '@/lib/store/address-check';
import { usePincodePlace } from '@/lib/store/use-pincode-place';
import type { Address, RazorpayBlock, ShippingQuote } from '@/lib/store/types';

const EMPTY_ADDRESS: Address = {
  name: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  pincode: '',
};

const PAY =
  'inline-flex h-14 items-center justify-center gap-2 rounded-full bg-yellow px-8 text-copy font-semibold text-ink transition hover:bg-yellow-deep active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50';
const TEXT_LINK = 'font-semibold text-yellow-ink underline underline-offset-2 hover:text-ink';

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
    (k) =>
      (a[k] ?? '').toString().trim().toLowerCase() === (b[k] ?? '').toString().trim().toLowerCase(),
  );

// An order this visit has already created and that is still waiting for payment.
// `block` is the payment the server prepared with it. `lifecycle` is false when the server
// is the older one with no "pay again" or "cancel" calls: there the saved block is what
// reopens the same payment.
type PendingOrder = { code: string; totalPaise: number; block: RazorpayBlock; lifecycle: boolean };

export default function CheckoutView({ policy }: { policy: PolicyNumbers }) {
  const {
    items,
    itemCount,
    subtotalPaise,
    couponCode,
    couponDiscountPaise,
    refresh,
    clearLocal,
    ready: cartReady,
    busy: cartSaving,
    isMember,
    unavailable: cartUnavailable,
  } = useCart();
  const { customer, setCustomer, isAuthed } = useAuth();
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

  // Coins and the server's own price. The total on screen is what the server's price check
  // says checkout will charge (the older server has no price check: then the cart's own
  // totals are shown, as before).
  const [coinsOn, setCoinsOn] = useState(false);
  const [coinsText, setCoinsText] = useState('');
  const [coinsNote, setCoinsNote] = useState<string | null>(null);
  const [previewTry, setPreviewTry] = useState(0);
  const [agreed, setAgreed] = useState(false);
  const [needTick, setNeedTick] = useState(false);
  const [forceTick, setForceTick] = useState(false);
  const [note, setNote] = useState('');

  const pincode = useMemo(() => {
    if (usingNew) return form.pincode.trim();
    return addresses.find((a) => a.id === selectedId)?.pincode ?? '';
  }, [usingNew, form.pincode, addresses, selectedId]);

  const cartKey = useMemo(
    () => items.map((l) => `${l.store_product_id}x${l.qty}`).join(','),
    [items],
  );
  const knownMax = useRef(0);
  const requestedCoins = coinsOn
    ? clampCoins(coinsText, knownMax.current || Number.MAX_SAFE_INTEGER)
    : 0;
  const preview = useCheckoutPreview({
    // A number changed a moment ago is still on its way: a price asked for now would be for
    // the old cart.
    enabled: isAuthed && items.length > 0 && !cartSaving,
    coins: requestedCoins,
    couponCode,
    pincode,
    cartKey,
    retry: previewTry,
  });
  const ready = preview.kind === 'ready' ? preview.preview : null;
  const shown =
    ready ?? (preview.kind === 'loading' || preview.kind === 'error' ? preview.last : null);
  if (shown) knownMax.current = shown.max_redeemable_coins;
  const previewStale = preview.kind === 'loading';

  // The server may use fewer coins than were asked (balance or per-order cap): follow it, so
  // the box always shows the real number.
  useEffect(() => {
    if (!ready || !coinsOn || !ready.coins_adjusted || ready.coins_requested !== requestedCoins)
      return;
    if (ready.effective_coins <= 0) {
      setCoinsOn(false);
      setCoinsText('');
      setCoinsNote('No coins can be used on this order.');
    } else {
      setCoinsText(String(ready.effective_coins));
      setCoinsNote(`You can use up to ${ready.effective_coins} coins on this order.`);
    }
  }, [ready, coinsOn, requestedCoins]);

  const priceOk =
    preview.kind === 'unsupported' ||
    (ready !== null && !ready.coupon_error && !ready.below_minimum_charge && !previewStale);

  const alreadyAccepted =
    !forceTick &&
    customer?.terms_accepted === true &&
    !!policy.termsVersion &&
    customer.terms_version === policy.termsVersion;
  const placingRef = useRef(false); // blocks a second click before React re-renders
  const savedAddressFor = useRef<string | null>(null); // an address is saved once per distinct address

  // A checkout key left in this tab means an order may have been placed and its cart emptied.
  const [hadAttempt, setHadAttempt] = useState(false);
  useEffect(() => {
    setHadAttempt(!!attemptStorage()?.getItem(ATTEMPT_STORAGE_KEY));
  }, []);

  // One count per visit to this page, once the cart is known to have something in it.
  const countedCheckout = useRef(false);
  useEffect(() => {
    if (countedCheckout.current || !cartReady || items.length === 0) return;
    countedCheckout.current = true;
    track({
      name: 'begin_checkout',
      value_paise: subtotalPaise,
      items: items.map((l) => ({
        slug: l.slug,
        name: l.name,
        price_paise: l.unit_price_paise,
        qty: l.qty,
      })),
    });
  }, [cartReady, items, subtotalPaise]);

  useEffect(() => {
    void refresh();
    // Start downloading the payment window now so it is ready when Pay is pressed.
    void loadRazorpay();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const shippingFeePaise = shown ? shown.shipping_fee_paise : (quote?.shipping_fee_paise ?? null);
  const displayTotalPaise = shown
    ? shown.total_paise
    : subtotalPaise - couponDiscountPaise + (shippingFeePaise ?? 0);
  const serviceable = quote ? quote.serviceable : null;
  const lineBlocked = items.some((l) => lineProblem(l, isMember));

  const setField = (k: AddressTextField, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const place = usePincodePlace(pincode, (found) => {
    if (usingNew) setForm((f) => fillFromPincode(f, found));
  });
  const gaps = usingNew ? addressGaps(form, place) : {};
  const validNewAddress = Object.keys(gaps).length === 0;
  // Gaps are pointed out only after Pay is pressed, not while the shopper is still typing.
  const [tried, setTried] = useState(false);

  const selectedAddress = !usingNew ? addresses.find((a) => a.id === selectedId) : undefined;
  // Saved before addresses were checked: say what is wrong and let it be fixed right here.
  const savedProblem = selectedAddress && Object.values(addressClash(selectedAddress, place))[0];
  const fixSaved = () => {
    if (!selectedAddress) return;
    const { id: _id, is_default: _default, label: _label, ...rest } = selectedAddress;
    const copy = { ...rest, line2: rest.line2 ?? '' };
    setForm(place ? fillFromPincode(copy, place) : copy);
    setSelectedId('');
    setTried(true);
  };

  const canPay =
    items.length > 0 &&
    !cartSaving &&
    !lineBlocked &&
    !savedProblem &&
    serviceable === true &&
    priceOk &&
    (usingNew ? validNewAddress : !!selectedId);

  // Pay is never a dead grey button: when something is missing, pressing it goes there.
  const onPay = () => {
    if (!canPay) {
      setTried(true);
      if (!validNewAddress) goToGap('ship', gaps);
      else if (savedProblem)
        document
          .getElementById('address-problem')
          ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      else if (serviceable !== true) {
        document
          .getElementById('delivery-check')
          ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
      return;
    }
    void placeOrder();
  };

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

  /** The order exists and waits for money. The server took its items out of the cart. */
  const holdForPayment = (pend: PendingOrder, what: OutcomeNotice | null) => {
    setPending(pend);
    setNotice(what);
    void refresh();
  };

  const afterPayment = (pend: PendingOrder, outcome: Awaited<ReturnType<typeof openPayment>>) => {
    if (!outcome) return;
    if (outcome.kind === 'paid') return finish(pend.code);
    if (outcome.kind === 'confirming') return finish(pend.code, 'paid');
    // Not paid yet: the order exists and is saved. Offer to pay it, not to start over.
    holdForPayment(pend, outcomeNotice(outcome));
  };

  // The saved-order screen is short: start it at the top, not where Pay was pressed.
  const pendingCode = pending?.code;
  useEffect(() => {
    if (pendingCode) window.scrollTo(0, 0);
  }, [pendingCode]);

  const placeOrder = async () => {
    if (placingRef.current) return;
    setError(null);
    setNotice(null);
    if (!canPay) return;
    // The consent tick: needed unless the shopper already accepted the current terms.
    if (!alreadyAccepted && !agreed) {
      setNeedTick(true);
      return;
    }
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
        // Sent only when typed, so the request is the same as before for everyone else.
        ...(note.trim() ? { note: note.trim() } : {}),
        // Sent only when used, so the request is the same as before for anyone with no coins.
        ...(requestedCoins > 0 ? { redeem_coins: requestedCoins } : {}),
        // The tick is sent only when the shopper gave it now (not when it is already on file).
        ...(!alreadyAccepted
          ? {
              terms_accepted: true,
              ...(policy.termsVersion ? { terms_version: policy.termsVersion } : {}),
            }
          : {}),
      };
      const fingerprint = checkoutFingerprint({
        items: items.map((l) => ({ id: l.store_product_id, qty: l.qty })),
        coupon: couponCode,
        coins: requestedCoins,
        note: note.trim(),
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
      // The server used a different number of coins than the shopper chose (the balance
      // moved): the amount is not the one they saw. Say so and let them pay it knowingly.
      const adjusted = coinsAdjustedMessage(
        res.coins_requested,
        res.coins_applied,
        order.total_paise,
      );
      if (adjusted) {
        holdForPayment(pend, { tone: 'warn', text: adjusted });
        return;
      }
      const outcome = await openPayment(pend.block, pend.code);
      afterPayment(pend, outcome);
    } catch (err) {
      // Whatever went wrong, ask the server for the price again, so the page matches it.
      setPreviewTry((n) => n + 1);
      if (err instanceof ApiError) {
        // Stock or price changed under the shopper: show the real cart again.
        if (err.status === 409 || err.status === 422) void refresh();
        // The terms moved on since the tick was last given: ask for it again.
        if (err.status === 422 && /accept the terms/i.test(err.message)) {
          setForceTick(true);
          setNeedTick(true);
        }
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
      if (result)
        afterPayment({ ...pending, totalPaise: result.order.total_paise }, result.outcome);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError(
          isNewOrderNeededMessage(err.message)
            ? `${err.message} Cancel this order below to put your items back in your cart, then check out again.`
            : `${err.message} Open the order to see where it stands.`,
        );
      } else {
        setError(
          err instanceof ApiError
            ? err.message
            : 'We could not start the payment. Please try again.',
        );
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
      <div className="mx-auto max-w-2xl px-5 pb-24 pt-8 md:pt-16">
        <div className="rounded-card bg-white p-6 md:p-12">
          <h1 className="text-head">Your order is saved</h1>
          <p className="tnum mt-4 text-lead text-ink">
            Order <span className="font-semibold">{pending.code}</span> is waiting for payment
            {pending.totalPaise > 0 ? (
              <>
                {' '}
                of <span className="font-semibold">{rupees(pending.totalPaise)}</span>
              </>
            ) : null}
            . Your items are held for a short while.
          </p>
          {notice && (
            <Notice tone={notice.tone} className="mt-6">
              {notice.text}
            </Notice>
          )}
          {error && (
            <Notice tone="error" className="mt-6">
              {error}
            </Notice>
          )}
          <div className="mt-8 flex flex-col gap-4 sm:flex-row">
            <button
              type="button"
              onClick={payPending}
              disabled={working}
              className={`flex-1 ${PAY}`}
            >
              {working && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Pay now
            </button>
            <Link
              href={`/store/orders/${encodeURIComponent(pending.code)}/`}
              className="inline-flex h-14 items-center justify-center rounded-full border border-ink/20 px-8 text-copy font-semibold text-ink transition hover:bg-surface"
            >
              View order
            </Link>
          </div>
          {pending.lifecycle && (
            <button
              type="button"
              onClick={cancelPending}
              disabled={working}
              className={`mt-6 text-left text-note disabled:opacity-50 ${TEXT_LINK}`}
            >
              Cancel this order to change my cart or address
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!cartReady) return <LoadingBlock label="Loading your cart" />;

  if (cartUnavailable && items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-5 pb-24 pt-8 md:px-10">
        <CartUnavailable />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto flex max-w-container flex-col items-center px-5 pb-24 pt-8 text-center md:px-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/home2/basket.webp"
          alt=""
          width={300}
          height={147}
          className="h-auto w-72"
        />
        <h1 className="mt-6 text-head">Your cart is empty</h1>
        <p className="mt-4 text-lead text-ink-muted">Add something before checking out.</p>
        <Link href="/store/" className={`mt-8 ${PAY}`}>
          Browse the shop
        </Link>
        {hadAttempt && (
          <p className="mt-8 text-copy text-ink">
            Did you just place an order? It is saved as an{' '}
            <Link href={UNPAID_ORDERS_HREF} className={TEXT_LINK}>
              unpaid order
            </Link>{' '}
            and you can pay for it from your orders.
          </p>
        )}
      </div>
    );
  }

  // Said right where the pincode is, so nobody fills a whole form for a place we cannot reach.
  const deliveryCheck = pincode.length === 6 && (
    <div id="delivery-check" className="text-copy" aria-live="polite">
      {quoting ? (
        <span className="inline-flex items-center gap-2 text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Checking delivery to{' '}
          {pincode}
        </span>
      ) : serviceable === true ? (
        <span className="inline-flex items-center gap-2 font-semibold text-forest">
          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" /> We deliver to {pincode}
        </span>
      ) : quoteError ? (
        <span className="inline-flex flex-wrap items-center gap-2 text-red-700" role="alert">
          <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" /> We could not check
          delivery to {pincode}.
          <button
            type="button"
            onClick={() => setQuoteTry((n) => n + 1)}
            className="font-semibold underline"
          >
            Try again
          </button>
        </span>
      ) : serviceable === false ? (
        <span className="inline-flex items-center gap-2 font-semibold text-red-700">
          <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" /> We do not deliver to{' '}
          {pincode} yet
        </span>
      ) : null}
    </div>
  );

  const waiting = working || quoting || previewStale;
  const couponOff = shown ? shown.coupon_discount_paise : couponDiscountPaise;

  return (
    <div className="mx-auto max-w-container px-5 pb-24 pt-8 md:px-10">
      <Link
        href="/store/cart/"
        className="inline-flex items-center gap-2 text-note font-semibold text-yellow-ink hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to cart
      </Link>
      <h1 className="mt-4 text-head">Checkout</h1>

      <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:grid-rows-[auto_1fr] lg:gap-8">
        <section aria-labelledby="deliver-to" className="rounded-card bg-white p-6 md:p-8">
          <h2 id="deliver-to" className="text-title">
            Where should we deliver?
          </h2>

          {addresses.length > 0 && (
            <div className="mt-6 space-y-3" role="radiogroup" aria-labelledby="deliver-to">
              {addresses.map((a) => (
                <label key={a.id} className={choice(selectedId === a.id)}>
                  <input
                    type="radio"
                    name="address"
                    checked={selectedId === a.id}
                    onChange={() => setSelectedId(a.id ?? '')}
                    className="mt-1 h-4 w-4 shrink-0 accent-forest"
                  />
                  <span className="text-copy text-ink">
                    <span className="font-semibold">{a.name}</span>
                    {a.label && <span className="text-ink-muted"> ({a.label})</span>}
                    <span className="block">
                      {a.line1}
                      {a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} {a.pincode}
                    </span>
                    <span className="tnum block text-ink-muted">{a.phone}</span>
                  </span>
                </label>
              ))}
              <label className={choice(usingNew)}>
                <input
                  type="radio"
                  name="address"
                  checked={usingNew}
                  onChange={() => setSelectedId('')}
                  className="mt-1 h-4 w-4 shrink-0 accent-forest"
                />
                <span className="text-copy font-semibold text-ink">Use a new address</span>
              </label>
              {!usingNew && deliveryCheck && <div className="pt-1">{deliveryCheck}</div>}
              {savedProblem && (
                <div id="address-problem">
                  <Notice tone="warn">
                    {savedProblem}{' '}
                    <button type="button" onClick={fixSaved} className="font-semibold underline">
                      Fix this address
                    </button>
                  </Notice>
                </div>
              )}
            </div>
          )}

          {usingNew && (
            <div className="mt-6 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
              <AddressFields
                prefix="ship"
                value={form}
                onField={setField}
                problems={tried ? gaps : {}}
                besidePincode={
                  deliveryCheck || (
                    <p className="hidden text-note text-ink-muted sm:block">
                      We check delivery as soon as you type it.
                    </p>
                  )
                }
              />
              <label className="flex items-start gap-3 text-copy text-ink sm:col-span-2">
                <input
                  type="checkbox"
                  checked={saveAddress && !addressBookFull}
                  disabled={addressBookFull}
                  onChange={(e) => setSaveAddress(e.target.checked)}
                  className="mt-1 h-4 w-4 shrink-0 accent-forest"
                />
                {addressBookFull
                  ? `Your account already keeps ${LIMITS.savedAddresses} addresses, so this one is used for this order only`
                  : 'Save this address for next time'}
              </label>
            </div>
          )}

          <div className="mt-8">
            <label htmlFor="order-note" className="mb-2 block text-note font-semibold text-ink">
              Note for us <span className="font-normal text-ink-muted">(optional)</span>
            </label>
            <textarea
              id="order-note"
              rows={3}
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="For example: please call before delivery"
              className="w-full rounded-xl border border-ink/20 bg-white px-4 py-2.5 text-copy text-ink outline-none transition focus:border-forest"
            />
            <p className="mt-1 text-right text-note text-ink-muted">{note.length}/300</p>
          </div>
        </section>

        <aside className="rounded-card border border-line bg-surface p-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:p-8">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-title">Your order</h2>
            <Link href="/store/cart/" className={`text-note ${TEXT_LINK}`}>
              Edit
            </Link>
          </div>
          <ul className="mt-6 space-y-4">
            {items.map((l) => (
              <li key={l.store_product_id} className="flex items-center gap-4">
                <StoreImage
                  src={ours(l.image)}
                  alt=""
                  width={128}
                  height={128}
                  className="h-16 w-16 shrink-0 rounded-xl"
                />
                <span className="min-w-0 flex-1 text-note text-ink">
                  <span className="font-semibold">{l.name}</span>
                  <span
                    className={`block ${l.in_stock ? 'text-ink-muted' : 'font-semibold text-red-700'}`}
                  >
                    {l.in_stock ? `Quantity ${l.qty}` : 'Sold out'}
                  </span>
                </span>
                <span className="tnum shrink-0 text-copy text-ink">
                  {rupees(l.line_total_paise)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-6">
            <CouponField />
          </div>
          <OfferNudge paidPaise={shown ? shown.subtotal_paise - shown.member_discount_paise : subtotalPaise} className="mt-4" />
          {ready?.coupon_error && (
            <Notice tone="warn" className="mt-4">
              {ready.coupon_error}
            </Notice>
          )}

          {/* Coins: only for a signed-in member with a balance. The amounts come from the server. */}
          {shown && shown.is_member && shown.wallet_balance_coins > 0 && (
            <div className="tnum mt-4 rounded-2xl bg-white p-4 text-note text-ink">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={coinsOn}
                  disabled={shown.max_redeemable_coins <= 0 || working}
                  onChange={(e) => {
                    setCoinsNote(null);
                    setCoinsOn(e.target.checked);
                    setCoinsText(e.target.checked ? String(shown.max_redeemable_coins) : '');
                  }}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-forest"
                />
                <span>
                  <span className="font-semibold">Use my Organikally Coins</span>
                  <span className="mt-1 block text-ink-muted">
                    You have {shown.wallet_balance_coins}.{' '}
                    {shown.max_redeemable_coins > 0
                      ? `Up to ${shown.max_redeemable_coins} can be used here, worth ${rupees(
                          shown.max_redeemable_coins * shown.per_coin_paise,
                        )}.`
                      : 'None can be used on this order.'}
                  </span>
                </span>
              </label>
              {coinsOn && (
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <label htmlFor="coins-amount">Coins to use</label>
                  <input
                    id="coins-amount"
                    inputMode="numeric"
                    value={coinsText}
                    disabled={working}
                    onChange={(e) => {
                      setCoinsNote(null);
                      setCoinsText(
                        String(clampCoins(e.target.value, shown.max_redeemable_coins) || ''),
                      );
                    }}
                    className="h-10 w-20 rounded-xl border border-ink/20 bg-white px-3 text-copy text-ink outline-none focus:border-forest"
                  />
                  <button
                    type="button"
                    onClick={() => setCoinsText(String(shown.max_redeemable_coins))}
                    disabled={working}
                    className={`disabled:opacity-50 ${TEXT_LINK}`}
                  >
                    Use the most
                  </button>
                </div>
              )}
              {coinsNote && <p className="mt-3 text-ink-muted">{coinsNote}</p>}
            </div>
          )}

          <div
            className={`mt-6 space-y-3 transition-opacity ${previewStale ? 'opacity-60' : ''}`}
            aria-busy={previewStale}
          >
            <SummaryRow label={`Subtotal (${itemCount} ${itemCount === 1 ? 'item' : 'items'})`}>
              {rupees(shown ? shown.subtotal_paise : subtotalPaise)}
            </SummaryRow>
            {shown && shown.member_discount_paise > 0 && (
              <SummaryRow label={<ClubLabel>Club savings</ClubLabel>} saving>
                −{rupees(shown.member_discount_paise)}
              </SummaryRow>
            )}
            {couponOff > 0 && (
              <SummaryRow label="Coupon" saving>
                −{rupees(couponOff)}
              </SummaryRow>
            )}
            {shown && (shown.offer_discount_paise ?? 0) > 0 && (
              <SummaryRow label={shown.offer_name || 'Offer'} saving>
                −{rupees(shown.offer_discount_paise ?? 0)}
              </SummaryRow>
            )}
            {shown && shown.coin_discount_paise > 0 && (
              <SummaryRow label={`Coins (${shown.effective_coins})`} saving>
                −{rupees(shown.coin_discount_paise)}
              </SummaryRow>
            )}
            <SummaryRow label="Delivery">
              {shippingFeePaise == null ? (
                'Add your pincode'
              ) : shippingFeePaise === 0 ? (
                <span className="font-semibold text-forest">Free</span>
              ) : (
                rupees(shippingFeePaise)
              )}
            </SummaryRow>
            <div className="flex items-baseline justify-between border-t border-ink/15 pt-6">
              <span className="text-lead font-semibold text-ink">Total</span>
              <span className="tnum text-[2rem] font-semibold leading-10 text-ink">
                {shippingFeePaise == null ? '—' : rupees(displayTotalPaise)}
              </span>
            </div>
          </div>

          {preview.kind === 'error' && (
            <Notice tone="error" className="mt-4">
              <p>{preview.message} We cannot take payment until we have checked the amount.</p>
              <button
                type="button"
                onClick={() => setPreviewTry((n) => n + 1)}
                className="mt-2 font-semibold underline"
              >
                Try again
              </button>
            </Notice>
          )}
          {ready?.test_order && (
            <Notice tone="warn" className="mt-4">
              Test order: you pay ₹1 for each item and no delivery charge. The list above shows
              normal prices.
            </Notice>
          )}
          {ready?.below_minimum_charge && (
            <Notice tone="warn" className="mt-4">
              The smallest amount we can charge is ₹1. Use fewer coins, or add something to your
              cart.
            </Notice>
          )}
          {lineBlocked && (
            <Notice tone="warn" className="mt-4">
              Something in your cart cannot be ordered as it is.{' '}
              <Link href="/store/cart/" className="font-semibold underline">
                Fix it in your cart
              </Link>{' '}
              to continue.
            </Notice>
          )}
          {error && (
            <Notice tone="error" className="mt-4">
              <p>{error}</p>
              <UnpaidOrdersLink message={error} />
            </Notice>
          )}

          <div className="mt-6">
            {alreadyAccepted ? (
              <p className="text-note text-ink-muted">
                You have agreed to our{' '}
                <a href="/policies/terms/" target="_blank" rel="noopener" className={TEXT_LINK}>
                  Terms
                </a>
                ,{' '}
                <a href="/policies/privacy/" target="_blank" rel="noopener" className={TEXT_LINK}>
                  Privacy Policy
                </a>
                ,{' '}
                <a href="/policies/shipping/" target="_blank" rel="noopener" className={TEXT_LINK}>
                  Shipping policy
                </a>{' '}
                and{' '}
                <a href="/policies/refunds/" target="_blank" rel="noopener" className={TEXT_LINK}>
                  Refund policy
                </a>
                .
              </p>
            ) : (
              <ConsentLine
                checked={agreed}
                onChange={(v) => {
                  setAgreed(v);
                  if (v) setNeedTick(false);
                }}
                invalid={needTick && !agreed}
                action="place your order"
              />
            )}
          </div>

          <button
            type="button"
            onClick={onPay}
            disabled={waiting || lineBlocked || (preview.kind !== 'unsupported' && !priceOk)}
            aria-busy={waiting}
            className={`tnum mt-6 w-full ${PAY}`}
          >
            {waiting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {shippingFeePaise == null
              ? 'Pay securely'
              : displayTotalPaise <= 0
                ? 'Place order'
                : `Pay ${rupees(displayTotalPaise)}`}
          </button>
          {tried && !canPay && !waiting && (
            <p role="alert" className="mt-3 text-center text-note text-red-700">
              {!validNewAddress
                ? 'Your delivery address is not complete yet.'
                : serviceable === false
                  ? `We do not deliver to ${pincode} yet. Try another address.`
                  : 'We are still checking delivery to your pincode.'}
            </p>
          )}
          <p className="mt-4 flex items-center justify-center gap-2 text-note text-ink-muted">
            <Lock className="h-4 w-4" aria-hidden="true" /> Payment is handled by Razorpay
          </p>
        </aside>

        <div className="space-y-4 lg:col-start-1 lg:row-start-2">
          <p className="px-2 text-note text-ink-muted md:px-8">
            <span className="font-semibold text-ink">Returns. </span>
            {refundSummary(policy)}{' '}
            <a href="/policies/refunds/" target="_blank" rel="noopener" className={TEXT_LINK}>
              Refund policy
            </a>
          </p>
          <VerifyEmailNotice forOrder />
        </div>
      </div>
    </div>
  );
}
