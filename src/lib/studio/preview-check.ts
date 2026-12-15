/* Kódstúdió — automatikus ellenőrző hurok magja (2. kör, 3. tétel)
 * Kódlépés után a stúdió magától ellenőrzi a készült kódot:
 *  1. Statikus ellenőrzés: beágyazott szkriptek szintaxisa (parse, futtatás
 *     nélkül), hiányzó asszet-hivatkozások, üres kód.
 *  2. Böngészőben futtatási ellenőrzés is: rejtett sandboxolt iframe-ben
 *     fut az előnézet, a konzolhibákat összegyűjtjük korlátozott ideig.
 * Hiba esetén a workflow hibakereső hívást indít (korlátozott körszámmal,
 * lásd store.ts) — nincs végtelen hurok és nincs néma kudarc: az eredmény
 * a lépésen látszik. */

import { normalizeModuleCode, previewDoc } from './preview';
import { requestScreenshot } from './screenshot';
import type { Project } from './types';

export interface CheckResult {
  errors: string[];
  warnings: string[];
  screenshot?: string; // előnézet canvas-képe dataURL-ként, ha sikerült (3. kör)
  screenshotError?: string;
}

/** Inline <script> tartalmak kinyerése HTML-ből (src-s szkriptek nélkül). */
export function extractInlineScripts(html: string): string[] {
  const out: string[] = [];
  const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const code = m[1].trim();
    if (code) out.push(m[1]);
  }
  return out;
}

/** Szintaxis-ellenőrzés futtatás nélkül: a Function-konstruktor parse-ol,
 *  de nem futtat. JSX/TS esetén a modul-normalizálás után is maradhat
 *  JSX-szintaxis — azt itt nem tudjuk parse-olni, ezért csak jelöljük. */
export function syntaxErrorOf(code: string): string | null {
  try {
    new Function(code);
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

const ASSET_REF_RE = /(?:assets\/|asset:\/\/|\{\{asset:)([A-Za-z0-9_.\- ]+?\.[a-z0-9]{2,5})/gi;

/** Statikus ellenőrzés egy projekt (vagy ideiglenes kódprojekt) fölött. */
export function staticCheck(p: Project): CheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const main = p.files.find((f) => f.id === p.activeFileId) || p.files[0];
  if (!main || !main.code.trim()) {
    return { errors: ['A kód üres.'], warnings };
  }
  const assetNames = new Set((p.assets || []).map((a) => a.name));
  for (const f of p.files) {
    let m: RegExpExecArray | null;
    ASSET_REF_RE.lastIndex = 0;
    while ((m = ASSET_REF_RE.exec(f.code))) {
      const name = m[1].trim();
      if (!assetNames.has(name)) {
        errors.push(`Hiányzó asszet-hivatkozás: assets/${name} (nincs ilyen asszet a projektben)`);
      }
    }
    if (f.lang === 'html') {
      for (const script of extractInlineScripts(f.code)) {
        const err = syntaxErrorOf(script);
        if (err) errors.push(`JavaScript szintaxishiba a(z) ${f.name} beágyazott szkriptjében: ${err}`);
      }
      if (!/<\/html>/i.test(f.code)) warnings.push(`A(z) ${f.name} nem tartalmaz záró </html> taget.`);
    } else if (f.lang === 'javascript') {
      const err = syntaxErrorOf(f.code);
      if (err) errors.push(`JavaScript szintaxishiba a(z) ${f.name} fájlban: ${err}`);
    } else if (f.lang === 'react' || f.lang === 'nextjs' || f.lang === 'typescript') {
      // JSX/TS szintaxist parse-olni csak Babel-lel lehet (előnézetben fut);
      // itt a normalizálás utáni nyilvánvaló hibákat fogjuk: üres komponens.
      const norm = normalizeModuleCode(f.code);
      if (f.lang !== 'typescript' && !/App|__ksDefault/.test(norm)) {
        warnings.push(`A(z) ${f.name} fájlban nem látszik App komponens (export default function App).`);
      }
    }
  }
  return { errors: [...new Set(errors)], warnings: [...new Set(warnings)] };
}

/** Futtatási ellenőrzés böngészőben: rejtett, sandboxolt iframe-ben fut az
 *  előnézet, a konzolhibákat `waitMs` ideig gyűjtjük. Node/tesztkörnyezetben
 *  (nincs document) üres hibalistát ad — a statikus ellenőrzés ott is fut. */
export async function runtimeCheckDetailed(
  p: Project,
  waitMs = 2500
): Promise<{ errors: string[]; screenshot?: string; screenshotError?: string }> {
  if (typeof document === 'undefined') return { errors: [], screenshotError: 'képernyőkép csak böngészőben készíthető' };
  const doc = previewDoc(p);
  if (!doc) return { errors: [], screenshotError: 'nincs futtatható előnézet' };
  return new Promise((resolve) => {
    const errors: string[] = [];
    const iframe = document.createElement('iframe');
    iframe.setAttribute('sandbox', 'allow-scripts allow-modals allow-forms');
    iframe.style.display = 'none';
    iframe.srcdoc = doc;
    const onMsg = (e: MessageEvent) => {
      if (e.source !== iframe.contentWindow) return;
      const d = e.data as { ks?: string; t?: string; a?: string[] };
      if (d && d.ks === 'log' && d.t === 'error') {
        const msg = (d.a || []).join(' ').trim();
        if (msg && !errors.includes(msg)) errors.push(msg);
      }
    };
    window.addEventListener('message', onMsg);
    document.body.appendChild(iframe);
    setTimeout(async () => {
      // képernyőkép a futó előnézetből (canvas), mielőtt lebontjuk
      let screenshot: string | undefined;
      let screenshotError: string | undefined;
      try {
        const shot = await requestScreenshot(iframe.contentWindow, { timeoutMs: 1500 });
        if (shot.ok) screenshot = shot.dataUrl;
        else screenshotError = shot.error;
      } catch (e) {
        screenshotError = e instanceof Error ? e.message : String(e);
      }
      window.removeEventListener('message', onMsg);
      iframe.remove();
      resolve({ errors: errors.slice(0, 10), screenshot, screenshotError });
    }, waitMs);
  });
}

export async function runtimeCheck(p: Project, waitMs = 2500): Promise<string[]> {
  return (await runtimeCheckDetailed(p, waitMs)).errors;
}

/** Teljes ellenőrzés: statikus + (böngészőben) futtatási. */
export async function checkProject(p: Project): Promise<CheckResult> {
  const stat = staticCheck(p);
  const runtime = await runtimeCheckDetailed(p);
  return {
    errors: [...new Set([...stat.errors, ...runtime.errors.map((e) => 'Futási hiba: ' + e)])],
    warnings: stat.warnings,
    screenshot: runtime.screenshot,
    screenshotError: runtime.screenshotError,
  };
}

export const MAX_CHECK_ROUNDS = 2;
