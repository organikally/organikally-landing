// Runs the real screens (React and all) inside the test runner, with no browser and no extra
// package. Import this file before anything from src: it teaches Node to read .tsx files, the
// `@/` short paths and the few Next.js parts a screen needs, and it stands in for the browser.
//
// The page here is a small stand-in, not a browser: it holds elements and text, and `press`
// calls the button's own handler. Layout, focus and real clicks are not tested by it.
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { dirname, resolve as resolvePath } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const SRC = resolvePath(dirname(fileURLToPath(import.meta.url)), '../../src');

const STAND_INS: Record<string, string> = {
  'next/link':
    "import { createElement } from 'react'; export default ({ prefetch, ...p }) => createElement('a', p);",
  'next/navigation':
    "export const useRouter = () => ({ push: (to) => globalThis.visited.push(to), replace: () => {}, refresh: () => {} }); export const usePathname = () => '/'; export const useSearchParams = () => new URLSearchParams();",
};

const file = (path: string): string | null =>
  ['', '.ts', '.tsx', '/index.ts', '/index.tsx'].map((end) => path + end).find((p) => /\.\w+$/.test(p) && existsSync(p)) ?? null;

registerHooks({
  resolve(specifier, context, next) {
    if (specifier in STAND_INS) return { url: `stand-in:${specifier}`, shortCircuit: true };
    if (context.parentURL?.startsWith('stand-in:')) return next(specifier, { ...context, parentURL: import.meta.url });
    const near = context.parentURL?.startsWith('file:') ? dirname(fileURLToPath(context.parentURL)) : SRC;
    const path = specifier.startsWith('@/')
      ? file(resolvePath(SRC, specifier.slice(2)))
      : specifier.startsWith('.') && near.startsWith(SRC)
        ? file(resolvePath(near, specifier))
        : null;
    return path ? { url: pathToFileURL(path).href, shortCircuit: true } : next(specifier, context);
  },
  load(url, context, next) {
    if (url.startsWith('stand-in:')) {
      return { format: 'module', source: STAND_INS[url.slice('stand-in:'.length)]!, shortCircuit: true };
    }
    if (url.endsWith('.css')) {
      return { format: 'module', source: 'export default {};', shortCircuit: true };
    }
    if (url.endsWith('.tsx')) {
      const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), 'utf8'), {
        compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
      });
      return { format: 'module', source: outputText, shortCircuit: true };
    }
    return next(url, context);
  },
});

// ── The stand-in page ─────────────────────────────────────────────────────
export class Part {
  nodeType: number;
  nodeName: string;
  tagName: string;
  namespaceURI = 'http://www.w3.org/1999/xhtml';
  ownerDocument: unknown;
  parentNode: Part | null = null;
  childNodes: Part[] = [];
  nodeValue: string | null = null;
  style = { setProperty: () => undefined } as Record<string, unknown>;
  attributes: Record<string, string> = {};
  constructor(nodeType: number, name: string) {
    this.nodeType = nodeType;
    this.nodeName = name.toUpperCase();
    this.tagName = this.nodeName;
    this.ownerDocument = page;
  }
  get firstChild(): Part | null {
    return this.childNodes[0] ?? null;
  }
  get lastChild(): Part | null {
    return this.childNodes[this.childNodes.length - 1] ?? null;
  }
  get nextSibling(): Part | null {
    const all = this.parentNode?.childNodes ?? [];
    return all[all.indexOf(this) + 1] ?? null;
  }
  get textContent(): string {
    return this.nodeType === 3 ? (this.nodeValue ?? '') : this.childNodes.map((c) => c.textContent).join('');
  }
  set textContent(value: string) {
    this.childNodes = [];
    if (value) this.appendChild(text(value));
  }
  insertBefore(child: Part, before: Part | null): Part {
    child.parentNode?.removeChild(child);
    child.parentNode = this;
    const at = before ? this.childNodes.indexOf(before) : this.childNodes.length;
    this.childNodes.splice(at, 0, child);
    return child;
  }
  appendChild(child: Part): Part {
    return this.insertBefore(child, null);
  }
  removeChild(child: Part): Part {
    this.childNodes = this.childNodes.filter((c) => c !== child);
    child.parentNode = null;
    return child;
  }
  setAttribute(name: string, value: string): void {
    this.attributes[name] = String(value);
  }
  removeAttribute(name: string): void {
    delete this.attributes[name];
  }
  addEventListener(): void {}
  removeEventListener(): void {}
  focus(): void {}
  /** For a <select>. */
  get options(): Part[] {
    return this.all().filter((p) => p.nodeName === 'OPTION');
  }
  /** This part and everything inside it. */
  all(): Part[] {
    return [this, ...this.childNodes.flatMap((c) => c.all())];
  }
}

function text(value: string): Part {
  const part = new Part(3, '#text');
  part.nodeValue = value;
  return part;
}

class Listeners {
  private held = new Map<string, Set<(e: unknown) => void>>();
  addEventListener = (type: string, fn: (e: unknown) => void) => {
    if (!this.held.has(type)) this.held.set(type, new Set());
    this.held.get(type)!.add(fn);
  };
  removeEventListener = (type: string, fn: (e: unknown) => void) => void this.held.get(type)?.delete(fn);
  dispatchEvent = (event: { type: string }) => {
    [...(this.held.get(event.type) ?? [])].forEach((fn) => fn(event));
    return true;
  };
}

/** What the browser saved. Two tabs of one browser share it. */
export const saved = new Map<string, string>();
export const localStorage = {
  getItem: (k: string) => saved.get(k) ?? null,
  setItem: (k: string, v: string) => void saved.set(k, v),
  removeItem: (k: string) => void saved.delete(k),
};

const page = Object.assign(new Listeners(), {
  nodeType: 9,
  visibilityState: 'visible',
  activeElement: null,
  createElement: (name: string) => new Part(1, name),
  createElementNS: (_ns: string, name: string) => new Part(1, name),
  createTextNode: text,
  createComment: (value: string) => Object.assign(new Part(8, '#comment'), { nodeValue: value }),
  documentElement: null as Part | null,
  querySelector: () => null,
  getElementById: () => null,
});
page.documentElement = new Part(1, 'html');

export const win = Object.assign(new Listeners(), {
  document: page,
  localStorage,
  sessionStorage: localStorage,
  HTMLIFrameElement: class {},
  setTimeout: (...a: Parameters<typeof setTimeout>) => setTimeout(...a),
  scrollTo: () => undefined,
});
/** The payment window: `payment.now` is what the page opened it with, until it is closed. */
type PaymentWindow = { handler: (r: object) => void; modal: { ondismiss: () => void } };
export const payment: { now: PaymentWindow | null; opened: number } = { now: null, opened: 0 };
Object.assign(win, {
  Razorpay: class {
    options: PaymentWindow;
    constructor(options: PaymentWindow) {
      this.options = options;
    }
    on() {}
    open() {
      payment.now = this.options;
      payment.opened += 1;
    }
  },
});

/** Addresses a screen sent the shopper to. */
export const visited: string[] = [];
Object.assign(globalThis, { window: win, document: page, visited, IS_REACT_ACT_ENVIRONMENT: true });
Object.assign(page, { defaultView: win });

// ── Showing a screen ──────────────────────────────────────────────────────
const { act, createElement, StrictMode } = await import('react');
const { createRoot } = await import('react-dom/client');

/** Lets answers arrive and the screen redraw. */
export const settle = () =>
  act(async () => {
    for (let i = 0; i < 12; i += 1) await Promise.resolve();
  });

/** Do something a shopper or the browser does, then let the screen redraw. */
export const doing = (job: () => unknown) =>
  act(async () => {
    await job();
  });

/** React's strict mode is on, as in `next dev`: it runs updaters and effects twice. */
export async function show(element: import('react').ReactNode) {
  const place = new Part(1, 'div');
  const root = createRoot(place as unknown as Element);
  const redraw = async (next: import('react').ReactNode) => {
    await act(async () => root.render(createElement(StrictMode, null, next)));
    await settle();
  };
  await redraw(element);
  const buttons = () => place.all().filter((p) => p.nodeName === 'BUTTON');
  const nameOf = (p: Part) => p.attributes['aria-label'] || p.textContent;
  return {
    redraw,
    text: () => place.textContent,
    button: (name: RegExp) => buttons().find((b) => name.test(nameOf(b))) ?? null,
    /** Presses it exactly as a tap does: the handler runs, then React redraws at once. */
    press: async (name: RegExp) => {
      const found = buttons().find((b) => name.test(nameOf(b)));
      if (!found) throw new Error(`no button ${name} on: ${place.textContent}`);
      const key = Object.keys(found).find((k) => k.startsWith('__reactProps$'))!;
      const props = (found as unknown as Record<string, { onClick?: (e: unknown) => unknown; disabled?: boolean }>)[key]!;
      if (props.disabled) return;
      await act(async () => void props.onClick?.({ preventDefault: () => undefined }));
    },
    close: () => act(async () => root.unmount()),
  };
}

// ── A stand-in server ─────────────────────────────────────────────────────
export type Asked = { method: string; path: string; body: Record<string, unknown> | undefined };
export const asked: Asked[] = [];
let answer: (call: Asked) => unknown = () => ({});

/** `reply` gives the answer to each call: a value, a promise, or a Refusal. */
export function server(reply: (call: Asked) => unknown): void {
  asked.length = 0;
  answer = reply;
}
export class Refusal {
  status: number;
  detail: string;
  constructor(status: number, detail: string) {
    this.status = status;
    this.detail = detail;
  }
}
process.env.NEXT_PUBLIC_API_BASE = 'https://api.test/api/v1';
globalThis.fetch = (async (url: string, init: RequestInit = {}) => {
  const call: Asked = {
    method: init.method ?? 'GET',
    path: String(url).replace('https://api.test/api/v1', ''),
    body: typeof init.body === 'string' ? JSON.parse(init.body) : undefined,
  };
  asked.push(call);
  const data = await answer(call);
  return data instanceof Refusal
    ? new Response(JSON.stringify({ detail: data.detail }), { status: data.status })
    : new Response(JSON.stringify(data), { status: 200 });
}) as typeof fetch;

/** An answer the test gives later, to act while a call is still on its way. */
export function later<T>() {
  let give!: (value: T) => void;
  const promise = new Promise<T>((r) => (give = r));
  return { promise, give };
}
