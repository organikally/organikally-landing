// The menu marks the page you are on. Amplify hands a page its address without the last slash and
// the browser has it with one: both must mark the same button.
import './support/read-source.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';

const { default: HeaderBar } = await import('../src/components/layout/HeaderBar.tsx');
const { withSlash } = await import('../src/lib/use-path.ts');

/** The menu buttons marked as the open page, and the ones in the "you are here" colour. */
function menuOn(address: string) {
  (globalThis as { openPage?: string }).openPage = address;
  const html = renderToString(
    createElement(HeaderBar, { departments: [], categories: [], notes: [] }),
  );
  const links = html.match(/<a [^>]*>/g) ?? [];
  const hrefs = (has: RegExp) =>
    links.filter((a) => has.test(a)).map((a) => a.match(/href="([^"]*)"/)![1]);
  return {
    marked: hrefs(/aria-current="page"/),
    coloured: hrefs(/bg-(forest|market-rajma) text-paper/),
  };
}

const pages: [string, string | null][] = [
  ['/about', '/about/'],
  ['/recipes', '/recipes/'],
  ['/recipes/yellow-tadka-dal', '/recipes/'],
  ['/journal', '/journal/'],
  ['/store', '/store/'],
  ['/store/organic-jaggery-gur-1kg', '/store/'],
  ['/store/membership', '/store/membership/'],
  ['/faqs', null],
  ['/', null],
];

for (const [address, button] of pages)
  test(`${address} marks ${button ?? 'nothing'}, with or without the last slash`, () => {
    const wanted = button ? [button] : [];
    for (const form of [address, withSlash(address)])
      assert.deepEqual(menuOn(form), { marked: wanted, coloured: wanted }, form);
  });

test('the last slash is added once', () => {
  assert.equal(withSlash('/recipes'), '/recipes/');
  assert.equal(withSlash('/recipes/'), '/recipes/');
  assert.equal(withSlash('/'), '/');
});
