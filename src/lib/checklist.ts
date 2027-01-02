// Shared checklists: a private link opens one, and anyone with the link can tick it.
// The content lives in the backend, never in this repository.

export type ChecklistOption = { id: string; text: string };
/** A box to type in. `kind` picks the box: one line, a number, or several lines. */
export type ChecklistField = { id: string; label: string; hint: string | null; kind: 'text' | 'number' | 'long' };
/** A picture that proves the point, such as the line on the label. */
export type ChecklistEvidence = { src: string; caption: string; width: number; height: number };
export type ChecklistTask = {
  id: string;
  text: string;
  now: string | null;
  first: boolean;
  /** Answers to tick, when the task is a question. */
  options: ChecklistOption[];
  /** Boxes to fill in. Such a task has no tick: it is done when every box has an answer. */
  fields: ChecklistField[];
  /** Hidden until one of these ids is ticked. Always earlier in the same row. */
  when: string[];
  evidence?: ChecklistEvidence[];
};
export type ChecklistRow = {
  id: string;
  title: string;
  meta: string | null;
  see: string[];
  tasks: ChecklistTask[];
};
export type ChecklistSection = { id: string; title: string; note: string | null; rows: ChecklistRow[] };
/** Everything ticked or answered: task, answer or box id -> when, or what was typed. */
export type DoneMap = Record<string, string>;
export type Checklist = {
  title: string;
  intro: string | null;
  footnote: string | null;
  checked_on: string | null;
  sections: ChecklistSection[];
  done: DoneMap;
  answers: Record<string, string>;
};

export type View = 'all' | 'todo' | 'first';

export const isChecklistKey = (key: string) => /^[a-z0-9-]{16,64}$/.test(key);

/** The ids a task can be ticked with: its answers, or itself. */
export const tickIds = (t: ChecklistTask) => (t.options.length ? t.options.map((o) => o.id) : [t.id]);
export const isDone = (t: ChecklistTask, done: DoneMap) =>
  t.fields.length ? t.fields.every((f) => f.id in done) : tickIds(t).some((id) => id in done);

/**
 * The tasks that are open to the reader, each with its depth: 0 for a normal task, 1 for
 * one opened by an answer, 2 for one opened by that one. A task whose question is itself
 * hidden stays hidden, even if an old tick is still stored for it.
 */
export function unlocked(tasks: ChecklistTask[], done: DoneMap): { task: ChecklistTask; depth: number }[] {
  const ticked = new Map<string, number>(); // ticked id -> depth of its task
  const open: { task: ChecklistTask; depth: number }[] = [];
  for (const task of tasks) {
    let depth = 0;
    if (task.when.length) {
      const parent = task.when.find((id) => ticked.has(id));
      if (parent === undefined) continue;
      depth = (ticked.get(parent) ?? 0) + 1;
    }
    open.push({ task, depth });
    for (const id of tickIds(task)) if (id in done) ticked.set(id, depth);
  }
  return open;
}

export function progress(rows: ChecklistRow[], done: DoneMap) {
  const open = rows.flatMap((r) => unlocked(r.tasks, done));
  return { done: open.filter(({ task }) => isDone(task, done)).length, total: open.length };
}

/** Tick or untick one id. A question keeps one answer, so its other answers are cleared. */
export function applyTick(done: DoneMap, task: ChecklistTask, id: string, on: boolean, at: string): DoneMap {
  const next = { ...done };
  for (const x of tickIds(task)) if (on || x === id) delete next[x];
  if (on) next[id] = at;
  return next;
}

/** Take the server's ticks, but keep our own answer for ids still being saved. */
export function mergeDone(server: DoneMap, local: DoneMap, saving: ReadonlySet<string>): DoneMap {
  const next = { ...server };
  for (const id of saving) {
    const mine = local[id];
    if (mine) next[id] = mine;
    else delete next[id];
  }
  return next;
}

export type VisibleRow = { row: ChecklistRow; tasks: { task: ChecklistTask; depth: number }[] };
export type VisibleSection = { section: ChecklistSection; rows: VisibleRow[] };

/**
 * The rows and tasks to show. `keep` holds tasks ticked in this view: they stay in place
 * until the view changes, so a row does not jump away under the reader's finger. A task
 * opened by an answer always brings its question along, so it never stands without context.
 */
export function visibleSections(
  sections: ChecklistSection[],
  done: DoneMap,
  view: View,
  query: string,
  keep: ReadonlySet<string>,
): VisibleSection[] {
  const q = query.trim().toLowerCase();
  return sections
    .map((section) => ({
      section,
      rows: section.rows
        .map((row) => {
          const named = !q || `${section.title} ${row.title} ${row.meta ?? ''}`.toLowerCase().includes(q);
          const open = unlocked(row.tasks, done);
          const urgent = new Set<string>(); // ids that belong to a "do first" task
          const wanted = open.map(({ task: t }) => {
            const first = t.first || t.when.some((id) => urgent.has(id) && id in done);
            if (first) for (const id of tickIds(t)) urgent.add(id);
            const inView = view === 'all' || ((!isDone(t, done) || keep.has(t.id)) && (view === 'todo' || first));
            const words = [
              t.text,
              t.now ?? '',
              ...t.options.map((o) => o.text),
              ...t.fields.flatMap((f) => [f.label, done[f.id] ?? '']),
            ].join(' ').toLowerCase();
            return inView && (named || words.includes(q));
          });
          const parents = new Set<string>();
          const tasks = open
            .map((item, i) => ({ item, show: wanted[i] === true }))
            .reverse()
            .filter(({ item, show }) => {
              if (!show && !tickIds(item.task).some((id) => id in done && parents.has(id))) return false;
              for (const id of item.task.when) parents.add(id);
              return true;
            })
            .reverse()
            .map(({ item }) => item);
          return { row, tasks };
        })
        .filter((r) => r.tasks.length > 0),
    }))
    .filter((s) => s.rows.length > 0);
}
