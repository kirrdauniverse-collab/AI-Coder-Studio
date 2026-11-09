/* Kódstúdió — előnézeti motor
 * Futtatók: HTML, JavaScript, TypeScript/React (Babel CDN-en), CSS, Python (Pyodide).
 * Többfájlos projektnél a HTML-fájlban hivatkozott .css/.js társfájlok
 * beágyazásra kerülnek (srcDoc-ban mindennek egy fájlban kell lennie). */

import { CDN, LANGS } from './constants';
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
  return `<!doctype html><html><body><script>
(function(){
const send = (t, a) => parent.postMessage({ks:'log', t, a: a.map(x => { try { return typeof x === 'string' ? x : JSON.stringify(x); } catch(e) { return String(x); } })}, '*');
['log','info','warn','error'].forEach(k => { const o = console[k]; console[k] = (...a) => { send(k === 'info' ? 'log' : k, a); o.apply(console, a); }; });
window.addEventListener('error', e => send('error', [e.message + ' (sor ' + e.lineno + ')']));
})();
<\/script><script>${safe}<\/script></body></html>`;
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
  const src = JSON.stringify(code).replace(/<\//g, '<\\/');
  const pj = JSON.stringify(presets);
  return `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif;margin:12px}</style></head><body><div id="root"></div>
<script src="${CDN.react}"><\/script>
<script src="${CDN.reactdom}"><\/script>
<script src="${CDN.babel}"><\/script>
<script>${HOOK_JS}
(function(){
const src = ${src};
try {
const out = Babel.transform(src, { presets: ${pj} }).code;
if (${isReact}) {
const App = new Function('React','ReactDOM','useState','useEffect','useRef','useMemo','useCallback','useReducer', out + '; return typeof App!=="undefined" ? App : (typeof AppExport!=="undefined" ? AppExport : null);')(React,ReactDOM,React.useState,React.useEffect,React.useRef,React.useMemo,React.useCallback,React.useReducer);
const withDefault = out.includes('export default') ? new Function('React','exports', out.replace(/export default/g, 'exports.default=').replace(/export /g, '') + '; return exports.default;')({},{}) : App;
ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(withDefault || App));
} else {
new Function(out)();
}
} catch(e) {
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

export function previewDoc(p: Project): string | null {
  const main = p.files.find((f) => f.id === p.activeFileId) || p.files[0];
  if (!main) return null;
  const r = LANGS[main.lang].runner;
  const others = p.files.filter((f) => f.id !== main.id);
  if (r === 'html') return inlineSiblings(main.code, others);
  if (r === 'js') return jsDoc(main.code);
  if (r === 'ts') return babelDoc(main.code, 'ts');
  if (r === 'react') return babelDoc(main.code, 'react');
  if (r === 'css') return cssDoc(main.code);
  return null;
}

// Python futtatás Pyodide-val (előnézetben)
let pyP: Promise<unknown> | null = null;
function loadScriptOnce(src: string): Promise<void> {
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => res();
    s.onerror = () => rej(new Error('Nem tölthető: ' + src));
    document.head.appendChild(s);
  });
}

function getPy(): Promise<unknown> {
  return (
    pyP ||
    (pyP = loadScriptOnce('https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js')
      .then(() => {
        const w = window as unknown as { loadPyodide: () => Promise<unknown> };
        return w.loadPyodide();
      })
      .catch((e) => {
        pyP = null;
        throw e;
      }))
  );
}

export async function runPy(code: string): Promise<string> {
  // a Pyodide-nak nincs típusdefiníciója a projektben — dinamikus hívások
  const py = (await getPy()) as any;
  py.globals.set('__user_code', code);
  return await py.runPythonAsync(`
import sys, io, traceback
_ks_buf = io.StringIO()
_ks_old = sys.stdout
sys.stdout = _ks_buf
try:
    exec(compile(__user_code, 'main.py', 'exec'), {'__name__': '__main__'})
except Exception:
    traceback.print_exc(file=_ks_buf)
finally:
    sys.stdout = _ks_old
_ks_buf.getvalue()
`);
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
