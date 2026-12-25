'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  mergeDone,
  progress,
  sectionTasks,
  visibleSections,
  type Checklist,
  type ChecklistRow,
  type ChecklistTask,
  type DoneMap,
  type View,
} from '@/lib/checklist';
import { PUBLIC_API_BASE } from '@/lib/store/client';

const REFRESH_MS = 20_000;
const VIEWS: { id: View; label: string }[] = [
  { id: 'all', label: 'All tasks' },
  { id: 'todo', label: 'Still to do' },
  { id: 'first', label: 'Do first' },
];

export default function ChecklistBoard({ listKey, initial }: { listKey: string; initial: Checklist }) {
  const [done, setDone] = useState<DoneMap>(initial.done);
  const [view, setView] = useState<View>('all');
  const [query, setQuery] = useState('');
  const [keep, setKeep] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState('');
  const saving = useRef(new Set<string>());
  // Counts local changes, so an answer that was asked for before a tick is not used after it.
  const version = useRef(0);
  const url = `${PUBLIC_API_BASE}/store/checklists/${listKey}`;

  const refresh = useCallback(async () => {
    if (document.hidden) return;
    const asked = version.current;
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) return;
      const body = (await res.json()) as Checklist;
      if (asked === version.current) setDone((local) => mergeDone(body.done, local, saving.current));
    } catch {
      // Offline: keep what is on screen. The next refresh catches up.
    }
  }, [url]);

  // Show ticks made by other people without a reload.
  useEffect(() => {
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [refresh]);

  const toggle = async (task: ChecklistTask, checked: boolean) => {
    if (saving.current.has(task.id)) return;
    const put = (on: boolean) =>
      setDone((d) => {
        const next = { ...d };
        if (on) next[task.id] = new Date().toISOString();
        else delete next[task.id];
        return next;
      });
    saving.current.add(task.id);
    version.current += 1;
    setError('');
    setKeep((k) => new Set(k).add(task.id));
    put(checked);
    try {
      const res = await fetch(`${url}/tasks/${task.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ done: checked }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(String(res.status));
    } catch {
      put(!checked);
      setError(`Not saved: “${task.text}”. Check your internet and try again.`);
    } finally {
      saving.current.delete(task.id);
      version.current += 1;
    }
  };

  const rowsById = useMemo(
    () => new Map(initial.sections.flatMap((s) => s.rows).map((r) => [r.id, r])),
    [initial.sections],
  );
  const shown = visibleSections(initial.sections, done, view, query, keep);
  const total = progress(initial.sections.flatMap(sectionTasks), done);
  const percent = total.total ? (total.done / total.total) * 100 : 0;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-paper">
        <div className="mx-auto flex max-w-container items-center gap-4 px-5 py-3 md:px-10">
          <img src="/brand/organikally-wordmark.webp" alt="Organikaly" className="h-8 w-auto md:h-9" />
          <div className="ml-auto flex items-center gap-3">
            <div
              role="progressbar"
              aria-label="Tasks done"
              aria-valuenow={total.done}
              aria-valuemin={0}
              aria-valuemax={total.total}
              className="h-2.5 w-20 overflow-hidden rounded-full bg-line sm:w-48"
            >
              <div className="h-full bg-forest" style={{ width: `${percent}%` }} />
            </div>
            <p className="tnum whitespace-nowrap text-base font-semibold">
              {total.done} of {total.total} done
            </p>
          </div>
        </div>
      </header>

      <main id="main">
        <div className="bg-forest-deep text-paper">
          <div className="mx-auto max-w-container px-5 py-10 md:px-10 md:py-14">
            <h1 className="t-headline text-paper">{initial.title}</h1>
            {initial.intro && <p className="mt-4 max-w-measure text-lg text-paper/90">{initial.intro}</p>}
            <p className="mt-3 max-w-measure text-base text-paper/80">
              Ticks save by themselves. Everyone with this link sees them.
              {initial.checked_on && ` List checked on ${initial.checked_on}.`}
            </p>
            <nav aria-label="Sections" className="mt-7 flex flex-wrap gap-2">
              {initial.sections.map((s) => {
                const p = progress(sectionTasks(s), done);
                return (
                  <a
                    key={s.id}
                    href={`#${s.id}`}
                    onClick={() => {
                      setView('all');
                      setQuery('');
                    }}
                    className="flex min-h-11 items-center gap-2 rounded-full border border-paper/40 px-4 text-base font-medium hover:bg-paper hover:text-forest-deep"
                  >
                    {s.title}
                    <span className="tnum text-sm opacity-80">
                      {p.done}/{p.total}
                    </span>
                  </a>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="mx-auto max-w-container px-5 pb-24 md:px-10">
          <div className="flex flex-wrap items-end gap-3 pt-8">
            <label className="min-w-0 flex-1 basis-64 text-sm font-semibold">
              Search
              <input
                id="checklist-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Product or task"
                className="mt-1 block min-h-11 w-full rounded-chip border border-ink-faint bg-white px-4 text-base font-normal"
              />
            </label>
            <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
              {VIEWS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={view === v.id}
                  onClick={() => {
                    setView(v.id);
                    setKeep(new Set());
                  }}
                  className={`min-h-11 rounded-chip border px-4 text-base font-medium ${
                    view === v.id ? 'border-forest bg-forest text-paper' : 'border-ink-faint bg-white hover:border-forest'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>

          {shown.length === 0 && (
            <p className="py-16 text-lg" role="status">
              {query ? 'Nothing matches this search.' : 'Everything here is done.'}
            </p>
          )}

          {shown.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="scroll-mt-14 pt-12">
              <h2 id={`${s.id}-title`} className="t-title text-forest">
                {s.title}
              </h2>
              {s.note && <p className="mt-2 max-w-measure text-base text-ink-muted">{s.note}</p>}
              <div className="mt-5 border-b border-line">
                {s.rows.map((r) => (
                  <Row
                    key={r.id}
                    row={r}
                    full={rowsById.get(r.id) ?? r}
                    see={r.see.map((id) => rowsById.get(id)).filter((x): x is ChecklistRow => !!x)}
                    done={done}
                    onToggle={toggle}
                    onSee={() => {
                      setView('all');
                      setQuery('');
                    }}
                  />
                ))}
              </div>
            </section>
          ))}

          {initial.footnote && (
            <p className="mt-14 max-w-measure text-base text-ink-muted">{initial.footnote}</p>
          )}
        </div>
      </main>

      <div role="alert" className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-xl">
        {error && (
          <div className="flex items-start gap-3 rounded-chip bg-ink px-4 py-3 text-base text-paper shadow-lg">
            <p className="min-w-0 flex-1">{error}</p>
            <button type="button" onClick={() => setError('')} className="min-h-11 px-2 font-semibold underline">
              Close
            </button>
          </div>
        )}
      </div>
    </>
  );
}

function Row({
  row,
  full,
  see,
  done,
  onToggle,
  onSee,
}: {
  row: ChecklistRow; // the tasks to show now
  full: ChecklistRow; // every task, for the count
  see: ChecklistRow[];
  done: DoneMap;
  onToggle: (task: ChecklistTask, checked: boolean) => void;
  onSee: () => void;
}) {
  const own = progress(full.tasks, done);
  const complete = own.done === own.total;
  return (
    <article id={row.id} className="grid scroll-mt-20 gap-x-10 gap-y-3 border-t border-line py-6 md:grid-cols-[17rem_minmax(0,1fr)]">
      <div>
        <h3 className="font-sans text-lg font-semibold leading-snug">{row.title}</h3>
        {row.meta && <p className="mt-1 text-base leading-snug text-ink-muted">{row.meta}</p>}
        <p className={`tnum mt-2 text-base font-semibold ${complete ? 'text-forest' : 'text-ink'}`}>
          {complete ? 'All done here' : `${own.done} of ${own.total} done`}
        </p>
        {see.map((r) => {
          const p = progress(r.tasks, done);
          return (
            <a
              key={r.id}
              href={`#${r.id}`}
              onClick={onSee}
              className="mt-1 block py-1 text-base leading-snug text-forest underline underline-offset-4"
            >
              Also correct: {r.title} ({p.done} of {p.total})
            </a>
          );
        })}
      </div>
      <ul className="-mt-2">
        {row.tasks.map((t) => {
          const on = t.id in done;
          return (
            <li key={t.id}>
              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-chip px-2 py-2 hover:bg-surface">
                <input
                  id={`task-${t.id}`}
                  type="checkbox"
                  checked={on}
                  onChange={(e) => onToggle(t, e.target.checked)}
                  className="mt-0.5 h-6 w-6 flex-none cursor-pointer accent-forest"
                />
                <span className="min-w-0 text-base leading-normal">
                  <span className={on ? 'text-ink-muted line-through' : 'font-medium'}>{t.text}</span>
                  {t.first && !on && (
                    <span className="ml-2 inline-block whitespace-nowrap rounded-full bg-yellow px-2.5 text-sm font-semibold leading-6 text-ink">
                      Do first
                    </span>
                  )}
                  {t.now && !on && <span className="block text-ink-muted">Now: {t.now}</span>}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </article>
  );
}
