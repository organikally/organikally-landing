import Link from 'next/link';
import { BTN_PRIMARY, BTN_SECONDARY, PAGE } from '@/components/store/ui/styles';
import { Notice } from '@/components/store/ui/Notice';

export type TrackTimes = { dispatch: string; transit: string };

const ART = '/media/help';

/** A painting; decorative, so the words beside it carry the meaning. */
function Art({ name, className }: { name: string; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`${ART}/${name}.webp`} alt="" width={360} height={360} className={className} />;
}

/** Tracking with no link to follow: where to look, and how a parcel travels. */
export default function TrackHelp({
  isAuthed,
  times,
  notFound,
}: {
  isAuthed: boolean;
  times: TrackTimes;
  notFound?: boolean;
}) {
  const journey = [
    { art: 'help-payment', title: 'Paid', text: 'Your order is confirmed.' },
    { art: 'help-order', title: 'Packed', text: `Within ${times.dispatch}.` },
    { art: 'help-delivery', title: 'On the way', text: `Usually ${times.transit} with the courier.` },
    { art: 'help-done', title: 'Delivered', text: 'Something wrong? Tell us from your order.' },
  ];
  return (
    <div className={PAGE}>
      {notFound && (
        <Notice tone="warn" className="mb-4">
          We could not find an order for this link. Check that you copied the whole link from your email, or see
          your orders in your account.
        </Notice>
      )}

      <section className="relative overflow-hidden rounded-card bg-[#f6e8cf]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`${ART}/track-banner.webp`}
          alt=""
          width={1600}
          height={700}
          className="h-52 w-full object-cover object-right md:absolute md:inset-y-0 md:right-0 md:h-full md:w-[68%]"
        />
        <div className="relative flex flex-col items-start justify-center gap-3 p-6 md:min-h-[380px] md:w-[46%] md:bg-gradient-to-r md:from-[#f6e8cf] md:from-70% md:to-transparent md:p-10">
          <h1 className="text-head">Track your order</h1>
          <p className="max-w-sm text-lead text-ink">Where is your parcel? Two ways to see, no order number to hunt for.</p>
          <Link href="/store/orders/" className={`${BTN_PRIMARY} mt-2 w-full sm:w-auto`}>
            {isAuthed ? 'My orders' : 'Sign in to see my orders'}
          </Link>
        </div>
      </section>

      <ul className="mt-4 grid gap-3 md:grid-cols-2 md:gap-4">
        <li className="flex items-center gap-4 rounded-card bg-white p-5">
          <Art name="help-postbox" className="h-24 w-24 shrink-0" />
          <div>
            <h2 className="text-lead font-semibold text-forest-deep">The link in your email</h2>
            <p className="mt-1 text-copy text-ink">
              Open it from your shipping email. It shows your parcel without signing in.
            </p>
          </div>
        </li>
        <li className="flex items-center gap-4 rounded-card bg-white p-5">
          <Art name="help-account" className="h-24 w-24 shrink-0" />
          <div>
            <h2 className="text-lead font-semibold text-forest-deep">Your account</h2>
            <p className="mt-1 text-copy text-ink">Every order you have placed, with where each one is now.</p>
          </div>
        </li>
      </ul>

      <section aria-labelledby="journey" className="mt-10">
        <h2 id="journey" className="text-title">
          How your parcel travels
        </h2>
        <ol className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {journey.map((s, i) => (
            <li key={s.title} className="flex flex-col items-center rounded-card bg-white p-4 text-center md:p-6">
              <Art name={s.art} className="h-24 w-24 md:h-32 md:w-32" />
              <span className="mt-3 flex h-7 w-7 items-center justify-center rounded-full bg-forest text-note font-semibold text-paper">
                {i + 1}
              </span>
              <span className="mt-2 text-copy font-semibold text-ink">{s.title}</span>
              <span className="mt-0.5 text-note text-ink-muted">{s.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-8 flex flex-col items-center gap-4 rounded-card border border-line bg-surface p-5 text-center md:flex-row md:text-left">
        <Art name="help-team" className="h-24 w-24 shrink-0" />
        <div className="flex-1">
          <p className="text-copy font-semibold text-ink">Link not working, or parcel late?</p>
          <p className="text-note text-ink-muted">Write to us and we will be on it within 24 hours.</p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/store/support/new/?category=delivery" className={`${BTN_SECONDARY} min-h-11 bg-white`}>
            Ask about my parcel
          </Link>
          {!isAuthed && (
            <Link href="/grievance/" className={`${BTN_SECONDARY} min-h-11 bg-white`}>
              Write without signing in
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
