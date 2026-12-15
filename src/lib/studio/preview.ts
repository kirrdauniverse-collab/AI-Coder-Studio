/* Kódstúdió — előnézeti motor
 * Futtatók: HTML, JavaScript, TypeScript/React (Babel CDN-en), CSS, Python (Pyodide).
 * Többfájlos projektnél a HTML-fájlban hivatkozott .css/.js társfájlok
 * beágyazásra kerülnek (srcDoc-ban mindennek egy fájlban kell lennie). */

import { CDN, LANGS } from './constants';
import { CAPTURE_SCRIPT } from './screenshot';
import type { Project, ProjectFile } from './types';

export const HOOK_JS =
  "(function(){const send=(t,a)=>parent.postMessage({ks:'log',t,a:a.map(x=>{try{return typeof x==='string'?x:JSON.stringify(x)}catch(e){return String(x)}})},'*');['log','info','warn','error'].forEach(k=>{const o=console[k];console[k]=(...a)=>{send(k==='info'?'log':k,a);o.apply(console,a)}});window.addEventListener('error',e=>send('error',[e.message+(e.lineno?' (sor '+e.lineno+')':'')]));window.addEventListener('unhandledrejection',e=>send('error',[String(e.reason)]));})();";

export function pre(t: string, note?: string): string {
  const esc = (s: string) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] || c);
  return `<pre style="font:13px ui-monospace,monospace;color:#ddd;background:#111;margin:0;padding:10px;white-space:pre-wrap;min-height:100%">${note ? esc(note) + '\n' : ''}${esc(t)}</pre>`;
}

function jsDoc(code: string): string {
  const safe = code.replace(new RegExp('<' + '/script', 'gi'), '<\\/script');
  return `<!doctype html><html><body><script>${HOOK_JS}<\/script><script>${CAPTURE_SCRIPT}<\/script><script>${safe}<\/script></body></html>`;
}

/* HTML-előnézet: a konzol-híd (HOOK_JS) beinjektálása a dokumentum elejére,
 * hogy a játéksablonok hibái is eljussanak a stúdió konzoljába, és az
 * iteratív „Hiba javítása" HTML-nél se legyen vak. (1. kör, 3. tétel) */
export function htmlDoc(html: string): string {
  const hook = `<script>${HOOK_JS}<\/script><script>${CAPTURE_SCRIPT}<\/script>`;
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (m) => m + hook);
  if (/<html[^>]*>/i.test(html)) return html.replace(/<html[^>]*>/i, (m) => m + hook);
  return hook + html;
}

/* Modul-szintaxis normalizálása az előnézethez (1. kör, 1. tétel).
 * A dokumentált React-minta `export default function App(){...}`, és az AI
 * gyakran ír importokat is — ezek `new Function`-ban szintaxishibák.
 * Itt, fordítás ELŐTT alakítjuk át őket futtatható formára:
 *  - import sorok törlése (React + hookok paraméterként érkeznek;
 *    külső csomag az előnézetben amúgy sem érhető el)
 *  - `export default function/class App` → sima deklaráció
 *  - `export default App;` / anonim default → `const __ksDefault = ...`
 *  - `export const/function/class/...` → `export` nélkül
 *  - `export { ... };` sorok törlése
 *  - 'use client' direktíva törlése (Next.js minta) */
export function normalizeModuleCode(code: string): string {
  let out = code;
  out = out.replace(/^\s*['"]use client['"];?\s*$/gm, '');
  // import ... from '...';  és  import '...';  (többsoros import is)
  out = out.replace(/^\s*import\s+(?:[\s\S]*?\s+from\s+)?['"][^'"]*['"];?\s*$/gm, '');
  // export default function/class Név → deklaráció (a Név marad elérhető)
  out = out.replace(/^(\s*)export\s+default\s+(function|class)\s+([A-Za-z_$][\w$]*)/gm, '$1$2 $3');
  // export default function/class (anonim) → const __ksDefault = function/class
  out = out.replace(/^(\s*)export\s+default\s+(function|class)\s*\(/gm, '$1const __ksDefault = $2 (');
  out = out.replace(/^(\s*)export\s+default\s+class\s*\{/gm, '$1const __ksDefault = class {');
  // export default <kifejezés> → const __ksDefault = <kifejezés>
  out = out.replace(/^(\s*)export\s+default\s+/gm, '$1const __ksDefault = ');
  // export { A, B as C }; → törlés
  out = out.replace(/^\s*export\s*\{[^}]*\};?\s*$/gm, '');
  // export const/let/var/function/class/async → export nélkül
  out = out.replace(/^(\s*)export\s+(?=(?:const|let|var|function|class|async|abstract)\b)/gm, '$1');
  return out;
}

function cssDoc(code: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif;padding:12px}
.demo{border:1px solid #ccc;border-radius:8px;padding:16px;margin-bottom:12px}
.btn{padding:8px 16px;border-radius:8px;border:0;cursor:pointer}
.title{font-size:24px;margin:8px 0}.box{background:#eef;border-radius:8px;padding:12px}
</style></head><body>
<h2>CSS előnézet</h2>
<div class="demo"><div class="title">Cím</div><p>Ez egy demó bekezdés.</p><button class="btn">Gomb</button><div class="box">Doboz</div></div>
<style>${code}</style></body></html>`;
}

function babelDoc(code: string, mode: 'react' | 'ts'): string {
  const isReact = mode === 'react';
  const presets = isReact
    ? [['react', { runtime: 'classic' }], ['typescript', { isTSX: true, allExtensions: true }]]
    : [['typescript', { allExtensions: true }]];
  const src = JSON.stringify(normalizeModuleCode(code)).replace(/<\//g, '<\\/');
  const pj = JSON.stringify(presets);
  return `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif;margin:12px}</style></head><body><div id="root"></div>
<script src="${CDN.react}"><\/script>
<script src="${CDN.reactdom}"><\/script>
<script src="${CDN.babel}"><\/script>
<script>${HOOK_JS}<\/script><script>${CAPTURE_SCRIPT}<\/script><script>
(function(){
const src = ${src};
try {
const out = Babel.transform(src, { presets: ${pj} }).code;
if (${isReact}) {
const App = new Function('React','ReactDOM','useState','useEffect','useRef','useMemo','useCallback','useReducer','useContext','useLayoutEffect','Fragment', out + '; return typeof __ksDefault!=="undefined" ? __ksDefault : (typeof App!=="undefined" ? App : null);')(React,ReactDOM,React.useState,React.useEffect,React.useRef,React.useMemo,React.useCallback,React.useReducer,React.useContext,React.useLayoutEffect,React.Fragment);
if (!App) throw new Error('Nem található App komponens. A fő komponens legyen: export default function App(){...}');
ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(App));
} else {
new Function('React','useState','useEffect','useRef','useMemo','useCallback','useReducer', out)(React,React.useState,React.useEffect,React.useRef,React.useMemo,React.useCallback,React.useReducer);
}
} catch(e) {
console.error(e && e.message ? e.message : String(e));
document.body.innerHTML = '<pre style="color:#c0392b;white-space:pre-wrap">Hiba: ' + (e && e.message ? e.message : e) + '</pre>';
}
})();
<\/script></body></html>`;
}

// Társfájlok beágyazása: <link href="x.css"> → <style>, <script src="x.js"> → inline
function inlineSiblings(html: string, files: ProjectFile[]): string {
  let out = html;
  for (const f of files) {
    if (f.lang === 'css' || f.name.toLowerCase().endsWith('.css')) {
      const re = new RegExp(`<link[^>]*href=["'][^"']*${f.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>`, 'gi');
      out = out.replace(re, `<style>\n${f.code}\n</style>`);
    }
    if (f.lang === 'javascript' || f.name.toLowerCase().endsWith('.js')) {
      const re = new RegExp(`<script[^>]*src=["'][^"']*${f.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>\\s*</script>`, 'gi');
      const safe = f.code.replace(new RegExp('<' + '/script', 'gi'), '<\\/script');
      out = out.replace(re, `<script>\n${safe}\n</script>`);
    }
  }
  return out;
}

/* Asszet-hivatkozások beágyazása (2. kör, 1. tétel).
 * A kód `assets/<név>`, `asset://<név>` vagy `{{asset:<név>}}` formában
 * hivatkozhat a projekt asszeteire. Előnézetben és egyfájlos exportban
 * ezek dataURL-re cserélődnek (srcDoc-ban nincs külön fájl), ZIP-exportban
 * a hivatkozás változatlan marad, mert ott az assets/ mappa valódi fájlokat
 * tartalmaz. Emellett `window.KS_ASSETS` térkép is elérhető név → dataURL. */
export function embedAssets(code: string, p: Project): string {
  let out = code;
  for (const a of p.assets || []) {
    if (!a.data) continue;
    const esc = a.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`(?:assets/|asset://|\\{\\{asset:)${esc}(?:\\}\\})?`, 'g'), a.data);
  }
  return out;
}

export function assetMapScript(p: Project): string {
  const map: Record<string, string> = {};
  for (const a of p.assets || []) if (a.data) map[a.name] = a.data;
  if (!Object.keys(map).length) return '';
  const json = JSON.stringify(map).replace(/<\//g, '<\\/');
  return `<script>window.KS_ASSETS=${json};<\/script>`;
}

export function previewDoc(p: Project): string | null {
  const main = p.files.find((f) => f.id === p.activeFileId) || p.files[0];
  if (!main) return null;
  const r = LANGS[main.lang].runner;
  const others = p.files.filter((f) => f.id !== main.id);
  const code = embedAssets(main.code, p);
  if (r === 'html') {
    const doc = htmlDoc(inlineSiblings(code, others.map((f) => ({ ...f, code: embedAssets(f.code, p) }))));
    const map = assetMapScript(p);
    return map ? doc.replace(/<script>/, map + '<script>') : doc;
  }
  if (r === 'js') return jsDoc(code);
  if (r === 'ts') return babelDoc(code, 'ts');
  if (r === 'react') return babelDoc(code, 'react');
  if (r === 'css') return cssDoc(code);
  return null;
}

/* Python futtatás sandboxolt iframe-ben (1. kör, 2. tétel).
 * Korábban a Pyodide magában az app oldalában futott: `import js`-sel a
 * generált kód elérte a localStorage-t, benne az összes API-kulcsot.
 * Most a Pyodide egy állandó futtató-dokumentumban él, amelyet a
 * PreviewPanel sandbox="allow-scripts ..." (allow-same-origin NÉLKÜL)
 * iframe-ben tölt be: átlátszatlan (opaque) origin, a szülő
 * localStorage-a és kulcsai elérhetetlenek, a session-végpontra menő
 * kérés Originje "null" (a szerver elutasítja).
 * Protokoll postMessage-dzsel:
 *   iframe → szülő: {ks:'py-ready'} betöltéskor, {ks:'py-done'} futás végén,
 *                   {ks:'log',...} konzolüzenetek (HOOK_JS)
 *   szülő → iframe: {ks:'py-run', code} futtatandó Python-kód
 * A futtató-dokumentum állandó (a kód nem része), így a Pyodide nem
 * töltődik újra minden futtatásnál. Végtelen ciklusnál a szülő időkorlát
 * után újratölti az iframe-et (a futás megszakad, a stúdió nem fagy). */
export const PYODIDE_CDN = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';

export function pyRunnerDoc(): string {
  return `<!doctype html><html><head><meta charset="utf-8"><style>body{font:13px ui-monospace,monospace;color:#ddd;background:#111;margin:0;padding:10px}pre{white-space:pre-wrap;margin:0}</style></head><body><pre id="out">Python futtató betöltése…</pre>
<script src="${PYODIDE_CDN}"><\/script>
<script>${HOOK_JS}<\/script><script>${CAPTURE_SCRIPT}<\/script><script>
(function(){
var out = document.getElementById('out');
var pyP = null;
function getPy(){
  if (!pyP) pyP = loadPyodide().catch(function(e){ pyP = null; throw e; });
  return pyP;
}
async function run(code){
  out.textContent = 'Python fut…';
  try {
    var py = await getPy();
    py.globals.set('__user_code', code);
    var res = await py.runPythonAsync([
      'import sys, io, traceback',
      '_ks_buf = io.StringIO()',
      '_ks_old_out, _ks_old_err = sys.stdout, sys.stderr',
      'sys.stdout = sys.stderr = _ks_buf',
      'try:',
      "    exec(compile(__user_code, 'main.py', 'exec'), {'__name__': '__main__'})",
      'except BaseException:',
      '    traceback.print_exc(file=_ks_buf)',
      'finally:',
      '    sys.stdout, sys.stderr = _ks_old_out, _ks_old_err',
      '_ks_buf.getvalue()'
    ].join('\\n'));
    var text = res ? String(res) : '';
    out.textContent = text || '(nincs kimenet)';
    text.split('\\n').forEach(function(line){ if (line) console.log(line); });
    if (/Traceback \(most recent call last\)/.test(text)) {
      var lines = text.trim().split('\\n');
      console.error(lines[lines.length - 1] || 'Python hiba');
    }
  } catch(e) {
    var msg = e && e.message ? e.message : String(e);
    out.textContent = 'Hiba: ' + msg;
    console.error('Python futtatási hiba: ' + msg);
  } finally {
    parent.postMessage({ks:'py-done'}, '*');
  }
}
window.addEventListener('message', function(e){
  var d = e.data;
  if (d && d.ks === 'py-run' && typeof d.code === 'string') run(d.code);
});
out.textContent = 'Python futtató kész — nyomd meg a Futtatás gombot.';
parent.postMessage({ks:'py-ready'}, '*');
})();
<\/script></body></html>`;
}

// Az utolsó kódblokk kinyerése egy AI-válaszból (nyelvfelismeréssel)
export function extractCode(text: string): { lang: string; code: string } | null {
  const re = /```([\w+-]*)\n([\s\S]*?)```/g;
  let m: RegExpExecArray | null;
  let last: { lang: string; code: string } | null = null;
  while ((m = re.exec(text))) last = { lang: m[1].toLowerCase(), code: m[2] };
  return last;
}

export const LANG_MAP: Record<string, string> = {
  html: 'html', htm: 'html', js: 'javascript', javascript: 'javascript',
  ts: 'typescript', typescript: 'typescript', jsx: 'react', react: 'react',
  tsx: 'nextjs', py: 'python', python: 'python', css: 'css',
};
