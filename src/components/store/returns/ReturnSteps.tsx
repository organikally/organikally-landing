'use client';

import { Check, Minus, PackageOpen, Plus } from 'lucide-react';
import {
  KIND_LABELS,
  MAX_NOTE,
  MAX_PHOTOS,
  REASON_LABELS,
  RETURN_STEPS,
  clampQty,
} from '@/lib/store/return-rules';
import { FIELD } from '@/components/store/ui/styles';
import type { ReturnKind, ReturnOptions, ReturnReason } from '@/lib/store/types';
import PhotoPicker from './PhotoPicker';
import type { usePhotoUploads } from './usePhotoUploads';

const ART = '/media/help';

const REASON_ART: Record<ReturnReason, string> = {
  damaged: 'reason-damaged',
  leaking: 'reason-leaking',
  wrong_item: 'reason-wrong',
  expired: 'reason-expired',
  defective: 'reason-spoiled',
};

const KINDS: { kind: ReturnKind; art: string; title: string; help: string }[] = [
  { kind: 'return', art: 'step-money', title: 'Money back', help: 'To the way you paid' },
  { kind: 'replacement', art: 'reason-fresh', title: 'Same pack again', help: 'Free, if we have it in stock' },
];

type Lines = ReturnOptions['lines'];

/** A painting or a pack picture; decorative, so the words beside it carry the meaning. */
function Art({ src, className }: { src: string; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" width={360} height={360} className={className} />;
}

function Question({ title, help }: { title: string; help: string }) {
  return (
    <div className="mb-6">
      <h2 tabIndex={-1} className="text-title outline-none">
        {title}
      </h2>
      <p className="mt-1 text-copy text-ink-muted">{help}</p>
    </div>
  );
}

function PackPicture({ src }: { src?: string }) {
  return (
    <span className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-surface sm:h-24 sm:w-24">
      {src ? (
        <Art src={src} className="h-full w-full object-cover" />
      ) : (
        <PackageOpen className="h-8 w-8 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
      )}
    </span>
  );
}

/** Where the shopper is. A step already passed can be tapped to go back to it. */
export function StepBar({ step, onBack }: { step: number; onBack: (n: number) => void }) {
  return (
    <ol className="mt-6 grid grid-cols-4 gap-2" aria-label="Steps">
      {RETURN_STEPS.map((label, i) => (
        <li key={label} aria-current={i === step ? 'step' : undefined}>
          <button
            type="button"
            disabled={i >= step}
            onClick={() => onBack(i)}
            className="block w-full min-h-11 text-left disabled:cursor-default"
          >
            <span className={`block h-2 rounded-full ${i <= step ? 'bg-forest' : 'bg-line'}`} />
            <span className={`mt-2 block text-note ${i === step ? 'font-semibold text-ink' : 'text-ink-muted'}`}>
              {i + 1}. {label}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}

export function PacksStep({
  lines,
  qty,
  pictures,
  setQty,
}: {
  lines: Lines;
  qty: Record<string, number>;
  pictures: Record<string, string>;
  setQty: React.Dispatch<React.SetStateAction<Record<string, number>>>;
}) {
  const set = (id: string, value: number, max: number) =>
    setQty((q) => ({ ...q, [id]: clampQty(value, max) }));
  return (
    <>
      <Question title="Which pack has the problem?" help="Tap it. Choose more than one if you need to." />
      <ul className="space-y-3">
        {lines.map((l) => {
          const value = qty[l.sku_id] ?? 0;
          const none = l.returnable_qty <= 0;
          const on = value > 0;
          return (
            <li
              key={l.sku_id}
              className={`rounded-2xl border-2 transition ${on ? 'border-forest bg-market-pista/40' : 'border-line'} ${none ? 'opacity-60' : ''}`}
            >
              <button
                type="button"
                aria-pressed={on}
                disabled={none}
                onClick={() => set(l.sku_id, on ? 0 : 1, l.returnable_qty)}
                className="flex w-full items-center gap-4 p-3 text-left sm:p-4"
              >
                <PackPicture src={pictures[l.sku_id]} />
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-copy font-semibold text-ink">{l.name}</span>
                  <span className="block text-note text-ink-muted">
                    {none
                      ? 'Already requested'
                      : `You bought ${l.qty}${l.returnable_qty < l.qty ? `, ${l.returnable_qty} can still be returned` : ''}`}
                  </span>
                </span>
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${on ? 'border-forest bg-forest text-paper' : 'border-line'}`}
                  aria-hidden="true"
                >
                  {on && <Check className="h-4 w-4" strokeWidth={3} />}
                </span>
              </button>
              {on && l.returnable_qty > 1 && (
                <div
                  className="flex items-center justify-between gap-3 border-t border-line px-4 py-3"
                  role="group"
                  aria-label={`Quantity for ${l.name}`}
                >
                  <span className="text-note font-semibold text-ink">How many?</span>
                  <span className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={`One fewer ${l.name}`}
                      onClick={() => set(l.sku_id, value - 1, l.returnable_qty)}
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-ink/20 bg-white text-ink"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="tnum w-8 text-center font-semibold text-ink" aria-live="polite">
                      {value}
                    </span>
                    <button
                      type="button"
                      aria-label={`One more ${l.name}`}
                      disabled={value >= l.returnable_qty}
                      onClick={() => set(l.sku_id, value + 1, l.returnable_qty)}
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-ink/20 bg-white text-ink disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

const tile = (on: boolean) =>
  `flex h-full cursor-pointer flex-col items-center rounded-2xl border-2 p-3 text-center transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-forest ${
    on ? 'border-forest bg-market-pista/40' : 'border-line hover:border-ink/30'
  }`;

export function ProblemStep({
  reasons,
  reason,
  setReason,
  note,
  setNote,
}: {
  reasons: ReturnReason[];
  reason: ReturnReason | '';
  setReason: (r: ReturnReason) => void;
  note: string;
  setNote: (v: string) => void;
}) {
  return (
    <>
      <Question title="What went wrong?" help="Pick the closest one." />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {reasons.map((r) => (
          <li key={r} className="last:odd:col-span-2 sm:last:odd:col-span-1">
            <label className={tile(reason === r)}>
              <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} className="sr-only" />
              <Art src={`${ART}/${REASON_ART[r]}.webp`} className="h-20 w-20 sm:h-32 sm:w-32" />
              <span className="mt-2 text-copy font-semibold text-ink">{REASON_LABELS[r] ?? r}</span>
            </label>
          </li>
        ))}
      </ul>
      <label htmlFor="return-note" className="mt-6 block text-copy font-semibold text-ink">
        Tell us more <span className="font-normal text-ink-muted">(optional)</span>
      </label>
      <textarea
        id="return-note"
        rows={3}
        maxLength={MAX_NOTE}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className={`${FIELD} mt-2 resize-y`}
        placeholder="For example: the bottle cap was cracked when it arrived."
      />
    </>
  );
}

export function PhotosStep({
  photos,
  disabled,
}: {
  photos: ReturnType<typeof usePhotoUploads>;
  disabled: boolean;
}) {
  return (
    <>
      <Question title="Show us" help={`1 to ${MAX_PHOTOS} photos. Only our team sees them.`} />
      <div className="mb-6 flex items-center gap-4 rounded-2xl bg-surface p-4">
        <Art src={`${ART}/step-photo.webp`} className="h-24 w-24 shrink-0 sm:h-32 sm:w-32" />
        <ul className="space-y-1.5 text-copy text-ink">
          {['The whole pack', 'The damage, close up', 'The outer box'].map((tip) => (
            <li key={tip} className="flex items-center gap-2">
              <Check className="h-4 w-4 shrink-0 text-forest" strokeWidth={3} aria-hidden="true" />
              {tip}
            </li>
          ))}
        </ul>
      </div>
      <PhotoPicker
        slots={photos.slots}
        notice={photos.notice}
        disabled={disabled}
        onAdd={photos.add}
        onRemove={photos.remove}
        onRetry={photos.retry}
      />
      {photos.pending > 0 && (
        <p className="mt-2 text-note text-ink-muted">Waiting for your photos to finish uploading.</p>
      )}
    </>
  );
}

export function FixStep({
  kind,
  setKind,
  lines,
  qty,
  pictures,
  reason,
  photos,
  onChange,
}: {
  kind: ReturnKind;
  setKind: (k: ReturnKind) => void;
  lines: Lines;
  qty: Record<string, number>;
  pictures: Record<string, string>;
  reason: ReturnReason | '';
  photos: string[];
  onChange: (step: number) => void;
}) {
  const chosen = lines.filter((l) => (qty[l.sku_id] ?? 0) > 0);
  const change = (step: number, what: string) => (
    <button
      type="button"
      onClick={() => onChange(step)}
      className="min-h-11 shrink-0 text-note font-semibold text-yellow-ink underline underline-offset-2"
    >
      Change <span className="sr-only">{what}</span>
    </button>
  );
  return (
    <>
      <Question title="How should we fix it?" help="We check your photos first, then do this." />
      <ul className="grid grid-cols-2 gap-3">
        {KINDS.map((k) => (
          <li key={k.kind}>
            <label className={tile(kind === k.kind)}>
              <input type="radio" name="kind" checked={kind === k.kind} onChange={() => setKind(k.kind)} className="sr-only" />
              <Art src={`${ART}/${k.art}.webp`} className="h-28 w-28 sm:h-36 sm:w-36" />
              <span className="mt-2 text-copy font-semibold text-ink">
                {k.title}
                <span className="sr-only"> ({KIND_LABELS[k.kind]})</span>
              </span>
              <span className="text-note text-ink-muted">{k.help}</span>
            </label>
          </li>
        ))}
      </ul>

      <h3 className="mt-8 text-copy font-semibold text-ink">Check before you send</h3>
      <ul className="mt-2 divide-y divide-line rounded-2xl border border-line">
        <li className="flex items-center gap-3 p-3">
          <span className="flex min-w-0 flex-1 flex-col gap-2">
            {chosen.map((l) => (
              <span key={l.sku_id} className="flex items-center gap-3">
                <span className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-surface">
                  {pictures[l.sku_id] ? <Art src={pictures[l.sku_id]!} className="h-full w-full object-cover" /> : null}
                </span>
                <span className="min-w-0 break-words text-note text-ink">
                  {qty[l.sku_id]} × {l.name}
                </span>
              </span>
            ))}
          </span>
          {change(0, 'the packs')}
        </li>
        <li className="flex items-center gap-3 p-3">
          <span className="flex-1 text-note text-ink">{reason ? REASON_LABELS[reason] : ''}</span>
          {change(1, 'the problem')}
        </li>
        <li className="flex items-center gap-3 p-3">
          <span className="flex flex-1 flex-wrap gap-2">
            {photos.map((src) => (
              <span key={src} className="h-12 w-12 overflow-hidden rounded-xl bg-surface">
                <Art src={src} className="h-full w-full object-cover" />
              </span>
            ))}
          </span>
          {change(2, 'the photos')}
        </li>
      </ul>
    </>
  );
}
