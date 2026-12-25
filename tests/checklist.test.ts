import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isChecklistKey, mergeDone, progress, sectionTasks, visibleSections, type ChecklistSection } from '../src/lib/checklist.ts';

const task = (id: string, first = false) => ({ id, text: `Do ${id}`, now: null, first });
const sections: ChecklistSection[] = [
  { id: 'oils', title: 'Oils', note: null, rows: [{ id: 'mustard', title: 'Mustard Oil', meta: '1 L', see: [], tasks: [task('a', true), task('b')] }] },
  { id: 'atta', title: 'Atta', note: null, rows: [{ id: 'khapli', title: 'Khapli Atta', meta: null, see: [], tasks: [task('c')] }] },
];
const ids = (s: ChecklistSection[]) => s.flatMap(sectionTasks).map((t) => t.id);
const none = new Set<string>();

test('views show all, open and first tasks', () => {
  assert.deepEqual(ids(visibleSections(sections, { a: 'x' }, 'all', '', none)), ['a', 'b', 'c']);
  assert.deepEqual(ids(visibleSections(sections, { a: 'x' }, 'todo', '', none)), ['b', 'c']);
  assert.deepEqual(ids(visibleSections(sections, {}, 'first', '', none)), ['a']);
});

test('a task ticked in this view stays until the view changes', () => {
  assert.deepEqual(ids(visibleSections(sections, { b: 'x' }, 'todo', '', new Set(['b']))), ['a', 'b', 'c']);
});

test('search finds a product by name and a task by its words', () => {
  assert.deepEqual(ids(visibleSections(sections, {}, 'all', 'mustard', none)), ['a', 'b']);
  assert.deepEqual(ids(visibleSections(sections, {}, 'all', 'do c', none)), ['c']);
  assert.deepEqual(visibleSections(sections, {}, 'all', 'zzz', none), []);
});

test('a refresh never undoes a tick that is still being saved', () => {
  assert.deepEqual(mergeDone({ c: '1' }, { a: '2' }, new Set(['a'])), { a: '2', c: '1' });
  assert.deepEqual(mergeDone({ a: '1' }, {}, new Set(['a'])), {});
});

test('progress and link check', () => {
  assert.deepEqual(progress(sections.slice(0, 1).flatMap(sectionTasks), { a: 'x' }), { done: 1, total: 2 });
  assert.equal(isChecklistKey('products-0123456789abcdef'), true);
  assert.equal(isChecklistKey('../admin'), false);
});
