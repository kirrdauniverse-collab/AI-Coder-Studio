/* Kódstúdió egységteszt — preview (kódblokk-kinyerés, előnézeti doc-ok)
 * Futás: bun test */

import { test, expect } from 'bun:test';
import { extractCode, pre, LANG_MAP, previewDoc, HOOK_JS } from '../../src/lib/studio/preview';
import type { Project } from '../../src/lib/studio/types';

test('extractCode: utolsó kódblokk + nyelv kinyerése', () => {
  const msg = 'Magyarázat...\n```html\n<b>első</b>\n```\nköztes szöveg\n```js\nlet a = 1;\n```\nvége';
  expect(extractCode(msg)).toEqual({ lang: 'js', code: 'let a = 1;\n' });
  expect(extractCode('nincs blokk')).toBe(null);
});

test('pre: HTML-escape — a kódban nem futhat szkript', () => {
  const out = pre('<script>alert(1)</script>');
  expect(out).toContain('&lt;script&gt;');
  expect(out).not.toContain('<script>alert');
});

test('LANG_MAP: ismert kiterjesztések tükörzése', () => {
  expect(LANG_MAP['html']).toBe('html');
  expect(LANG_MAP['tsx']).toBe('nextjs');
  expect(LANG_MAP['py']).toBe('python');
});

function proj(main: string, lang: string, others: { name: string; lang: string; code: string }[] = []): Project {
  return {
    id: 't1',
    name: 'Teszt',
    created: 0,
    updated: 0,
    lang: 'html' as never,
    files: [
      { id: 'f1', name: 'fajl.html', lang: lang as never, code: main },
      ...others.map((o, i) => ({ id: 'f' + (i + 2), name: o.name, lang: o.lang as never, code: o.code })),
    ],
    activeFileId: 'f1',
    chat: [],
    assets: [],
    components: [],
    scenes: [],
    workflow: { steps: [], running: false },
  };
}

test('previewDoc: JS futtatón konzol-híd van, </script> védve', () => {
  const doc = previewDoc(proj('console.log("szia"); const x = "</script>";', 'javascript'));
  expect(doc).toBeTruthy();
  expect(doc).toContain('console.log');
  // a felhasználói </script> nem törheti ki a srcDoc-ot — escape-elve van:
  expect(doc).not.toContain('const x = "</script>";');
  expect(doc).toContain('<\\/script>');
});

test('previewDoc: html futtatón a <link>/<script> társfájlok beágyazódnak', () => {
  const doc = previewDoc(
    proj('<html><head><link href="stilus.css" rel="stylesheet"></head><body><script src="alma.js"></script></body></html>', 'html', [
      { name: 'stilus.css', lang: 'css', code: 'body{color:red}' },
      { name: 'alma.js', lang: 'javascript', code: 'console.log(42)' },
    ])
  );
  expect(doc).toContain('<style>');
  expect(doc).toContain('body{color:red}');
  expect(doc).toContain('console.log(42)');
  expect(doc).not.toContain('<link');
});

test('HOOK_JS: az üzenetek a szülőnek mennek ks log jelzővel', () => {
  expect(HOOK_JS).toContain("parent.postMessage({ks:'log'");
});
