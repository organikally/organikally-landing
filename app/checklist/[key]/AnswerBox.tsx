'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChecklistField } from '@/lib/checklist';

const SAVE_AFTER_MS = 900;
type Status = 'idle' | 'saving' | 'saved' | 'failed';

/**
 * One box for a typed answer. It saves shortly after typing stops, when the box is left,
 * and when the page is closed. What was typed is never replaced by an older answer.
 */
export default function AnswerBox({
  field,
  saved,
  onSave,
}: {
  field: ChecklistField;
  saved: string;
  onSave: (fieldId: string, text: string) => Promise<boolean>;
}) {
  const [text, setText] = useState(saved);
  const [status, setStatus] = useState<Status>('idle');
  const latest = useRef(saved); // what is in the box
  const stored = useRef(saved); // what the server has
  const sending = useRef(false);
  const mounted = useRef(true);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    if (sending.current) return;
    sending.current = true;
    // Loop: more may be typed while a save is on its way.
    while (latest.current.trim() !== stored.current) {
      const sent = latest.current.trim();
      if (mounted.current) setStatus('saving');
      if (!(await onSave(field.id, sent))) {
        if (mounted.current) setStatus('failed');
        sending.current = false;
        return;
      }
      stored.current = sent;
      if (mounted.current) setStatus('saved');
    }
    sending.current = false;
  }, [field.id, onSave]);

  // Someone else changed the answer: show it, unless this box holds unsaved text.
  useEffect(() => {
    if (sending.current || latest.current.trim() !== stored.current || saved === stored.current) return;
    stored.current = saved;
    latest.current = saved;
    setText(saved);
    setStatus('idle');
  }, [saved]);

  useEffect(() => {
    mounted.current = true;
    const onHide = () => {
      if (document.hidden) void flush();
    };
    const retry = () => void flush();
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('online', retry);
    return () => {
      mounted.current = false;
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('online', retry);
      void flush();
    };
  }, [flush]);

  const change = (value: string) => {
    latest.current = value;
    setText(value);
    setStatus('idle');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), SAVE_AFTER_MS);
  };

  const id = `answer-${field.id}`;
  const shared = {
    id,
    value: text,
    maxLength: 1000,
    placeholder: field.hint ?? undefined,
    autoComplete: 'off',
    'aria-describedby': `${id}-status`,
    onBlur: () => void flush(),
    className: `mt-1 block w-full rounded-chip border bg-white px-3 py-2 text-base font-normal text-ink placeholder:text-ink-faint ${
      status === 'failed' ? 'border-rust' : 'border-ink-faint'
    }`,
  };

  return (
    <div className={field.kind === 'long' ? 'w-full max-w-xl' : 'w-full sm:w-52'}>
      <label htmlFor={id} className="text-base text-ink-muted">
        {field.label}
      </label>
      {field.kind === 'long' ? (
        <textarea {...shared} rows={3} onChange={(e) => change(e.target.value)} />
      ) : (
        <input
          {...shared}
          type="text"
          inputMode={field.kind === 'number' ? 'decimal' : undefined}
          onChange={(e) => change(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void flush()}
        />
      )}
      <p
        id={`${id}-status`}
        role="status"
        className={`mt-0.5 min-h-6 text-sm leading-6 ${status === 'failed' ? 'font-semibold text-rust' : 'text-ink-muted'}`}
      >
        {status === 'saving' && 'Saving'}
        {status === 'saved' && 'Saved'}
        {status === 'failed' && (
          <>
            Not saved.{' '}
            <button type="button" onClick={() => void flush()} className="min-h-6 underline">
              Try again
            </button>
          </>
        )}
      </p>
    </div>
  );
}
