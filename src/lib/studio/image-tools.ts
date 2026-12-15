/* Kódstúdió — tiszta kép-eszközök (round 3)
 *
 * Canvas-független pixelműveletek { data, width, height } RGBA képeken,
 * hogy bun alatt DOM nélkül is tesztelhetők legyenek. A böngészős réteg
 * ImageData-t ad át / kap vissza (a PixelImage szerkezetileg kompatibilis
 * az ImageData-val), itt viszont semmilyen DOM API nem szerepel.
 *
 * Fő felhasználás: a generált JPG sprite-oknak nincs alfa csatornájuk,
 * ezért a háttérszínnel kitöltött képekről flood-fill módszerrel
 * távolítjuk el a hátteret, a style bible palettájától való eltérést
 * mérjük, és sprite sheeteket szeletelünk animációhoz.
 */

/** RGBA pixelsor: soronként, képpontonként R,G,B,A bájtok (0–255). */
export interface PixelImage {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

/** RGB szín 0–255 csatornákkal. */
export interface Rgb {
  r: number;
  g: number;
  b: number;
}

/** Egy palettaszín: hex kód és a képben elfoglalt aránya (0–1). */
export interface PaletteColor {
  hex: string;
  ratio: number;
}

export interface RemoveBackgroundOptions {
  /** Ennél kisebb (súlyozott) színeltérésnél a pixel biztosan háttér. Alap: 28. */
  tolerance?: number;
  /**
   * Feather-sáv szélessége a tolerancián túl: az ide eső, a háttérrel
   * összefüggő pixelek részleges alfát kapnak (lágy él). Alap: 18, 0 = kemény él.
   */
  feather?: number;
  /** Kulcsszín; ha nincs megadva, a sarkokból mintavételezzük. */
  keyColor?: Rgb;
}

export interface RemoveBackgroundResult {
  image: PixelImage;
  /** A teljesen átlátszóvá tett pixelek aránya (0–1). */
  removedRatio: number;
  /** A részleges alfát kapott (feather) pixelek aránya (0–1). */
  featheredRatio: number;
  /** A használt kulcsszín. */
  keyColor: Rgb;
}

/** Sprite sheet egy képkockájának téglalapja. */
export interface SpriteFrame {
  x: number;
  y: number;
  w: number;
  h: number;
  index: number;
}

/** Animációs metaadat sprite sheethez. */
export interface SpriteAnimationMeta {
  cols: number;
  rows: number;
  frameCount: number;
  fps: number;
  loop: boolean;
  frameDurationMs: number;
  durationMs: number;
}

/* ---------- alap segédek ---------- */

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function checkImage(img: PixelImage): void {
  if (!img || img.width < 1 || img.height < 1 || img.data.length < img.width * img.height * 4) {
    throw new Error('Érvénytelen PixelImage: a méret és az adat hossza nem egyezik.');
  }
}

/** Üres (vagy egyszínű) kép létrehozása — főleg tesztekhez és előkészítéshez. */
export function createPixelImage(
  width: number,
  height: number,
  fill: { r: number; g: number; b: number; a: number } = { r: 0, g: 0, b: 0, a: 0 },
): PixelImage {
  const w = Math.max(1, Math.floor(width));
  const h = Math.max(1, Math.floor(height));
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    data[i * 4] = fill.r;
    data[i * 4 + 1] = fill.g;
    data[i * 4 + 2] = fill.b;
    data[i * 4 + 3] = fill.a;
  }
  return { data, width: w, height: h };
}

/** Mély másolat (a bemenetet sosem módosítjuk helyben). */
export function cloneImage(img: PixelImage): PixelImage {
  checkImage(img);
  return { data: new Uint8ClampedArray(img.data), width: img.width, height: img.height };
}

/* ---------- szín-segédek ---------- */

/** '#rrggbb' (vagy '#rgb', '#' nélkül is) → RGB; hibás bemenetre null. */
export function hexToRgb(hex: string): Rgb | null {
  if (typeof hex !== 'string') return null;
  let s = hex.trim().toLowerCase();
  if (s.startsWith('#')) s = s.slice(1);
  if (/^[0-9a-f]{3}$/.test(s)) s = s.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/.test(s)) return null;
  return {
    r: parseInt(s.slice(0, 2), 16),
    g: parseInt(s.slice(2, 4), 16),
    b: parseInt(s.slice(4, 6), 16),
  };
}

/** RGB → '#rrggbb' (kisbetűs, csatornák 0–255 közé szorítva). */
export function rgbToHex(c: Rgb): string {
  const p = (v: number) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return `#${p(c.r)}${p(c.g)}${p(c.b)}`;
}

/**
 * Súlyozott színeltérés (emberi érzékenység szerint: G > R > B).
 * Tartománya 0–255: azonos szín 0, fekete–fehér 255.
 */
export function colorDistance(a: Rgb, b: Rgb): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(0.299 * dr * dr + 0.587 * dg * dg + 0.114 * db * db);
}

/* ---------- háttéreltávolítás ---------- */

/**
 * A négy sarok kis foltjának átlaga — ez szokott a generált sprite-ok
 * egyszínű háttere lenni. Az átlátszó pixeleket kihagyjuk; ha minden
 * sarok átlátszó, feketét adunk vissza.
 */
export function sampleCornerColor(img: PixelImage): Rgb {
  checkImage(img);
  const { data, width: w, height: h } = img;
  const patch = clamp(Math.floor(Math.min(w, h) / 10), 1, 8);
  const corners: Array<[number, number]> = [
    [0, 0],
    [w - patch, 0],
    [0, h - patch],
    [w - patch, h - patch],
  ];
  let sr = 0;
  let sg = 0;
  let sb = 0;
  let n = 0;
  for (const [cx, cy] of corners) {
    let cr = 0;
    let cg = 0;
    let cb = 0;
    let cn = 0;
    for (let y = cy; y < cy + patch; y++) {
      for (let x = cx; x < cx + patch; x++) {
        const i = (y * w + x) * 4;
        if (data[i + 3] === 0) continue;
        cr += data[i];
        cg += data[i + 1];
        cb += data[i + 2];
        cn++;
      }
    }
    if (cn > 0) {
      sr += cr / cn;
      sg += cg / cn;
      sb += cb / cn;
      n++;
    }
  }
  if (n === 0) return { r: 0, g: 0, b: 0 };
  return { r: Math.round(sr / n), g: Math.round(sg / n), b: Math.round(sb / n) };
}

/**
 * Háttéreltávolítás flood-fill módszerrel: a kép széléről indulva csak
 * a kulcsszínhez hasonló, a szegéllyel összefüggő területet töröljük.
 * Így a figura belsejében lévő, háttérszínű zárt folt (pl. a kar és a
 * törzs közötti lyuk színe belül) átlátszatlan marad.
 *
 * A tolerancián belüli pixelek alfája 0 lesz; a tolerance és
 * tolerance+feather közötti sávban az alfa lineárisan fut fel 0-ról az
 * eredeti értékre (lágy, JPG-artefaktumokat is elviselő él). A flood
 * a feather-sávon is átterjed, ezért a széles színátmenet is sima lesz,
 * de a toleranciánál távolabbi színű figura belsejébe nem jut be.
 *
 * A bemenetet nem módosítja.
 */
export function removeBackground(img: PixelImage, opts: RemoveBackgroundOptions = {}): RemoveBackgroundResult {
  checkImage(img);
  const { width: w, height: h } = img;
  const tolerance = Math.max(0, opts.tolerance ?? 28);
  const feather = Math.max(0, opts.feather ?? 18);
  const keyColor = opts.keyColor ?? sampleCornerColor(img);
  const limit = tolerance + feather;

  const out = new Uint8ClampedArray(img.data);
  const visited = new Uint8Array(w * h);
  const stack: number[] = [];

  // Egy pixel színeltérése a kulcsszíntől; a teljesen átlátszó pixel
  // eleve háttérnek számít (átjárható), bármi is az RGB-je.
  const distAt = (p: number): number => {
    const i = p * 4;
    if (img.data[i + 3] === 0) return 0;
    const dr = img.data[i] - keyColor.r;
    const dg = img.data[i + 1] - keyColor.g;
    const db = img.data[i + 2] - keyColor.b;
    return Math.sqrt(0.299 * dr * dr + 0.587 * dg * dg + 0.114 * db * db);
  };

  const tryPush = (p: number): void => {
    if (visited[p]) return;
    if (distAt(p) > limit) return;
    visited[p] = 1;
    stack.push(p);
  };

  // Magok: a szegély kulcsszínhez hasonló pixelei (a figurát érintő
  // szegélypixelek nem indulópontok).
  for (let x = 0; x < w; x++) {
    tryPush(x);
    tryPush((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    tryPush(y * w);
    tryPush(y * w + (w - 1));
  }

  let removed = 0;
  let feathered = 0;
  while (stack.length > 0) {
    const p = stack.pop()!;
    const i = p * 4;
    const d = distAt(p);
    const origAlpha = img.data[i + 3];
    if (d <= tolerance || feather === 0) {
      if (origAlpha > 0) removed++;
      out[i + 3] = 0;
    } else {
      // Lágy él: a sáv elején (d ≈ tolerance) majdnem átlátszó,
      // a végén (d ≈ tolerance+feather) majdnem az eredeti alfa.
      const factor = clamp((d - tolerance) / feather, 0, 1);
      const newAlpha = Math.round(origAlpha * factor);
      if (newAlpha < origAlpha) feathered++;
      if (newAlpha === 0 && origAlpha > 0) removed++;
      out[i + 3] = newAlpha;
    }
    const x = p % w;
    const y = (p / w) | 0;
    if (x > 0) tryPush(p - 1);
    if (x < w - 1) tryPush(p + 1);
    if (y > 0) tryPush(p - w);
    if (y < h - 1) tryPush(p + w);
  }

  const total = w * h;
  return {
    image: { data: out, width: w, height: h },
    removedRatio: removed / total,
    featheredRatio: feathered / total,
    keyColor,
  };
}

/** Van-e bármilyen nem teljesen átlátszatlan pixel? */
export function hasTransparency(img: PixelImage): boolean {
  checkImage(img);
  for (let i = 3; i < img.data.length; i += 4) {
    if (img.data[i] < 255) return true;
  }
  return false;
}

/**
 * Alfa-statisztika: transparentRatio = teljesen átlátszó (alfa 0),
 * opaqueRatio = teljesen átlátszatlan (alfa 255) pixelek aránya.
 * A maradék a részlegesen átlátszó (feather) pixelek aránya.
 */
export function alphaStats(img: PixelImage): { transparentRatio: number; opaqueRatio: number } {
  checkImage(img);
  const total = img.width * img.height;
  let transparent = 0;
  let opaque = 0;
  for (let i = 3; i < img.data.length; i += 4) {
    if (img.data[i] === 0) transparent++;
    else if (img.data[i] === 255) opaque++;
  }
  return { transparentRatio: transparent / total, opaqueRatio: opaque / total };
}

/* ---------- geometriai műveletek ---------- */

/**
 * Kivágás a kép határaira szorítva: a képből kilógó rész levágódik.
 * Ha a téglalap egyáltalán nem metszi a képet, 1×1 átlátszó képet ad.
 */
export function cropImage(img: PixelImage, x: number, y: number, w: number, h: number): PixelImage {
  checkImage(img);
  const x0 = clamp(Math.floor(x), 0, img.width);
  const y0 = clamp(Math.floor(y), 0, img.height);
  const x1 = clamp(Math.floor(x) + Math.floor(w), 0, img.width);
  const y1 = clamp(Math.floor(y) + Math.floor(h), 0, img.height);
  const cw = x1 - x0;
  const ch = y1 - y0;
  if (cw < 1 || ch < 1) return createPixelImage(1, 1);
  const data = new Uint8ClampedArray(cw * ch * 4);
  for (let row = 0; row < ch; row++) {
    const src = ((y0 + row) * img.width + x0) * 4;
    data.set(img.data.subarray(src, src + cw * 4), row * cw * 4);
  }
  return { data, width: cw, height: ch };
}

/** Vízszintes tükrözés (bal–jobb csere), pl. ellenkező irányú sprite-hoz. */
export function flipHorizontal(img: PixelImage): PixelImage {
  checkImage(img);
  const { width: w, height: h } = img;
  const data = new Uint8ClampedArray(img.data.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const src = (y * w + (w - 1 - x)) * 4;
      const dst = (y * w + x) * 4;
      data[dst] = img.data[src];
      data[dst + 1] = img.data[src + 1];
      data[dst + 2] = img.data[src + 2];
      data[dst + 3] = img.data[src + 3];
    }
  }
  return { data, width: w, height: h };
}

/**
 * Átméretezés bilineáris interpolációval. Alfa-előszorzott (premultiplied)
 * térben számolunk, hogy az átlátszó pixelek RGB-je ne színezze be az élt
 * (ne legyen világos/sötét udvar a sprite körül).
 */
export function resizeImage(img: PixelImage, width: number, height: number): PixelImage {
  checkImage(img);
  const dw = Math.max(1, Math.floor(width));
  const dh = Math.max(1, Math.floor(height));
  const { width: sw, height: sh, data: src } = img;
  const data = new Uint8ClampedArray(dw * dh * 4);
  for (let dy = 0; dy < dh; dy++) {
    // Pixelközéppontos leképezés, a széleken szorítva.
    const fy = clamp(((dy + 0.5) * sh) / dh - 0.5, 0, sh - 1);
    const y0 = Math.floor(fy);
    const y1 = Math.min(y0 + 1, sh - 1);
    const ty = fy - y0;
    for (let dx = 0; dx < dw; dx++) {
      const fx = clamp(((dx + 0.5) * sw) / dw - 0.5, 0, sw - 1);
      const x0 = Math.floor(fx);
      const x1 = Math.min(x0 + 1, sw - 1);
      const tx = fx - x0;
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      const corners: Array<[number, number, number]> = [
        [x0, y0, (1 - tx) * (1 - ty)],
        [x1, y0, tx * (1 - ty)],
        [x0, y1, (1 - tx) * ty],
        [x1, y1, tx * ty],
      ];
      for (const [cx, cy, weight] of corners) {
        if (weight === 0) continue;
        const i = (cy * sw + cx) * 4;
        const alpha = src[i + 3] / 255;
        r += src[i] * alpha * weight;
        g += src[i + 1] * alpha * weight;
        b += src[i + 2] * alpha * weight;
        a += src[i + 3] * weight;
      }
      const o = (dy * dw + dx) * 4;
      if (a > 0) {
        const un = 255 / a;
        data[o] = r * un;
        data[o + 1] = g * un;
        data[o + 2] = b * un;
      }
      data[o + 3] = a;
    }
  }
  return { data, width: dw, height: dh };
}

/* ---------- paletta és style bible eltérés ---------- */

/**
 * Domináns színek kinyerése: az átlátszatlan (alfa ≥ 128) pixeleket
 * csatornánként 4 bitre kvantáljuk, a közeli csoportokat összevonjuk,
 * és a csoportok tényleges átlagát adjuk vissza arány szerint csökkenő
 * sorrendben. Az átlátszó pixelek nem számítanak. Üres/átlátszó képre [].
 */
export function extractPalette(img: PixelImage, maxColors = 6): PaletteColor[] {
  checkImage(img);
  const limit = Math.max(1, Math.floor(maxColors));
  interface Bucket { r: number; g: number; b: number; weight: number }
  const buckets = new Map<number, Bucket>();
  let totalWeight = 0;
  for (let i = 0; i < img.data.length; i += 4) {
    const alpha = img.data[i + 3];
    if (alpha < 128) continue;
    const weight = alpha / 255;
    const key = ((img.data[i] >> 4) << 8) | ((img.data[i + 1] >> 4) << 4) | (img.data[i + 2] >> 4);
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.r += img.data[i] * weight;
      bucket.g += img.data[i + 1] * weight;
      bucket.b += img.data[i + 2] * weight;
      bucket.weight += weight;
    } else {
      buckets.set(key, {
        r: img.data[i] * weight,
        g: img.data[i + 1] * weight,
        b: img.data[i + 2] * weight,
        weight,
      });
    }
    totalWeight += weight;
  }
  if (totalWeight === 0) return [];

  // A kvantálás szomszédos csoportokra vághatja ugyanazt a színt
  // (JPG-zaj), ezért a közeli átlagokat összevonjuk.
  const sorted = [...buckets.values()]
    .map((b) => ({ r: b.r / b.weight, g: b.g / b.weight, b: b.b / b.weight, weight: b.weight }))
    .sort((a, b) => b.weight - a.weight);
  const clusters: Bucket[] = [];
  for (const c of sorted) {
    const near = clusters.find((k) => colorDistance(k, c) < 28);
    if (near) {
      const wSum = near.weight + c.weight;
      near.r = (near.r * near.weight + c.r * c.weight) / wSum;
      near.g = (near.g * near.weight + c.g * c.weight) / wSum;
      near.b = (near.b * near.weight + c.b * c.weight) / wSum;
      near.weight = wSum;
    } else {
      clusters.push({ ...c });
    }
  }
  return clusters
    .sort((a, b) => b.weight - a.weight)
    .slice(0, limit)
    .map((c) => ({ hex: rgbToHex(c), ratio: c.weight / totalWeight }));
}

/**
 * Mennyire tér el egy asset palettája a style bible palettájától?
 * Minden asset-színhez a legközelebbi bible-szín távolságát vesszük,
 * aránnyal súlyozva átlagoljuk és 0–1-re normáljuk (0 = tökéletes
 * egyezés, 1 = maximálisan távoli színek). A worst a legrosszabbul
 * illeszkedő asset-szín a legközelebbi bible-színnel és a nyers
 * (0–255) távolsággal. Üres palettára a pontszám 1 (nem ellenőrizhető).
 */
export function paletteDrift(
  assetPalette: Array<PaletteColor | string>,
  biblePaletteHex: string[],
): { score: number; worst?: { hex: string; nearest: string; distance: number } } {
  const bible = biblePaletteHex
    .map((hex) => ({ hex, rgb: hexToRgb(hex) }))
    .filter((c): c is { hex: string; rgb: Rgb } => c.rgb !== null);
  const asset = assetPalette
    .map((c) => {
      const hex = typeof c === 'string' ? c : c.hex;
      const ratio = typeof c === 'string' ? 1 : Math.max(0, c.ratio);
      return { hex, rgb: hexToRgb(hex), ratio };
    })
    .filter((c): c is { hex: string; rgb: Rgb; ratio: number } => c.rgb !== null);
  if (bible.length === 0 || asset.length === 0) return { score: 1 };

  const ratioSum = asset.reduce((s, c) => s + c.ratio, 0);
  let weighted = 0;
  let worst: { hex: string; nearest: string; distance: number } | undefined;
  for (const c of asset) {
    let nearest = bible[0];
    let best = Infinity;
    for (const b of bible) {
      const d = colorDistance(c.rgb, b.rgb);
      if (d < best) {
        best = d;
        nearest = b;
      }
    }
    const weight = ratioSum > 0 ? c.ratio / ratioSum : 1 / asset.length;
    weighted += weight * best;
    if (!worst || best > worst.distance) {
      worst = { hex: c.hex, nearest: nearest.hex, distance: best };
    }
  }
  return { score: clamp(weighted / 255, 0, 1), worst };
}

/* ---------- sprite sheet és animáció ---------- */

/**
 * Sprite sheet felszeletelése cols×rows rácsra, sorfolytonos indexekkel.
 * A maradék (nem osztható) képpontsorok/oszlopok kimaradnak.
 */
export function sliceSpriteSheet(width: number, height: number, cols: number, rows: number): SpriteFrame[] {
  const c = Math.max(1, Math.floor(cols));
  const r = Math.max(1, Math.floor(rows));
  const fw = Math.floor(width / c);
  const fh = Math.floor(height / r);
  const frames: SpriteFrame[] = [];
  for (let row = 0; row < r; row++) {
    for (let col = 0; col < c; col++) {
      frames.push({ x: col * fw, y: row * fh, w: fw, h: fh, index: row * c + col });
    }
  }
  return frames;
}

/**
 * Rács kitalálása sprite sheethez. Ha megadunk képkocka-méretet, abból
 * számolunk (egy méret = négyzetes kocka). Méret nélkül a szokásos
 * kockaméreteket próbáljuk: a legnagyobb olyat, ami mindkét oldalt
 * osztja — ez heurisztika, a valódi rácsot a generáló lépés tudja.
 */
export function inferGrid(
  width: number,
  height: number,
  frameW?: number,
  frameH?: number,
): { cols: number; rows: number; frameWidth: number; frameHeight: number } {
  let fw = frameW;
  let fh = frameH;
  if (fw !== undefined && fh === undefined) fh = fw;
  if (fh !== undefined && fw === undefined) fw = fh;
  if (fw === undefined || fh === undefined) {
    const common = [256, 192, 128, 96, 64, 48, 32];
    const guess = common.find((s) => width % s === 0 && height % s === 0);
    fw = guess ?? width;
    fh = guess ?? height;
  }
  const frameWidth = Math.max(1, Math.floor(fw));
  const frameHeight = Math.max(1, Math.floor(fh));
  return {
    cols: Math.max(1, Math.floor(width / frameWidth)),
    rows: Math.max(1, Math.floor(height / frameHeight)),
    frameWidth,
    frameHeight,
  };
}

/**
 * Animációs metaadat ellenőrzött értékekkel: cols/rows legalább 1,
 * fps 1–60 közé szorítva (alap 12), loop alapból igaz.
 */
export function animationMeta(cols: number, rows: number, fps = 12, loop = true): SpriteAnimationMeta {
  const c = Math.max(1, Math.floor(cols) || 1);
  const r = Math.max(1, Math.floor(rows) || 1);
  const f = clamp(Number.isFinite(fps) && fps > 0 ? fps : 12, 1, 60);
  const frameCount = c * r;
  const frameDurationMs = 1000 / f;
  return {
    cols: c,
    rows: r,
    frameCount,
    fps: f,
    loop: Boolean(loop),
    frameDurationMs,
    durationMs: frameDurationMs * frameCount,
  };
}

/**
 * Melyik képkocka látszik tMs időpontban? Loopnál körbefordul,
 * loop nélkül az utolsó kockán megáll. Negatív idő a 0. kocka.
 */
export function frameAtTime(meta: SpriteAnimationMeta, tMs: number): number {
  const frameCount = Math.max(1, meta.frameCount || meta.cols * meta.rows || 1);
  const fps = clamp(Number.isFinite(meta.fps) && meta.fps > 0 ? meta.fps : 12, 1, 60);
  const idx = Math.floor(Math.max(0, tMs) / (1000 / fps));
  return meta.loop ? idx % frameCount : Math.min(idx, frameCount - 1);
}

/**
 * Kész JS kódrészlet generált játékokba: betölti az assets/<név> sprite
 * sheetet, és draw(ctx, x, y, t[, w, h]) hívással az időponthoz tartozó
 * képkockát rajzolja. A változó neve az asset nevéből képződik
 * (pl. "hos.png" → hosAnim). DOM nélkül (tesztben) sem dob hibát.
 */
export function spriteAnimationHelperCode(assetName: string, meta: SpriteAnimationMeta): string {
  const src = assetName.startsWith('assets/') ? assetName : `assets/${assetName}`;
  const base = assetName.split('/').pop()!.replace(/\.[^.]*$/, '');
  let ident = base
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, ch: string) => ch.toUpperCase())
    .replace(/[^a-zA-Z0-9]/g, '');
  if (!ident || /^[0-9]/.test(ident)) ident = `sprite${ident}`;
  const varName = `${ident}Anim`;
  return [
    `// Sprite animáció: ${src} (${meta.cols}x${meta.rows} rács, ${meta.frameCount} képkocka, ${meta.fps} fps${meta.loop ? ', loop' : ''})`,
    `// Használat: ${varName}.draw(ctx, x, y, performance.now());  // opcionális w, h mérettel is`,
    `const ${varName} = (() => {`,
    `  const img = typeof Image !== 'undefined' ? new Image() : null;`,
    `  if (img) img.src = ${JSON.stringify(src)};`,
    `  const COLS = ${meta.cols}, ROWS = ${meta.rows}, FRAMES = ${meta.frameCount};`,
    `  const FPS = ${meta.fps}, LOOP = ${meta.loop ? 'true' : 'false'};`,
    `  function frameAt(t) {`,
    `    const idx = Math.floor(Math.max(0, t) / (1000 / FPS));`,
    `    return LOOP ? idx % FRAMES : Math.min(idx, FRAMES - 1);`,
    `  }`,
    `  function draw(ctx, x, y, t, w, h) {`,
    `    if (!img || !img.complete || !img.naturalWidth) return;`,
    `    const i = frameAt(t);`,
    `    const fw = img.naturalWidth / COLS, fh = img.naturalHeight / ROWS;`,
    `    ctx.drawImage(img, (i % COLS) * fw, Math.floor(i / COLS) * fh, fw, fh, x, y, w || fw, h || fh);`,
    `  }`,
    `  return { img, draw, frameAt, frameCount: FRAMES };`,
    `})();`,
  ].join('\n');
}
