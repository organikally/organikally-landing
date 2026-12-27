'use client';

import { forwardRef, useRef, useState } from 'react';
import { Loader2, Star } from 'lucide-react';
import { ApiError, storeApi, errorMessage } from '@/lib/store/client';
import { LIMITS } from '@/lib/store/limits';
import RatingStars from '@/components/store/RatingStars';
import { formatDate } from '@/lib/format';
import { FIELD, BTN_PRIMARY } from '@/components/store/ui/styles';
import { Notice } from '@/components/store/ui/Notice';
import type { DeliveryFeedback, StoreOrderView } from '@/lib/store/types';

const MAX_COMMENT = LIMITS.feedbackComment;
const WORDS = ['', 'Poor', 'Not good', 'Okay', 'Good', 'Excellent'];

// "How was the delivery?" One rating per order. Shows the customer's own rating once given.
const RateDelivery = forwardRef<
  HTMLElement,
  {
    order: StoreOrderView;
    /** Opened from the "rate your delivery" link in the email. */
    highlight: boolean;
    onRated: (fb: DeliveryFeedback) => void;
    /** Called when the server says it already has a rating, so the page can reload. */
    onConflict: () => void;
  }
>(function RateDelivery({ order, highlight, onRated, onConflict }, ref) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sending = useRef(false);
  const fb = order.feedback;

  if (order.status !== 'delivered' && !fb) {
    return highlight ? (
      <section ref={ref} className="rounded-card bg-white p-6 md:p-8">
        <Notice tone="info">You can rate the delivery once your order has arrived.</Notice>
      </section>
    ) : null;
  }

  if (fb) {
    return (
      <section ref={ref} aria-labelledby="rate-h" className="rounded-card bg-white p-6 md:p-8">
        <h2 id="rate-h" className="text-title">
          Your delivery rating
        </h2>
        <p className="mt-2 flex items-center gap-2">
          <RatingStars value={fb.rating} size={18} />
          <span className="text-note text-ink-muted">{WORDS[fb.rating] ?? ''}</span>
        </p>
        {fb.comment && (
          <p className="mt-2 whitespace-pre-line break-words text-note text-ink-muted">
            {fb.comment}
          </p>
        )}
        <p className="mt-2 text-note text-ink-muted">
          Thank you. Rated on {formatDate(fb.created_at)}.
        </p>
        {highlight && (
          <Notice tone="success" className="mt-3">
            You have already rated this delivery.
          </Notice>
        )}
      </section>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending.current) return;
    setError(null);
    if (rating < 1) {
      setError('Choose a star rating first.');
      return;
    }
    sending.current = true;
    setBusy(true);
    try {
      const saved = await storeApi.submitFeedback(order.code, {
        rating,
        ...(comment.trim() ? { comment: comment.trim() } : {}),
      });
      onRated(saved);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) onConflict();
      setError(errorMessage(err, 'We could not save your rating. Please try again.'));
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-labelledby="rate-h"
      className={`rounded-card p-6 outline-none md:p-8 ${highlight ? 'bg-market-maida' : 'bg-white'}`}
    >
      <h2 id="rate-h" className="text-title">
        How was the delivery?
      </h2>
      <p className="mt-1 text-note text-ink-muted">
        It takes a few seconds and helps us look after every parcel.
      </p>
      <form onSubmit={submit} className="mt-4">
        <div role="radiogroup" aria-label="Delivery rating" className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} ${n === 1 ? 'star' : 'stars'}, ${WORDS[n]}`}
              onClick={() => setRating(n)}
              className="rounded-md p-1.5 transition hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-deep"
            >
              <Star
                className={`h-8 w-8 ${n <= rating ? 'fill-[#F0B61A] text-[#F0B61A]' : 'text-ink-muted'}`}
                strokeWidth={1.5}
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
        <p className="mt-1 h-5 text-note text-ink-muted" aria-live="polite">
          {rating > 0 ? WORDS[rating] : ''}
        </p>
        <label htmlFor="rate-comment" className="mt-3 block text-note font-medium text-ink">
          Anything to add? <span className="font-normal text-ink-muted">(optional)</span>
        </label>
        <textarea
          id="rate-comment"
          rows={3}
          maxLength={MAX_COMMENT}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          className={`${FIELD} mt-1.5 resize-y`}
        />
        <p className="tnum mt-1 text-right text-note text-ink-muted">
          {comment.length}/{MAX_COMMENT}
        </p>
        {error && (
          <Notice tone="error" className="mt-2">
            {error}
          </Notice>
        )}
        <button type="submit" disabled={busy || rating < 1} className={`${BTN_PRIMARY} mt-3`}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Send rating
        </button>
      </form>
    </section>
  );
});

export default RateDelivery;
