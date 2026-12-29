'use client';

import { useState } from 'react';
import { Check, Copy, Mail } from 'lucide-react';
import { BTN_PRIMARY, FIELD, LABEL } from '@/components/store/ui/styles';
import { lookOf } from '@/components/market/data';
import WhatsappIcon from '@/components/ui/WhatsappIcon';
import { departments, site } from '@/lib/site';

const BUYERS = [
  { key: 'A shop', label: 'A shop', image: 'kirana', alt: 'A shopkeeper filling a paper bag with toor dal' },
  { key: 'A kitchen', label: 'A kitchen or restaurant', image: 'restaurant', alt: 'Tadka going into a large brass pot of dal' },
  { key: 'Gifting', label: 'Gifting', image: 'hamper', alt: 'A gift basket with oil, gur, dal and marigolds' },
  { key: 'A distributor', label: 'A distributor', image: 'tempo', alt: 'A small delivery tempo loaded with cartons and sacks' },
];

const SOLD = departments.filter((d) => d.key !== 'Snacks');

/**
 * Three questions that write the enquiry for you. Nothing is sent from here: it opens in the
 * buyer's own email, or they copy it.
 */
export default function PriceSlip({ whatsappNumber }: { whatsappNumber: string | null }) {
  const [buyer, setBuyer] = useState(BUYERS[0]!.key);
  const [goods, setGoods] = useState<string[]>([]);
  const [amount, setAmount] = useState('');
  const [city, setCity] = useState('');
  const [copied, setCopied] = useState(false);

  const toggle = (label: string) =>
    setGoods((g) => (g.includes(label) ? g.filter((x) => x !== label) : [...g, label]));

  const message = [
    'Hi Organikally, please send me a bulk price.',
    `I am buying for: ${buyer.toLowerCase()}`,
    `I need: ${goods.length ? goods.join(', ') : '(which products)'}`,
    `How much: ${amount.trim() || '(kg or litres a month)'}`,
    `Where: ${city.trim() || '(city and pincode)'}`,
  ].join('\n');
  const mail = `mailto:${site.email}?subject=${encodeURIComponent('Wholesale enquiry')}&body=${encodeURIComponent(message)}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="slip" aria-labelledby="who" className="mt-16 scroll-mt-28 lg:mt-24">
      <fieldset>
        <legend>
          <h2 id="who" className="text-head">
            Who is it for?
          </h2>
        </legend>
        <div className="mt-8 grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-4">
          {BUYERS.map((b) => {
            const on = b.key === buyer;
            return (
              <label key={b.key} className="group cursor-pointer">
                <input
                  type="radio"
                  name="buyer"
                  value={b.key}
                  checked={on}
                  onChange={() => setBuyer(b.key)}
                  className="peer sr-only"
                />
                <span
                  className={`block overflow-hidden rounded-card outline outline-4 outline-offset-4 transition-[outline-color] peer-focus-visible:outline-yellow-ink ${on ? 'outline-forest' : 'outline-transparent'}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/media/pages/${b.image}.webp`}
                    alt={b.alt}
                    width={800}
                    height={533}
                    loading="lazy"
                    className="aspect-square w-full object-cover transition-transform duration-500 ease-brand group-hover:scale-[1.03]"
                  />
                </span>
                <span className="mt-4 flex items-center gap-2 text-copy font-semibold text-ink md:text-lead">
                  {on && <Check className="h-5 w-5 shrink-0 text-forest" strokeWidth={3} aria-hidden="true" />}
                  {b.label}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-12 grid items-start gap-8 lg:mt-16 lg:grid-cols-[7fr_5fr] lg:gap-12">
        <div>
          <fieldset>
            <legend>
              <h2 className="text-title md:text-[2rem] md:!leading-10">What do you need?</h2>
            </legend>
            <div className="mt-6 flex flex-wrap gap-3">
              {SOLD.map((d) => {
                const on = goods.includes(d.label);
                return (
                  <label
                    key={d.key}
                    className={`flex min-h-14 cursor-pointer items-center gap-2 rounded-full py-1 pl-3 pr-5 text-copy font-semibold text-ink transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-forest ${on ? 'bg-market-haldi' : 'bg-white hover:bg-market-pista'}`}
                  >
                    <input type="checkbox" checked={on} onChange={() => toggle(d.label)} className="sr-only" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={lookOf(d.key).art} alt="" width={44} height={40} className="h-10 w-11 object-contain" />
                    {d.label}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <div>
              <label htmlFor="amount" className={LABEL}>
                How much in a month?
              </label>
              <input
                id="amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="200 kg dal, 50 L oil"
                className={FIELD}
              />
            </div>
            <div>
              <label htmlFor="city" className={LABEL}>
                Where should it go?
              </label>
              <input
                id="city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City and pincode"
                autoComplete="address-level2"
                className={FIELD}
              />
            </div>
          </div>
        </div>

        <div className="rounded-card bg-white p-6 md:p-8">
          <h2 className="text-title">Your message is ready</h2>
          <p className="mt-4 whitespace-pre-line rounded-2xl bg-market-ground p-4 text-copy text-ink" aria-live="polite">
            {message}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {whatsappNumber && (
              <a
                href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className={BTN_PRIMARY}>
                <WhatsappIcon className="h-5 w-5" />
                Send on WhatsApp
              </a>
            )}
            <a href={mail} className={BTN_PRIMARY}>
              <Mail className="h-5 w-5" aria-hidden="true" />
              Open in email
            </a>
            <button
              type="button"
              onClick={copy}
              className="inline-flex min-h-12 items-center gap-2 rounded-full px-4 text-copy font-semibold text-forest underline-offset-4 hover:underline"
            >
              {copied ? <Check className="h-5 w-5" aria-hidden="true" /> : <Copy className="h-5 w-5" aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy it'}
            </button>
          </div>
          <p className="mt-4 text-note text-ink-muted">Or write to {site.email}. We answer with a price for your amount.</p>
        </div>
      </div>
    </section>
  );
}
