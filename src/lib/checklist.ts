// Shared checklists: a private link opens one, and anyone with the link can tick it.
// The content lives in the backend, never in this repository.

export type ChecklistTask = { id: string; text: string; now: string | null; first: boolean };
export type ChecklistRow = {
  id: string;
  title: string;
  meta: string | null;
  see: string[];
  tasks: ChecklistTask[];
};
export type ChecklistSection = { id: string; title: string; note: string | null; rows: ChecklistRow[] };
export type DoneMap = Record<string, string>;
export type Checklist = {
  title: string;
  intro: string | null;
  footnote: string | null;
  checked_on: string | null;
  sections: ChecklistSection[];
  done: DoneMap;
};

export type View = 'all' | 'todo' | 'first';

export const isChecklistKey = (key: string) => /^[a-z0-9-]{16,64}$/.test(key);

export function progress(tasks: ChecklistTask[], done: DoneMap) {
  return { done: tasks.filter((t) => t.id in done).length, total: tasks.length };
}

export const sectionTasks = (s: ChecklistSection) => s.rows.flatMap((r) => r.tasks);

/** Take the server's ticks, but keep our own answer for tasks still being saved. */
export function mergeDone(server: DoneMap, local: DoneMap, saving: ReadonlySet<string>): DoneMap {
  const next = { ...server };
  for (const id of saving) {
    const mine = local[id];
    if (mine) next[id] = mine;
    else delete next[id];
  }
  return next;
}

/**
 * The rows and tasks to show. `keep` holds tasks ticked in this view: they stay in place
 * until the view changes, so a row does not jump away under the reader's finger.
 */
export function visibleSections(
  sections: ChecklistSection[],
  done: DoneMap,
  view: View,
  query: string,
  keep: ReadonlySet<string>,
): ChecklistSection[] {
  const q = query.trim().toLowerCase();
  const open = (t: ChecklistTask) => !(t.id in done) || keep.has(t.id);
  return sections
    .map((s) => ({
      ...s,
      rows: s.rows
        .map((r) => {
          const named = !q || `${s.title} ${r.title} ${r.meta ?? ''}`.toLowerCase().includes(q);
          return {
            ...r,
            tasks: r.tasks.filter(
              (t) =>
                (view === 'all' || (open(t) && (view === 'todo' || t.first))) &&
                (named || `${t.text} ${t.now ?? ''}`.toLowerCase().includes(q)),
            ),
          };
        })
        .filter((r) => r.tasks.length > 0),
    }))
    .filter((s) => s.rows.length > 0);
}
