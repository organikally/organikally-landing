'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Timer, X } from 'lucide-react';
import { clock, stepTime } from '@/lib/recipes/time';
import { BTN_PRIMARY } from '@/components/store/ui/styles';

export type CookStep = { text: string; image: string | null };

function beep() {
  try {
    const ctx = new AudioContext();
    [0, 0.35, 0.7].forEach((at) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.2, ctx.currentTime + at);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + 0.25);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + at);
      osc.stop(ctx.currentTime + at + 0.25);
    });
    window.setTimeout(() => void ctx.close(), 1500);
  } catch {
    // No sound on this browser. The words on the screen still say it.
  }
}

/** One step filling the screen, big enough to read from the stove, with a timer and a screen that stays on. */
export default function CookMode({ title, steps }: { title: string; steps: CookStep[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const [timer, setTimer] = useState<{ step: number; ends: number } | null>(null);
  const [left, setLeft] = useState(0);

  const step = steps[at]!;
  const time = stepTime(step.text);
  const last = at === steps.length - 1;
  const rang = timer !== null && left === 0;

  const show = () => {
    setAt(0);
    dialog.current?.showModal();
    setOpen(true);
  };
  const close = () => dialog.current?.close();
  const go = useCallback(
    (by: number) => setAt((n) => Math.max(0, Math.min(steps.length - 1, n + by))),
    [steps.length],
  );

  useEffect(() => {
    if (!open) return;
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', keys);
    document.documentElement.style.overflow = 'hidden';
    // Keep the screen on. Browsers drop this when the page is hidden, so ask again on return.
    let lock: WakeLockSentinel | null = null;
    let done = false;
    const hold = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const got = await navigator.wakeLock?.request('screen');
        if (done) void got?.release();
        else lock = got ?? null;
      } catch {
        // Not allowed, for example on low battery. Cooking works without it.
      }
    };
    void hold();
    document.addEventListener('visibilitychange', hold);
    return () => {
      done = true;
      window.removeEventListener('keydown', keys);
      document.removeEventListener('visibilitychange', hold);
      document.documentElement.style.overflow = '';
      void lock?.release();
    };
  }, [open, go]);

  useEffect(() => {
    if (!timer) return;
    const tick = () => {
      const s = Math.max(0, Math.ceil((timer.ends - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) {
        window.clearInterval(id);
        beep();
      }
    };
    const id = window.setInterval(tick, 250);
    tick();
    return () => window.clearInterval(id);
  }, [timer]);

  const start = (minutes: number) => {
    setLeft(minutes * 60);
    setTimer({ step: at, ends: Date.now() + minutes * 60_000 });
  };

  return (
    <>
      <button type="button" onClick={show} className={BTN_PRIMARY}>
        Start cooking
      </button>
      <dialog
        ref={dialog}
        aria-label={`Cook ${title}`}
        onClose={() => {
          setOpen(false);
          setTimer(null);
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-forest p-0 text-paper"
      >
        <div className="flex h-full flex-col gap-4 p-4 md:gap-6 md:p-8">
          <div className="flex items-center gap-4">
            <ol className="flex flex-1 gap-1.5" aria-hidden="true">
              {steps.map((s, i) => (
                <li
                  key={s.text}
                  className={`h-2 flex-1 rounded-full ${i <= at ? 'bg-yellow' : 'bg-paper/25'}`}
                />
              ))}
            </ol>
            <button
              type="button"
              onClick={close}
              aria-label="Stop cooking"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-paper/15 transition hover:bg-paper/25"
            >
              <X className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>

          <div className="grid min-h-0 flex-1 auto-rows-min content-start gap-6 overflow-y-auto md:grid-cols-2 md:content-center md:items-center md:gap-12">
            {step.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={step.image}
                src={step.image}
                alt=""
                className="mx-auto aspect-[4/3] max-h-[38dvh] w-full rounded-card object-cover md:aspect-square md:max-h-[68dvh] md:w-auto lg:rounded-[40px]"
              />
            )}
            <div className={step.image ? '' : 'md:col-span-2'} aria-live="polite">
              <p className="tnum text-copy font-semibold text-yellow">
                Step {at + 1} of {steps.length}
              </p>
              <p className="mt-2 text-pretty text-[1.375rem] leading-8 md:text-[2rem] md:leading-[2.75rem]">
                {step.text}
              </p>
              {time && time.from <= 240 && timer?.step !== at && (
                <button
                  type="button"
                  onClick={() => start(time.from)}
                  className="tnum mt-6 inline-flex min-h-12 items-center gap-3 rounded-full bg-paper/15 px-6 text-copy font-semibold transition hover:bg-paper/25"
                >
                  <Timer className="h-5 w-5" aria-hidden="true" />
                  {timer && !rang
                    ? `Change the timer to ${time.from} min`
                    : `Set ${time.from} min timer`}
                </button>
              )}
            </div>
          </div>

          {timer && (
            <div
              role={rang ? 'alert' : 'timer'}
              className={`tnum flex items-center justify-between gap-4 rounded-2xl px-6 py-3 ${rang ? 'bg-yellow text-ink' : 'bg-paper/15'}`}
            >
              <span className="text-copy">
                {rang ? `Time is up for step ${timer.step + 1}` : `Step ${timer.step + 1}`}
              </span>
              <span className="flex items-center gap-4">
                {!rang && (
                  <span className="text-[2rem] font-semibold leading-10">{clock(left)}</span>
                )}
                <button
                  type="button"
                  onClick={() => setTimer(null)}
                  className="min-h-10 text-copy font-semibold underline underline-offset-4"
                >
                  {rang ? 'OK' : 'Stop'}
                </button>
              </span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 md:gap-6">
            <button
              type="button"
              onClick={() => go(-1)}
              disabled={at === 0}
              className="flex min-h-16 items-center justify-center gap-3 rounded-full bg-paper/15 text-lead font-semibold transition hover:bg-paper/25 disabled:opacity-40"
            >
              <ArrowLeft className="h-6 w-6" aria-hidden="true" />
              Back
            </button>
            <button
              type="button"
              onClick={() => (last ? close() : go(1))}
              className="flex min-h-16 items-center justify-center gap-3 rounded-full bg-yellow text-lead font-semibold text-ink transition hover:bg-yellow-deep"
            >
              {last ? 'Done' : 'Next'}
              {!last && <ArrowRight className="h-6 w-6" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
