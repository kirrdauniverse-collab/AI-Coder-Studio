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

import { normalizeModuleCode, htmlDoc, pyRunnerDoc } from '../../src/lib/studio/preview';
import { LIB } from '../../src/lib/studio/constants';

test('normalizeModuleCode: export default function App minta futtathatóvá válik', () => {
  const out = normalizeModuleCode('export default function App() { return null; }');
  expect(out).toContain('function App()');
  expect(out).not.toContain('export');
});

test('normalizeModuleCode: importok, use client, export {…} törlődnek', () => {
  const src = [
    "'use client';",
    "import React, { useState } from 'react';",
    "import './stilus.css';",
    'export const X = 1;',
    'export default function App() { const [n] = useState(0); return null; }',
    'export { X };',
  ].join('\n');
  const out = normalizeModuleCode(src);
  expect(out).not.toContain('import');
  expect(out).not.toContain('export');
  expect(out).not.toContain('use client');
  expect(out).toContain('const X = 1;');
  expect(out).toContain('function App()');
});

test('normalizeModuleCode: export default App; és anonim default', () => {
  expect(normalizeModuleCode('function App(){}\nexport default App;')).toContain('const __ksDefault = App;');
  expect(normalizeModuleCode('export default () => null;')).toContain('const __ksDefault = () => null;');
  expect(normalizeModuleCode('export default function () { return null; }')).toContain('const __ksDefault = function ()');
});

test('previewDoc react: dokumentált minta és mindhárom kódtár-sablon export nélkül kerül be', () => {
  const samples = [
    'export default function App() { const [n, setN] = useState(0); return <button onClick={() => setN(n + 1)}>{n}</button>; }',
    ...LIB.templates.filter((t) => t.lang === 'react').map((t) => t.code),
  ];
  expect(samples.length).toBe(4);
  for (const code of samples) {
    const doc = previewDoc(proj(code, 'react'));
    expect(doc).toBeTruthy();
    expect(doc).not.toContain('src = "export'); // a beágyazott forrás már normalizált
    expect(doc).toContain('__ksDefault');
    expect(doc).toContain('React.useState');
  }
});

test('previewDoc html: konzol-híd beinjektálva (hiba eljut a konzolba)', () => {
  const doc = previewDoc(proj('<html><head><title>x</title></head><body><script>throw new Error("bumm")</script></body></html>', 'html'));
  expect(doc).toContain("ks:'log'");
  // a híd a felhasználói szkript ELŐTT áll:
  expect(doc!.indexOf("ks:'log'")).toBeLessThan(doc!.indexOf('bumm'));
  expect(htmlDoc('<p>töredék</p>')).toContain("ks:'log'");
});

test('pyRunnerDoc: sandboxolt futtató, kulcs/localStorage hivatkozás nélkül', () => {
  const doc = pyRunnerDoc();
  expect(doc).toContain('pyodide');
  expect(doc).toContain("ks:'py-ready'");
  expect(doc).toContain("d.ks === 'py-run'");
  expect(doc).not.toContain('ks_keys');
  expect(doc).not.toContain('localStorage');
});
