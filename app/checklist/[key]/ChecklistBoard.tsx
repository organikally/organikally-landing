'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  applyTick,
  isDone,
  mergeDone,
  progress,
  tickIds,
  visibleSections,
  type Checklist,
  type ChecklistRow,
  type ChecklistTask,
  type DoneMap,
  type View,
  type VisibleRow,
} from '@/lib/checklist';
import { PUBLIC_API_BASE } from '@/lib/store/client';
import AnswerBox from './AnswerBox';

const REFRESH_MS = 20_000;
const VIEWS: { id: View; label: string }[] = [
  { id: 'all', label: 'All tasks' },
  { id: 'todo', label: 'Still to do' },
  { id: 'first', label: 'Do first' },
];

export default function ChecklistBoard({ listKey, initial }: { listKey: string; initial: Checklist }) {
  const [ticks, setTicks] = useState<DoneMap>(initial.done);
  const [answers, setAnswers] = useState<Record<string, string>>(initial.answers);
  const done = useMemo<DoneMap>(() => ({ ...ticks, ...answers }), [ticks, answers]);
  const [view, setView] = useState<View>('all');
  const [query, setQuery] = useState('');
  const [keep, setKeep] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState('');
  const saving = useRef(new Set<string>());
  // Counts local changes, so an answer that was asked for before a tick is not used after it.
  const version = useRef(0);
  const taskOfField = useMemo(
    () =>
      new Map(
        initial.sections
          .flatMap((s) => s.rows)
          .flatMap((r) => r.tasks)
          .flatMap((t) => t.fields.map((f) => [f.id, t.id] as const)),
      ),
    [initial.sections],
  );
  const url = `${PUBLIC_API_BASE}/store/checklists/${listKey}`;

  const refresh = useCallback(async () => {
    if (document.hidden) return;
    const asked = version.current;
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) return;
      const body = (await res.json()) as Checklist;
      if (asked !== version.current) return;
      setTicks((local) => mergeDone(body.done, local, saving.current));
      setAnswers(body.answers);
    } catch {
      // Offline: keep what is on screen. The next refresh catches up.
    }
  }, [url]);

  // Show ticks made by other people without a reload.
  useEffect(() => {
    // Once early: an answer typed just before a reload may still have been on its way.
    const early = setTimeout(refresh, 1500);
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearTimeout(early);
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [refresh]);

  const toggle = async (task: ChecklistTask, id: string, on: boolean) => {
    const touched = tickIds(task);
    if (touched.some((x) => saving.current.has(x))) return;
    const before = ticks;
    touched.forEach((x) => saving.current.add(x));
    version.current += 1;
    setError('');
    setKeep((k) => new Set(k).add(task.id));
    setTicks((d) => applyTick(d, task, id, on, new Date().toISOString()));
    try {
      const res = await fetch(`${url}/tasks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ done: on }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(String(res.status));
    } catch {
      // Put back only this task: other ticks may have changed meanwhile.
      setTicks((d) => mergeDone(d, before, new Set(touched)));
      setError(`Not saved: “${task.text}” Check your internet and try again.`);
    } finally {
      touched.forEach((x) => saving.current.delete(x));
      version.current += 1;
    }
  };

  const saveAnswer = useCallback(
    async (fieldId: string, text: string) => {
      version.current += 1;
      try {
        const res = await fetch(`${url}/answers/${fieldId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text }),
          keepalive: true, // let it finish when the page is being closed
          signal: AbortSignal.timeout(15_000),
        });
        if (!res.ok) return false;
        const taskId = taskOfField.get(fieldId);
        if (taskId) setKeep((k) => new Set(k).add(taskId));
        setAnswers((a) => {
          const next = { ...a };
          if (text) next[fieldId] = text;
          else delete next[fieldId];
          return next;
        });
        return true;
      } catch {
        return false;
      } finally {
        version.current += 1;
      }
    },
    [url, taskOfField],
  );

  const rowsById = useMemo(
    () => new Map(initial.sections.flatMap((s) => s.rows).map((r) => [r.id, r])),
    [initial.sections],
  );
  const shown = visibleSections(initial.sections, done, view, query, keep);
  const total = progress(initial.sections.flatMap((s) => s.rows), done);
  const percent = total.total ? (total.done / total.total) * 100 : 0;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-paper">
        <div className="mx-auto flex max-w-container items-center gap-4 px-5 py-3 md:px-10">
          <img src="/brand/organikally-wordmark.webp" alt="Organikally" className="h-8 w-auto md:h-9" />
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
              Ticks and typed answers save by themselves, and some answers open new tasks. Everyone with this link sees them.
              {initial.checked_on && ` List checked on ${initial.checked_on}.`}
            </p>
            <nav aria-label="Sections" className="mt-7 flex flex-wrap gap-2">
              {initial.sections.map((s) => {
                const p = progress(s.rows, done);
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

          {shown.map(({ section: s, rows }) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="scroll-mt-14 pt-12">
              <h2 id={`${s.id}-title`} className="t-title text-forest">
                {s.title}
              </h2>
              {s.note && <p className="mt-2 max-w-measure text-base text-ink-muted">{s.note}</p>}
              <div className="mt-5 border-b border-line">
                {rows.map((r) => (
                  <Row
                    key={r.row.id}
                    {...r}
                    see={r.row.see.map((id) => rowsById.get(id)).filter((x): x is ChecklistRow => !!x)}
                    done={done}
                    onToggle={toggle}
                    onSave={saveAnswer}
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
  tasks,
  see,
  done,
  onToggle,
  onSave,
  onSee,
}: VisibleRow & {
  see: ChecklistRow[];
  done: DoneMap;
  onToggle: (task: ChecklistTask, id: string, on: boolean) => void;
  onSave: SaveAnswer;
  onSee: () => void;
}) {
  const own = progress([row], done);
  const complete = own.done === own.total;
  return (
    <article
      id={row.id}
      className="grid scroll-mt-20 gap-x-10 gap-y-3 border-t border-line py-6 md:grid-cols-[17rem_minmax(0,1fr)]"
    >
      <div>
        <h3 className="font-sans text-lg font-semibold leading-snug">{row.title}</h3>
        {row.meta && <p className="mt-1 text-base leading-snug text-ink-muted">{row.meta}</p>}
        <p className={`tnum mt-2 text-base font-semibold ${complete ? 'text-forest' : 'text-ink'}`}>
          {complete ? 'All done here' : `${own.done} of ${own.total} done`}
        </p>
        {see.map((r) => {
          const p = progress([r], done);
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
        {tasks.map(({ task, depth }) => (
          <li key={task.id} className={depth === 0 ? '' : depth === 1 ? 'pl-7 md:pl-9' : 'pl-14 md:pl-[4.5rem]'}>
            <Task task={task} done={done} onToggle={onToggle} onSave={onSave} />
          </li>
        ))}
      </ul>
    </article>
  );
}

/** The pictures behind a task. Each opens full size in a new tab. */
function Evidence({ task, className = '' }: { task: ChecklistTask; className?: string }) {
  if (!task.evidence?.length) return null;
  return (
    <ul className={`clear-both flex flex-wrap items-start gap-4 pb-2 pt-2 ${className}`}>
      {task.evidence.map((e) => (
        <li key={e.src} className="max-w-full">
          <a href={e.src} target="_blank" rel="noopener noreferrer" className="block w-fit max-w-full">
            <img
              src={e.src}
              alt={`Evidence: ${e.caption}`}
              width={e.width}
              height={e.height}
              loading="lazy"
              decoding="async"
              className="h-auto max-h-72 w-auto max-w-full rounded-chip border border-ink-faint md:max-w-md"
            />
            <span className="mt-1 block text-sm leading-normal text-ink-muted underline">{e.caption}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

type SaveAnswer = (fieldId: string, text: string) => Promise<boolean>;

const BOX = 'h-6 w-6 flex-none cursor-pointer accent-forest';

function Task({
  task,
  done,
  onToggle,
  onSave,
}: {
  task: ChecklistTask;
  done: DoneMap;
  onToggle: (task: ChecklistTask, id: string, on: boolean) => void;
  onSave: SaveAnswer;
}) {
  const complete = isDone(task, done);
  const urgent = task.first && !complete && (
    <span className="ml-2 inline-block whitespace-nowrap rounded-full bg-yellow px-2.5 text-sm font-semibold leading-6 text-ink">
      Do first
    </span>
  );

  if (task.fields.length > 0) {
    return (
      <fieldset className="px-2 py-2">
        <legend className="float-left w-full text-base font-medium leading-normal">
          {task.text}
          {urgent}
        </legend>
        {task.now && <p className="clear-both text-base leading-normal text-ink-muted">Now: {task.now}</p>}
        <Evidence task={task} />
        <div className="clear-both flex flex-wrap gap-x-4 gap-y-1 pt-1">
          {task.fields.map((f) => (
            <AnswerBox key={f.id} field={f} saved={done[f.id] ?? ''} onSave={onSave} />
          ))}
        </div>
      </fieldset>
    );
  }

  if (task.options.length > 0) {
    return (
      <fieldset className="px-2 py-2">
        <legend className="float-left w-full text-base font-medium leading-normal">
          {task.text}
          {urgent}
        </legend>
        {task.now && <p className="clear-both text-base leading-normal text-ink-muted">Now: {task.now}</p>}
        <Evidence task={task} />
        <div className="clear-both flex flex-wrap gap-2 pt-2">
          {task.options.map((o) => {
            const on = o.id in done;
            return (
              <label
                key={o.id}
                className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-chip border px-3 py-1.5 text-base leading-snug ${
                  on ? 'border-forest bg-forest/10 font-semibold' : 'border-ink-faint bg-white hover:border-forest'
                }`}
              >
                <input
                  id={`task-${o.id}`}
                  type="checkbox"
                  checked={on}
                  onChange={(e) => onToggle(task, o.id, e.target.checked)}
                  className={BOX}
                />
                {o.text}
              </label>
            );
          })}
        </div>
      </fieldset>
    );
  }

  return (
    <>
      <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-chip px-2 py-2 hover:bg-surface">
        <input
          id={`task-${task.id}`}
          type="checkbox"
          checked={complete}
          onChange={(e) => onToggle(task, task.id, e.target.checked)}
          className={`mt-0.5 ${BOX}`}
        />
        <span className="min-w-0 text-base leading-normal">
          <span className={complete ? 'text-ink-muted line-through' : 'font-medium'}>{task.text}</span>
          {urgent}
          {task.now && !complete && <span className="block text-ink-muted">Now: {task.now}</span>}
        </span>
      </label>
      {!complete && <Evidence task={task} className="pl-11" />}
    </>
  );
}
