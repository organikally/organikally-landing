import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyTick,
  isChecklistKey,
  mergeDone,
  progress,
  unlocked,
  visibleSections,
  type ChecklistSection,
  type ChecklistTask,
  type VisibleSection,
} from '../src/lib/checklist.ts';

const task = (id: string, extra: Partial<ChecklistTask> = {}): ChecklistTask => ({
  id, text: `Do ${id}`, now: null, first: false, options: [], fields: [], when: [], ...extra,
});
const yesNo = (id: string) => [{ id: `${id}-yes`, text: 'Yes' }, { id: `${id}-no`, text: 'No' }];
const cert = task('cert', { first: true, options: yesNo('cert') });
const chain = [
  cert,
  task('send', { when: ['cert-yes'] }),
  task('word', { when: ['cert-no'], options: yesNo('word') }),
  task('apply', { when: ['word-yes'] }),
];
const sections: ChecklistSection[] = [
  { id: 'oils', title: 'Oils', note: null, rows: [{ id: 'mustard', title: 'Mustard Oil', meta: '1 L', see: [], tasks: [task('a', { first: true }), task('b')] }] },
  { id: 'pulses', title: 'Pulses', note: null, rows: [{ id: 'toor', title: 'Toor Dal', meta: null, see: [], tasks: chain }] },
];
const ids = (s: VisibleSection[]) => s.flatMap((x) => x.rows.flatMap((r) => r.tasks.map((t) => t.task.id)));
const open = (done: Record<string, string>) => unlocked(chain, done).map((x) => `${x.task.id}:${x.depth}`);
const none = new Set<string>();

test('an answer opens its own next tasks, and only those', () => {
  assert.deepEqual(open({}), ['cert:0']);
  assert.deepEqual(open({ 'cert-yes': 'x' }), ['cert:0', 'send:1']);
  assert.deepEqual(open({ 'cert-no': 'x' }), ['cert:0', 'word:1']);
  assert.deepEqual(open({ 'cert-no': 'x', 'word-yes': 'x' }), ['cert:0', 'word:1', 'apply:2']);
});

test('changing the answer hides the tasks behind the old one, with their own next tasks', () => {
  assert.deepEqual(open({ 'cert-yes': 'x', 'word-yes': 'x' }), ['cert:0', 'send:1']);
});

test('a question keeps one answer', () => {
  assert.deepEqual(applyTick({ 'cert-yes': '1', a: '1' }, cert, 'cert-no', true, '2'), { a: '1', 'cert-no': '2' });
  assert.deepEqual(applyTick({ 'cert-no': '1' }, cert, 'cert-no', false, '2'), {});
});

test('progress counts open tasks only', () => {
  const rows = sections.flatMap((s) => s.rows);
  assert.deepEqual(progress(rows, {}), { done: 0, total: 3 });
  assert.deepEqual(progress(rows, { 'cert-no': 'x', a: 'x' }), { done: 2, total: 4 });
});

test('views show all, open and first tasks, and a next task brings its question', () => {
  assert.deepEqual(ids(visibleSections(sections, { a: 'x' }, 'all', '', none)), ['a', 'b', 'cert']);
  assert.deepEqual(ids(visibleSections(sections, { a: 'x' }, 'todo', '', none)), ['b', 'cert']);
  assert.deepEqual(ids(visibleSections(sections, {}, 'first', '', none)), ['a', 'cert']);
  assert.deepEqual(ids(visibleSections(sections, { 'cert-no': 'x' }, 'todo', '', none)), ['a', 'b', 'cert', 'word']);
  assert.deepEqual(ids(visibleSections(sections, { 'cert-no': 'x' }, 'first', '', none)), ['a', 'cert', 'word']);
  assert.deepEqual(ids(visibleSections(sections, { 'cert-yes': 'x', send: 'x' }, 'todo', '', none)), ['a', 'b']);
});

test('a task with boxes is done when every box has an answer', () => {
  const tax = task('tax', { fields: ['hsn', 'gst'].map((id) => ({ id, label: id, hint: null, kind: 'text' as const })) });
  const rows = [{ id: 'r', title: 'R', meta: null, see: [], tasks: [tax] }];
  assert.deepEqual(progress(rows, { hsn: '0713' }), { done: 0, total: 1 });
  assert.deepEqual(progress(rows, { hsn: '0713', gst: '5' }), { done: 1, total: 1 });
  const s = [{ id: 's', title: 'S', note: null, rows }];
  assert.deepEqual(ids(visibleSections(s, { hsn: '0713' }, 'all', '0713', none)), ['tax']);
});

test('a task ticked in this view stays until the view changes', () => {
  assert.deepEqual(ids(visibleSections(sections, { b: 'x' }, 'todo', '', new Set(['b']))), ['a', 'b', 'cert']);
});

test('search finds a product by name and a task by its words', () => {
  assert.deepEqual(ids(visibleSections(sections, {}, 'all', 'mustard', none)), ['a', 'b']);
  assert.deepEqual(ids(visibleSections(sections, {}, 'all', 'do b', none)), ['b']);
  assert.deepEqual(visibleSections(sections, {}, 'all', 'zzz', none), []);
});

test('a refresh never undoes a tick that is still being saved', () => {
  assert.deepEqual(mergeDone({ c: '1' }, { a: '2' }, new Set(['a'])), { a: '2', c: '1' });
  assert.deepEqual(mergeDone({ a: '1' }, {}, new Set(['a'])), {});
});

test('link check', () => {
  assert.equal(isChecklistKey('products-0123456789abcdef'), true);
  assert.equal(isChecklistKey('../admin'), false);
});
