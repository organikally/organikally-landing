'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { Tag, X } from 'lucide-react';
import { useCart } from '@/lib/store/cart-context';
import { useAuth } from '@/lib/store/auth-context';
import { LIMITS } from '@/lib/store/limits';
import { rupees } from '@/components/market/money';

// Coupon entry (STORE_CONTRACT §5.3). Validation is server-side: this only shows the
// server's `coupon_discount_paise` and never works out a discount itself.
export default function CouponField() {
  const { couponCode, couponDiscountPaise, couponFreeDelivery, applyCoupon, removeCoupon, busy } = useCart();
  const { isAuthed } = useAuth();
  const [code, setCode] = useState('');
  const [refusal, setRefusal] = useState<string | null>(null);
  const id = useId();

  if (!isAuthed) {
    return (
      <p className="text-note text-ink-muted">
        Have a coupon?{' '}
        <Link href="/store/login/?next=/store/cart/" className="font-semibold text-yellow-ink underline underline-offset-2 hover:text-ink">
          Sign in to use it
        </Link>
      </p>
    );
  }

  if (couponCode) {
    return (
      <div className="flex items-center justify-between rounded-full bg-market-pista py-1 pl-4 pr-1">
        <span className="tnum flex min-w-0 items-center gap-2 text-note font-semibold text-forest">
          <Tag className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{couponCode}</span>
          {couponDiscountPaise > 0 && <span className="shrink-0">saves {rupees(couponDiscountPaise)}</span>}
          {couponFreeDelivery && <span className="shrink-0">free delivery</span>}
        </span>
        <button
          type="button"
          onClick={() => removeCoupon()}
          disabled={busy}
          aria-label="Remove coupon"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-forest transition hover:bg-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    const refused = await applyCoupon(code);
    setRefusal(refused);
    if (!refused) setCode('');
  };

  return (
    <form onSubmit={submit}>
      <div className="flex gap-2">
        <input
          type="text"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setRefusal(null);
          }}
          placeholder="Coupon code"
          aria-label="Coupon code"
          aria-invalid={!!refusal || undefined}
          aria-describedby={refusal ? id : undefined}
          maxLength={LIMITS.couponCode}
          autoComplete="off"
          className="h-12 min-w-0 flex-1 rounded-full border border-line bg-white px-4 text-copy text-ink outline-none transition placeholder:text-ink-muted focus:border-forest"
        />
        <button
          type="submit"
          disabled={busy || !code.trim()}
          className="h-12 shrink-0 rounded-full border border-ink/20 px-6 text-copy font-semibold text-ink transition hover:bg-white disabled:opacity-50"
        >
          Apply
        </button>
      </div>
      {refusal && (
        <p id={id} role="alert" className="mt-2 text-note text-red-700">
          {refusal}
        </p>
      )}
    </form>
  );
}
