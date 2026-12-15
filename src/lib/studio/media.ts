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

/** Pollinations kép-URL építése. Kulcs esetén a kulcs fejlécben megy
 *  (fetch), nem az URL-ben. */
export function pollinationsImageUrl(prompt: string, seed = 42): string {
  const q = new URLSearchParams({
    width: '1024',
    height: '1024',
    seed: String(seed),
    model: 'flux',
    nologo: 'true',
    referrer: 'ai-coder-studio',
  });
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${q.toString()}`;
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
 *  Hibánál (403/kvóta/hálózat) érthető magyar hibát dob. */
export async function generateImageAsset(spec: ImageSpec, signal?: AbortSignal, styleBible?: string): Promise<Asset> {
  const key = getKeys()['pollinations'] || '';
  const headers: Record<string, string> = {};
  if (key) headers.Authorization = 'Bearer ' + key;
  let r: Response;
  const anim = parseAnimationHint((spec.role || '') + ' ' + spec.prompt);
  try {
    const suffix = anim
      ? spriteSheetPromptSuffix(anim.cols, anim.rows)
      : needsTransparency((spec.role || '') + ' ' + spec.name)
        ? spritePromptSuffix()
        : '';
    const fullPrompt = spec.prompt + suffix + (styleBible ? '. Consistent style: ' + styleBible : '');
    r = await fetch(pollinationsImageUrl(fullPrompt), { headers, signal });
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') throw e;
    throw new Error('A képgenerátor nem érhető el (' + (e instanceof Error ? e.message : String(e)) + ')');
  }
  if (!r.ok) {
    throw new Error(
      `A képgenerátor hibát adott (HTTP ${r.status})${r.status === 403 ? ' — kulcs nélkül korlátozhat; adj meg ingyenes Pollinations kulcsot a Beállításokban' : r.status === 429 || r.status === 402 ? ' — kvóta elfogyott, próbáld később vagy kulccsal' : ''}`
    );
  }
  const blob = await r.blob();
  if (!blob.type.startsWith('image/') || blob.size < 1000) {
    throw new Error('A képgenerátor nem képet adott vissza (' + (blob.type || 'ismeretlen típus') + ', ' + blob.size + ' bájt)');
  }
  const data = await blobToDataUrl(blob);
  return {
    id: uid(),
    name: spec.name,
    type: 'image',
    data,
    size: blob.size,
    source: 'Pollinations képgenerátor (flux)',
    licence: 'Generált kép — a szolgáltató feltételei szerint használható; kereskedelmi használat előtt ellenőrizd a Pollinations feltételeit',
    prompt: spec.prompt,
    role: spec.role,
    width: 1024,
    height: 1024,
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
