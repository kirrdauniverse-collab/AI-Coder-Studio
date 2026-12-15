/* Kódstúdió — kép- és hanggenerálás (2. kör, 1. tétel)
 * A „grafikus" lépés valódi képeket gyárt asszetként (Pollinations image),
 * a „hang" lépés valódi, lejátszható WAV hangokat szintetizál kódból
 * (procedurális WebAudio-szerű hangok, fájlként). Mindkettő asszetként
 * kerül a projektbe, a kód `assets/<név>` vagy `asset://<név>` hivatkozással
 * éri el őket — előnézetben dataURL-ként ágyazódnak be, ZIP-ben fájlként.
 *
 * Őszintén: a Pollinations kép kulcs nélkül is hívható, de a szolgáltatás
 * korlátozhat (403/kvóta). Ilyenkor a lépés hibát jelez, a képpromptok
 * megmaradnak az eredményben — nem kamuzzuk késznek. A hang nem AI-generált
 * felvétel, hanem kódból szintetizált effekt/dallam — ez futtatható és
 * licencmentes, de nem stúdióminőségű zene. */

import { getKeys } from './ai';
import type { Asset } from './types';
import { uid } from './storage';
import { needsTransparency, parseAnimationHint, spritePromptSuffix, spriteSheetPromptSuffix } from './asset-edit';

export interface ImageSpec {
  name: string;
  prompt: string;
  role?: string; // szerep a játékban (főhős sprite, háttér, tárgy…)
}

export interface SoundSpec {
  name: string;
  kind: string; // ugras | pont | talalat | vesztes | gyozelem | katt | dallam | egyeb
  freq?: number;
  role?: string;
}

/** Képpromptok kinyerése lépéseredményből.
 *  Elfogadott formák soronként:
 *    IMAGE: fájlnév.jpg | angol képprompt
 *    KÉP: fájlnév.png | prompt
 *  vagy JSON: {"kepek":[{"nev":"...","prompt":"..."}]} */
export function parseImageSpecs(text: string, max = 3): ImageSpec[] {
  const out: ImageSpec[] = [];
  const seen = new Set<string>();
  const push = (name: string, prompt: string, role?: string) => {
    const cleanName = sanitizeAssetName(name, 'jpg');
    const cleanPrompt = prompt.trim();
    if (!cleanPrompt || seen.has(cleanName) || out.length >= max) return;
    seen.add(cleanName);
    out.push({ name: cleanName, prompt: cleanPrompt, role: role?.trim() || undefined });
  };
  for (const line of text.split('\n')) {
    const m = /^\s*(?:[-*]\s*)?(?:IMAGE|KÉP|KEP)\s*:\s*([^|]+)\|\s*(.+)$/i.exec(line);
    if (m) {
      // IMAGE: nev.jpg | szerep | prompt  VAGY  IMAGE: nev.jpg | prompt
      const rest = m[2].split('|').map((x) => x.trim()).filter(Boolean);
      if (rest.length >= 2) push(m[1].trim(), rest.slice(1).join(' | '), rest[0]);
      else push(m[1].trim(), m[2]);
    }
  }
  if (!out.length) {
    const jm = /\{[\s\S]*"kepek"[\s\S]*\}/.exec(text);
    if (jm) {
      try {
        const obj = JSON.parse(jm[0]) as { kepek?: { nev?: string; name?: string; prompt?: string }[] };
        for (const k of obj.kepek || []) if (k.prompt) push(k.nev || k.name || 'kep.jpg', k.prompt);
      } catch {
        /* nem JSON */
      }
    }
  }
  return out;
}

/** Hangspecifikációk kinyerése:
 *    SOUND: ugras.wav | ugras
 *    HANG: pont.wav | pont | 880 */
export function parseSoundSpecs(text: string, max = 6): SoundSpec[] {
  const out: SoundSpec[] = [];
  const seen = new Set<string>();
  for (const line of text.split('\n')) {
    const m = /^\s*(?:[-*]\s*)?(?:SOUND|HANG)\s*:\s*([^|]+)\|\s*([a-zA-Záéíóöőúüű]+)\s*(?:\|\s*(\d+))?/i.exec(line);
    if (!m) continue;
    const name = sanitizeAssetName(m[1].trim(), 'wav');
    if (seen.has(name) || out.length >= max) continue;
    seen.add(name);
    out.push({ name, kind: normalizeSoundKind(m[2]), freq: m[3] ? Number(m[3]) : undefined });
  }
  return out;
}

export function normalizeSoundKind(k: string): string {
  const s = k
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
  if (/ugr|jump/.test(s)) return 'ugras';
  if (/pont|coin|erme|gyujt/.test(s)) return 'pont';
  if (/talal|hit|sebz|robban/.test(s)) return 'talalat';
  if (/veszt|lose|halal|gameover/.test(s)) return 'vesztes';
  if (/gyoz|win|siker/.test(s)) return 'gyozelem';
  if (/katt|click|gomb/.test(s)) return 'katt';
  if (/dallam|zene|music|loop/.test(s)) return 'dallam';
  return 'egyeb';
}

export function sanitizeAssetName(name: string, defaultExt: string): string {
  let n = (name || 'asszet')
    .trim()
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, '_');
  if (!/\.[a-z0-9]{2,5}$/i.test(n)) n += '.' + defaultExt;
  return n.slice(0, 80);
}

export interface ImageUrlOptions {
  width?: number;
  height?: number;
  seed?: number;
  model?: string;
}

/** Pollinations kép-URL építése (klasszikus végpont). Kulcs esetén a kulcs
 *  fejlécben megy (fetch), nem az URL-ben.
 *  ⚠️ A klasszikus végpont ingyenes korlátja 1 kép / 45 mp hálózatonként
 *  (2026-12-15 élő Mario-futás: a 2. kép HTTP 402 FREE_LIMIT-tel elhasalt,
 *  és a workflow megállt). Kulccsal ezért a gen végpont az elsődleges. */
export function pollinationsImageUrl(prompt: string, seed = 42, opts: ImageUrlOptions = {}): string {
  const q = new URLSearchParams({
    width: String(opts.width || 1024),
    height: String(opts.height || 1024),
    seed: String(opts.seed ?? seed),
    model: opts.model || 'flux',
    nologo: 'true',
    referrer: 'ai-coder-studio',
  });
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${q.toString()}`;
}

/** Kulcsos gen képvégpont (2026-12-15 élő próba: kulccsal HTTP 200,
 *  valódi JPEG, a klasszikus 45 mp-es korlát nélkül). */
export function pollinationsGenImageUrl(prompt: string, seed = 42, opts: ImageUrlOptions = {}): string {
  const q = new URLSearchParams({
    width: String(opts.width || 1024),
    height: String(opts.height || 1024),
    seed: String(opts.seed ?? seed),
    model: opts.model || 'flux',
    nologo: 'true',
  });
  return `https://gen.pollinations.ai/image/${encodeURIComponent(prompt)}?${q.toString()}`;
}

/* ————— Képgenerálási terv szerep szerint (2026-12-15, Sanyi kritikája:
 *  „azok a háttérképek elég gyengék”) —————
 *  A gyenge háttér okai: minden kép 1024×1024 négyzetes volt (a háttér
 *  széthúzva/vágva jelent meg), minden kép ugyanazzal a 42-es seeddel
 *  készült, a háttérprompt semmilyen kompozíciós/minőségi kiegészítést
 *  nem kapott, és a gyors flux schnell volt az egyetlen modell. Az
 *  Orgasmopolis főkép színvonala részletes promptból és széles
 *  kompozícióból jött — ezt hozzuk át ide:
 *  - háttér/parallax/főkép: 1536×864 széles, rétegzett mélység,
 *    atmoszférikus fény, részletes festői (vagy pixel-art) kidolgozás;
 *  - kulccsal a gen végpont erősebb modellje (gptimage) az elsődleges
 *    háttérhez/főképhez, flux tartalékkal — egyenleghiba esetén őszinte
 *    visszalépés, nem csendes minőségromlás-jelzés nélkül (a forrás rögzíti);
 *  - sprite/sheet/textúra: zimage (2× felskálázó Flux) elsődleges kulccsal,
 *    flux tartalék; a magenta kulcsolási szabály változatlan;
 *  - seed asszetenként, név+prompt hash-ből: különböző, de reprodukálható. */

export type ImageAssetKind = 'background' | 'parallax' | 'texture' | 'sprite-sheet' | 'sprite' | 'art';

export interface ImageGenerationPlan {
  kind: ImageAssetKind;
  width: number;
  height: number;
  seed: number;
  /** Kulcsos gen végponton elsődleges modell. */
  preferredModel: string;
  /** A ténylegesen kiküldött, gazdagított prompt. */
  prompt: string;
}

export function imageAssetKind(spec: ImageSpec): ImageAssetKind {
  const s = ((spec.role || '') + ' ' + spec.name + ' ' + spec.prompt).toLowerCase();
  if (parseAnimationHint((spec.role || '') + ' ' + spec.prompt)) return 'sprite-sheet';
  if (/parallax|parallaxis|h[aá]tt[eé]rr[eé]teg|background layer|t[aá]voli|distant layer/.test(s)) return 'parallax';
  if (/text[uú]r|texture|csempe|tile ?set|tileset|faltext|wall texture|padl[oó]text/.test(s)) return 'texture';
  if (/h[aá]tt[eé]r|background|backdrop|scenery|t[aá]jk[eé]p|landscape|[eé]gbolt|sky/.test(s)) return 'background';
  if (needsTransparency((spec.role || '') + ' ' + spec.name)) return 'sprite';
  return 'art';
}

/** Determinisztikus seed asszetenként (FNV-1a hash a név+prompt párosból). */
export function imageSeedFor(spec: ImageSpec): number {
  const text = spec.name + '|' + spec.prompt;
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) % 1000000;
}

function isPixelStyle(text: string): boolean {
  return /pixel|retro|8[- ]?bit|16[- ]?bit|chiptune|arcade sprite/i.test(text || '');
}

/** Szerep szerinti képgenerálási terv: méret, modell, gazdagított prompt.
 *  A gazdagítás a modell rövid promptját egészíti ki kompozícióval,
 *  fénnyel és részletességgel — a style bible továbbra is minden
 *  asszetre egységesen vonatkozik. */
export function planImageGeneration(spec: ImageSpec, styleBible?: string): ImageGenerationPlan {
  const kind = imageAssetKind(spec);
  const pixel = isPixelStyle((styleBible || '') + ' ' + spec.prompt);
  const quality = pixel
    ? 'detailed 16-bit pixel art, crisp pixels, rich color palette, clean readable shapes'
    : 'richly detailed digital painting, vibrant colors, atmospheric lighting, sharp focus, high detail';
  let width = 1024;
  let height = 1024;
  let preferredModel = 'zimage';
  let suffix = '';
  switch (kind) {
    case 'background':
      width = 1536;
      height = 864;
      preferredModel = 'gptimage';
      suffix =
        `, wide 16:9 game background scenery, layered depth with foreground, midground and distant background, ` +
        `atmospheric perspective, dramatic sky, ${quality}, no characters, no text, no watermark, no UI`;
      break;
    case 'parallax':
      width = 1536;
      height = 864;
      preferredModel = 'gptimage';
      suffix =
        `, wide 16:9 parallax background layer for a side-scrolling game, soft distant scenery, ` +
        `horizontally seamless tileable edges, calm colors that sit behind gameplay, ${quality}, ` +
        `no characters, no text, no watermark, no UI`;
      break;
    case 'art':
      width = 1536;
      height = 864;
      preferredModel = 'gptimage';
      suffix = `, wide 16:9 cinematic game key art, strong composition, ${quality}, no text, no watermark`;
      break;
    case 'texture':
      suffix =
        ', seamless tileable texture filling the whole frame, flat frontal view, even lighting, ' +
        'no perspective, no objects, no text, detailed surface pattern';
      break;
    case 'sprite-sheet': {
      const anim = parseAnimationHint((spec.role || '') + ' ' + spec.prompt);
      width = 1536;
      height = 1024;
      suffix =
        (anim ? spriteSheetPromptSuffix(anim.cols, anim.rows) : spritePromptSuffix()) +
        `, crisp silhouette, bold clean outline, vibrant colors, ${pixel ? 'detailed pixel art' : 'detailed game art'}`;
      break;
    }
    case 'sprite':
      suffix =
        spritePromptSuffix() +
        `, crisp silhouette, bold clean outline, vibrant colors, ${pixel ? 'detailed pixel art' : 'detailed game art'}`;
      break;
  }
  // A szerep-kiegészítés kerül a prompt VÉGÉRE: sprite-nál a magenta
  // kulcsolási háttér utasítása így nem hígul fel a style bible mögött
  // (2026-12-15 élő próba: flux kék hátteret adott magenta helyett).
  const prompt =
    spec.prompt.replace(/[\s.]+$/, '') + (styleBible ? '. Consistent style: ' + styleBible.replace(/[\s.]+$/, '') : '') + suffix;
  return { kind, width, height, seed: imageSeedFor(spec), preferredModel, prompt };
}

/** Képvégpont-sorrend: kulccsal gen elsődleges + klasszikus tartalék,
 *  kulcs nélkül csak klasszikus (őszinte, nem csendes helyettesítés —
 *  a forrás az asszeten rögzül). */
export function pollinationsImageEndpoints(hasKey: boolean): ('gen' | 'classic')[] {
  return hasKey ? ['gen', 'classic'] : ['classic'];
}

/** „Retry after 35s” kinyerése szolgáltatói hibaüzenetből (másodperc). */
export function parseRetryAfterSeconds(text: string): number | null {
  const m = /retry after\s+(\d+)\s*s/i.exec(text || '');
  return m ? Number(m[1]) : null;
}

function abortableSleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((res, rej) => {
    if (signal?.aborted) return rej(new DOMException('Megszakítva', 'AbortError'));
    const t = setTimeout(res, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(t);
        rej(new DOMException('Megszakítva', 'AbortError'));
      },
      { once: true }
    );
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(new Error('A kép beolvasása nem sikerült'));
    r.readAsDataURL(blob);
  });
}

/** Egy kép legenerálása Pollinations-szal, asszetként visszaadva.
 *  A terv szerep szerinti (planImageGeneration): háttér széles és
 *  részletes prompttal, kulccsal erősebb modellel (gptimage/zimage),
 *  flux tartalékkal; kulcs nélkül a klasszikus flux marad.
 *  Korlát-hibánál (402/429/503) a flux-útvonal a szolgáltató
 *  „Retry after Xs” jelzését követve újrapróbál (max 2×, legfeljebb
 *  50 mp várakozással) — így egy 8 képes Mario-készlet sem hasal el a
 *  második képnél. Az erősebb modell egyenleg-/kvótahibájánál nem
 *  várakozunk, hanem azonnal fluxra lépünk vissza, és ezt a
 *  folyamatjelzés és az asszet forrása őszintén rögzíti.
 *  Végső hibánál érthető magyar hibát dob. */
export async function generateImageAsset(
  spec: ImageSpec,
  signal?: AbortSignal,
  styleBible?: string,
  onProgress?: (note: string) => void
): Promise<Asset> {
  const key = getKeys()['pollinations'] || '';
  const headers: Record<string, string> = {};
  if (key) headers.Authorization = 'Bearer ' + key;
  const anim = parseAnimationHint((spec.role || '') + ' ' + spec.prompt);
  const plan = planImageGeneration(spec, styleBible);
  const fullPrompt = plan.prompt;
  const urlOpts: ImageUrlOptions = { width: plan.width, height: plan.height, seed: plan.seed };

  // Próbálkozási sorrend: kulccsal gen+erős modell → gen+flux → klasszikus
  // flux; kulcs nélkül csak klasszikus flux (ott nincs modellválaszték).
  const routes: { endpoint: 'gen' | 'classic'; model: string; premium: boolean }[] = key
    ? [
        { endpoint: 'gen', model: plan.preferredModel, premium: plan.preferredModel !== 'flux' },
        { endpoint: 'gen', model: 'flux', premium: false },
        { endpoint: 'classic', model: 'flux', premium: false },
      ]
    : [{ endpoint: 'classic', model: 'flux', premium: false }];

  let blob: Blob | null = null;
  let usedEndpoint = '';
  let usedModel = '';
  let lastError = '';
  for (const route of routes) {
    const endpoint = route.endpoint;
    const url =
      endpoint === 'gen'
        ? pollinationsGenImageUrl(fullPrompt, plan.seed, { ...urlOpts, model: route.model })
        : pollinationsImageUrl(fullPrompt, plan.seed, { ...urlOpts, model: route.model });
    const maxAttempts = route.premium ? 1 : 3;
    for (let attempt = 0; attempt < maxAttempts && !blob; attempt++) {
      let r: Response;
      try {
        r = await fetch(url, { headers, signal });
      } catch (e) {
        if (e instanceof Error && e.name === 'AbortError') throw e;
        lastError = 'A képgenerátor nem érhető el (' + (e instanceof Error ? e.message : String(e)) + ')';
        break; // hálózati hiba: következő végpont
      }
      if (r.ok) {
        const b = await r.blob();
        if (b.type.startsWith('image/') && b.size >= 1000) {
          blob = b;
          usedEndpoint = endpoint;
          usedModel = route.model;
        } else {
          lastError = 'A képgenerátor nem képet adott vissza (' + (b.type || 'ismeretlen típus') + ', ' + b.size + ' bájt)';
        }
        break;
      }
      const body = (await r.text().catch(() => '')).slice(0, 300);
      lastError =
        `A képgenerátor hibát adott (HTTP ${r.status})` +
        (r.status === 403
          ? ' — kulcs nélkül korlátozhat; adj meg ingyenes Pollinations kulcsot a Beállításokban'
          : r.status === 429 || r.status === 402
            ? ' — ingyenes korlát/kvóta (klasszikus végpont: 1 kép/45 mp); kulccsal a gen végpont ezt megkerüli'
            : '') +
        (body ? ' Részlet: ' + body.slice(0, 160) : '');
      const retryS = parseRetryAfterSeconds(body);
      const retryable = r.status === 402 || r.status === 429 || r.status === 503;
      if (route.premium) {
        // Erős modell egyenleg-/kvótahibája: nem várakozunk, fluxra
        // lépünk vissza, és ezt őszintén jelezzük.
        onProgress?.(
          `A(z) ${route.model} képi modell nem elérhető (HTTP ${r.status}), visszalépés fluxra: ${spec.name}`
        );
        break;
      }
      if (!retryable || attempt === maxAttempts - 1) break;
      const waitS = Math.min(retryS ?? 10, 50);
      onProgress?.(`Képgenerátor-korlát (HTTP ${r.status}), várakozás ${waitS} mp, majd újrapróbálás: ${spec.name}`);
      await abortableSleep(waitS * 1000, signal);
    }
    if (blob) break;
  }
  if (!blob) throw new Error(lastError || 'A képgenerálás nem sikerült');
  const data = await blobToDataUrl(blob);
  return {
    id: uid(),
    name: spec.name,
    type: 'image',
    data,
    size: blob.size,
    source:
      usedEndpoint === 'gen'
        ? `Pollinations képgenerátor (${usedModel}, gen végpont, kulcsos, ${plan.width}×${plan.height})`
        : `Pollinations képgenerátor (${usedModel || 'flux'}, klasszikus végpont, ${plan.width}×${plan.height})`,
    licence: 'Generált kép — a szolgáltató feltételei szerint használható; kereskedelmi használat előtt ellenőrizd a Pollinations feltételeit',
    prompt: fullPrompt,
    role: spec.role,
    width: plan.width,
    height: plan.height,
    animation: anim || undefined,
  };
}

/* ————— Procedurális hangszintézis WAV fájlként —————
 * 16 bites PCM WAV, kódból: szinusz/négyszög/zaj burkológörbével.
 * Valódi, lejátszható hangfájl készül (nem csak WebAudio-kódrészlet),
 * így exportban és <audio> tagben is működik. */

const SAMPLE_RATE = 22050;

function tone(freqFrom: number, freqTo: number, seconds: number, wave: 'sine' | 'square' | 'noise', volume = 0.5): Float32Array {
  const n = Math.max(1, Math.floor(SAMPLE_RATE * seconds));
  const out = new Float32Array(n);
  let phase = 0;
  let seed = 22222;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const freq = freqFrom + (freqTo - freqFrom) * t;
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    let v: number;
    if (wave === 'noise') {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      v = seed / 1073741824 - 1;
    } else if (wave === 'square') {
      v = Math.sin(phase) >= 0 ? 0.6 : -0.6;
    } else {
      v = Math.sin(phase);
    }
    const env = Math.min(1, i / (SAMPLE_RATE * 0.01)) * Math.pow(1 - t, 1.4);
    out[i] = v * env * volume;
  }
  return out;
}

function concat(parts: Float32Array[]): Float32Array {
  const total = parts.reduce((s, p) => s + p.length, 0);
  const out = new Float32Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

export function synthSamples(kind: string, baseFreq?: number): Float32Array {
  const f = baseFreq && baseFreq >= 40 && baseFreq <= 4000 ? baseFreq : undefined;
  switch (kind) {
    case 'ugras':
      return tone(f || 300, (f || 300) * 2.2, 0.22, 'sine', 0.55);
    case 'pont':
      return concat([tone(f || 988, f || 988, 0.09, 'square', 0.32), tone((f || 988) * 1.335, (f || 988) * 1.335, 0.28, 'square', 0.32)]);
    case 'talalat':
      return concat([tone(160, 60, 0.25, 'noise', 0.6), tone(90, 45, 0.2, 'sine', 0.6)]);
    case 'vesztes':
      return concat([tone(f || 392, f || 392, 0.22, 'sine', 0.5), tone((f || 392) * 0.89, (f || 392) * 0.89, 0.22, 'sine', 0.5), tone((f || 392) * 0.75, (f || 392) * 0.6, 0.45, 'sine', 0.5)]);
    case 'gyozelem':
      return concat([523, 659, 784, 1047].map((n) => tone(f ? (f * n) / 523 : n, f ? (f * n) / 523 : n, 0.16, 'square', 0.3)));
    case 'katt':
      return tone(f || 1200, (f || 1200) * 0.7, 0.05, 'square', 0.35);
    case 'dallam': {
      // egyszerű chiptune-loop: C-dúr pentaton minta, 8 ütemrész
      const notes = [523, 587, 659, 784, 659, 587, 523, 440];
      return concat(notes.map((n) => tone(f ? (f * n) / 523 : n, f ? (f * n) / 523 : n, 0.24, 'square', 0.22)));
    }
    default:
      return tone(f || 440, f || 440, 0.25, 'sine', 0.5);
  }
}

/** Float minták → WAV dataURL (16 bit PCM, mono). */
export function samplesToWavDataUrl(samples: Float32Array): string {
  const bytes = 44 + samples.length * 2;
  const buf = new ArrayBuffer(bytes);
  const v = new DataView(buf);
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  v.setUint32(4, bytes - 8, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, SAMPLE_RATE, true);
  v.setUint32(28, SAMPLE_RATE * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  writeStr(36, 'data');
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, Math.round(s * 32767), true);
  }
  const u8 = new Uint8Array(buf);
  let bin = '';
  const chunk = 8192;
  for (let i = 0; i < u8.length; i += chunk) {
    bin += String.fromCharCode(...u8.subarray(i, i + chunk));
  }
  return 'data:audio/wav;base64,' + btoa(bin);
}

export function generateSoundAsset(spec: SoundSpec): Asset {
  const samples = synthSamples(spec.kind, spec.freq);
  const data = samplesToWavDataUrl(samples);
  return {
    id: uid(),
    name: spec.name,
    type: 'audio',
    data,
    size: Math.floor((data.length * 3) / 4),
    source: 'Kódstúdió procedurális hangszintézis',
    licence: 'CC0 — kódból generált, szabadon használható',
    prompt: `hangtípus: ${spec.kind}${spec.freq ? ', alapfrekvencia: ' + spec.freq + ' Hz' : ''}`,
    role: spec.role || spec.kind,
  };
}

export const DEFAULT_SOUND_SPECS: SoundSpec[] = [
  { name: 'ugras.wav', kind: 'ugras' },
  { name: 'pont.wav', kind: 'pont' },
  { name: 'talalat.wav', kind: 'talalat' },
  { name: 'gyozelem.wav', kind: 'gyozelem' },
];
