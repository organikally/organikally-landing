// Teaches plain Node to read our source as Next.js does: .tsx files, the `@/` short paths and
// the few Next.js parts a screen or a route needs. Import it before anything from src or app.
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { dirname, resolve as resolvePath } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const SRC = resolvePath(dirname(fileURLToPath(import.meta.url)), '../../src');

/** Parts of Next.js that plain Node finds only by their full file name. */
const NEXT_FILES = new Set(['next/cache', 'next/server']);

const STAND_INS: Record<string, string> = {
  'next/link':
    "import { createElement } from 'react'; export default ({ prefetch, ...p }) => createElement('a', p);",
  'next/navigation':
    "export const useRouter = () => ({ push: (to) => globalThis.visited.push(to), replace: () => {}, refresh: () => {} }); export const usePathname = () => globalThis.openPage ?? '/'; export const useSearchParams = () => new URLSearchParams();",
};

const file = (path: string): string | null =>
  ['', '.ts', '.tsx', '/index.ts', '/index.tsx'].map((end) => path + end).find((p) => /\.\w+$/.test(p) && existsSync(p)) ?? null;

registerHooks({
  resolve(specifier, context, next) {
    if (specifier in STAND_INS) return { url: `stand-in:${specifier}`, shortCircuit: true };
    if (NEXT_FILES.has(specifier)) return next(`${specifier}.js`, context);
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
