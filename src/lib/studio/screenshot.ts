/* Kódstúdió — képernyőkép-plumbing az előnézetből (3. kör).
 *
 * A kritikus lépéshez a modellnek látnia kell, mit rajzolt a generált játék.
 * Az előnézet iframe-ben fut (sandboxolt, idegen origin), ezért postMessage
 * üzenetváltással kérünk képet: a szülő {ks:'ks-capture'} üzenetet küld, a
 * CAPTURE_SCRIPT a legnagyobb canvasról toDataURL-lal képet készít és
 * {ks:'ks-screenshot', dataUrl} üzenettel válaszol — vagy hibával, ha nincs
 * canvas, vagy a canvas "tainted" (idegen originű kép miatt nem olvasható).
 *
 * Importáláskor nincs DOM-hozzáférés: minden böngésző-API híváskor, guard
 * mögött történik, így a modul Node/Bun alatt is betölthető és tesztelhető. */

import type { ContentPart } from './ai';

/** Az előnézeti dokumentumba injektálandó script. Szándékosan önálló,
 *  függőség nélküli JS-sztring; többszöri injektálás ellen védett. */
export const CAPTURE_SCRIPT = `(function () {
  if (window.__ksCaptureInstalled) return;
  window.__ksCaptureInstalled = true;
  window.addEventListener('message', function (e) {
    var d = e && e.data;
    if (!d || d.ks !== 'ks-capture') return;
    function reply(msg) {
      // Az előnézet sandboxolt iframe: a szülő originje innen nem ismert,
      // ezért '*' a cél. A kép a felhasználó saját generált játéka.
      try { window.parent.postMessage(msg, '*'); } catch (err) { /* nincs szülő */ }
    }
    try {
      var canvases = document.querySelectorAll('canvas');
      var best = null;
      var bestArea = -1;
      for (var i = 0; i < canvases.length; i++) {
        var c = canvases[i];
        var area = (c.width || 0) * (c.height || 0);
        if (area > bestArea) { bestArea = area; best = c; }
      }
      if (!best) {
        reply({ ks: 'ks-screenshot-error', error: 'nincs canvas' });
        return;
      }
      var dataUrl = best.toDataURL('image/png');
      if (!dataUrl || dataUrl.indexOf('data:image/') !== 0 || dataUrl.length < 32) {
        reply({ ks: 'ks-screenshot-error', error: 'üres canvas-kép' });
        return;
      }
      reply({ ks: 'ks-screenshot', dataUrl: dataUrl });
    } catch (err) {
      reply({ ks: 'ks-screenshot-error', error: String((err && err.message) || err) });
    }
  });
})();`;

export interface ScreenshotWindow {
  postMessage(message: unknown, targetOrigin: string): void;
}

export type ScreenshotMessageHandler = (event: { data: unknown }) => void;

export interface ScreenshotOptions {
  timeoutMs?: number;
  targetOrigin?: string;
  /** Teszthez injektálható üzenetfigyelő; alapból a globális window. */
  addEventListener?: (type: 'message', handler: ScreenshotMessageHandler) => void;
  removeEventListener?: (type: 'message', handler: ScreenshotMessageHandler) => void;
}

export type ScreenshotResult = { ok: true; dataUrl: string } | { ok: false; error: string };

const DEFAULT_TIMEOUT_MS = 3000;

/** Képernyőképet kér az előnézeti ablaktól. Soha nem dob: minden hiba
 *  {ok:false, error} formában jön vissza (nincs ablak, timeout, tainted
 *  canvas, érvénytelen dataUrl). */
export function requestScreenshot(
  win: ScreenshotWindow | null | undefined,
  opts: ScreenshotOptions = {},
): Promise<ScreenshotResult> {
  if (!win || typeof win.postMessage !== 'function') {
    return Promise.resolve({ ok: false, error: 'nincs előnézeti ablak' });
  }
  const g = globalThis as {
    addEventListener?: ScreenshotOptions['addEventListener'];
    removeEventListener?: ScreenshotOptions['removeEventListener'];
  };
  const add = opts.addEventListener ?? (typeof g.addEventListener === 'function' ? g.addEventListener.bind(g) : undefined);
  const remove =
    opts.removeEventListener ?? (typeof g.removeEventListener === 'function' ? g.removeEventListener.bind(g) : undefined);
  if (!add || !remove) {
    return Promise.resolve({ ok: false, error: 'nincs üzenetfigyelő (nem böngésző környezet)' });
  }
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const targetOrigin = opts.targetOrigin ?? '*';

  return new Promise<ScreenshotResult>((resolve) => {
    let settled = false;
    const finish = (result: ScreenshotResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        remove('message', handler);
      } catch {
        /* a figyelő eltávolítása nem törheti meg a választ */
      }
      resolve(result);
    };
    const handler: ScreenshotMessageHandler = (event) => {
      const d = event?.data as { ks?: unknown; dataUrl?: unknown; error?: unknown } | null;
      if (!d || typeof d !== 'object') return;
      if (d.ks === 'ks-screenshot') {
        if (typeof d.dataUrl === 'string' && d.dataUrl.startsWith('data:image/')) {
          finish({ ok: true, dataUrl: d.dataUrl });
        } else {
          finish({ ok: false, error: 'érvénytelen képernyőkép-adat (nem data:image/)' });
        }
      } else if (d.ks === 'ks-screenshot-error') {
        finish({ ok: false, error: typeof d.error === 'string' && d.error ? d.error : 'ismeretlen képernyőkép-hiba' });
      }
      // Más ks-értékű üzenet nem a miénk: figyelmen kívül hagyjuk.
    };
    const timer = setTimeout(() => {
      finish({ ok: false, error: `képernyőkép-időtúllépés (${timeoutMs} ms)` });
    }, timeoutMs);
    add('message', handler);
    try {
      win.postMessage({ ks: 'ks-capture' }, targetOrigin);
    } catch (err) {
      finish({ ok: false, error: 'postMessage hiba: ' + String((err as Error)?.message || err) });
    }
  });
}

/* ------------------------------------------------------------------ */
/* Vision-képes modell? — konzervatív heurisztika                      */
/* ------------------------------------------------------------------ */

const VISION_PATTERNS: RegExp[] = [
  /gpt-4o/,
  /gpt-4\.1/,
  /gpt-5/,
  /claude-(3|4|sonnet|opus|haiku)/,
  /gemini.*(vision|1\.5|2\.|2-|exp)/,
  /gemini-(flash|pro)-/,
  /llava/,
  /vision/,
  /multimodal/,
  /qwen[^/]*[-_.]vl\b/,
  /qwen.*-vl/,
  /\bvl\b/,
  /-vl[-_.]/,
  /pixtral/,
  /moondream/,
  /minicpm-v/,
  /internvl/,
  /cogvlm/,
  /phi-(3|4)[^/]*(vision|multimodal)/,
  /grok[^/]*vision/,
  /llama-3\.2[^/]*vision/,
];

/** Igaz, ha a modellnév alapján nagy valószínűséggel tud képet fogadni.
 *  Konzervatív: ismeretlen névnél inkább hamis, mint hogy a képet egy
 *  szöveges modell kapja és csendben eldobja. A providerId jelenleg csak
 *  kiegészítő jel: önmagában egyik szolgáltató sem garantál visiont. */
export function isVisionCapableModel(modelName: string, providerId?: string): boolean {
  const name = (modelName || '').trim().toLowerCase();
  if (!name) return false;
  void providerId;
  return VISION_PATTERNS.some((re) => re.test(name));
}

/** OpenAI-stílusú üzenetrészletek képernyőképhez — az ai.ts ContentPart
 *  formátumával egyezően, hogy a kritikus lépés közvetlenül küldhesse. */
export function screenshotMessageParts(text: string, dataUrl: string): ContentPart[] {
  return [
    { type: 'text', text },
    { type: 'image_url', image_url: { url: dataUrl } },
  ];
}
