/* Kódstúdió — asszet-szerkesztés és stílus-ellenőrzés (3. kör)
 * A generált JPG sprite-nak nincs alfa-csatornája: háttér nélkül viszont
 * nem lehet DOOM/Mario-szintű játékot építeni. Itt a böngészős (canvas)
 * réteg él: kép betöltése pixelként, háttér-eltávolítás (image-tools
 * flood-fill), vágás/tükrözés/méretezés, paletta-kinyerés és a style
 * bible elleni eltérés-jelzés. A pixelműveletek magja tiszta függvény
 * (image-tools.ts), itt csak a DOM/canvas áthidalás van. */

import {
  alphaStats,
  cropImage,
  extractPalette,
  flipHorizontal,
  paletteDrift,
  removeBackground,
  resizeImage,
  type PixelImage,
} from './image-tools';
import type { Asset, SpriteAnimationMeta } from './types';

/** Szerep alapján kell-e átlátszó háttér? Sprite/objektum igen,
 *  háttér/fal/padló/textúra nem — ott a háttér maga a kép. */
export function needsTransparency(roleOrName: string): boolean {
  const s = (roleOrName || '').toLowerCase();
  if (/h[aá]tt[eé]r|background|fal|wall|padl[oó]|floor|text[uú]r|texture|[eé]gbolt|sky|talaj|ground|csempe|tile/.test(s)) return false;
  return /sprite|h[oő]s|hero|ellenf[eé]l|enemy|monster|sz[oö]rny|t[aá]rgy|object|item|fegyver|weapon|gun|[eé]rme|coin|sz[ií]v|heart|csillag|star|karakter|character|player|j[aá]t[eé]kos|boss|npc|pickup|power/.test(s);
}

/** Képprompt-kiegészítés sprite-hoz: egyszínű, lapos háttér, hogy a
 *  háttér-eltávolítás (chroma-key) megbízhatóan működjön. */
export function spritePromptSuffix(): string {
  return ', isolated single subject centered, full body visible, on a solid flat uniform pure magenta background (#FF00FF) filling the entire background, the background must be plain magenta color only, no shadow, no ground, no scenery, no text, game sprite';
}

export function spriteSheetPromptSuffix(cols: number, rows: number): string {
  return `, sprite sheet animation grid ${cols} columns by ${rows} rows, same character in every frame, consistent size and style, solid flat pure magenta background (#FF00FF), no text, no borders between frames`;
}

/** Sprite-sheet méret/animáció felismerése szerepből vagy promptból:
 *  „sprite-sheet 4x2 8fps”, „animáció 6 képkocka” stb. */
export function parseAnimationHint(text: string): SpriteAnimationMeta | null {
  const s = (text || '').toLowerCase();
  const grid = /(\d+)\s*[x×]\s*(\d+)/.exec(s);
  const fpsM = /(\d+)\s*fps/.exec(s);
  if (grid && /sheet|anim|sprite|k[eé]pkocka|frame/.test(s)) {
    const cols = Math.min(12, Math.max(1, Number(grid[1])));
    const rows = Math.min(12, Math.max(1, Number(grid[2])));
    return { cols, rows, frames: cols * rows, fps: fpsM ? Math.min(60, Math.max(1, Number(fpsM[1]))) : 8, loop: !/egyszer|once|no.?loop/.test(s) };
  }
  const framesM = /(\d+)\s*(?:k[eé]pkocka|frame)/.exec(s);
  if (framesM && /anim|sprite/.test(s)) {
    const frames = Math.min(24, Math.max(2, Number(framesM[1])));
    return { cols: frames, rows: 1, frames, fps: fpsM ? Number(fpsM[1]) : 8, loop: true };
  }
  return null;
}

function loadImageEl(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('A kép nem tölthető be szerkesztéshez'));
    img.src = dataUrl;
  });
}

export async function loadPixelImage(dataUrl: string): Promise<PixelImage> {
  if (typeof document === 'undefined') throw new Error('Képszerkesztés csak böngészőben érhető el');
  const img = await loadImageEl(dataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || img.width;
  canvas.height = img.naturalHeight || img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D nem érhető el');
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return { data: d.data, width: canvas.width, height: canvas.height };
}

export function pixelImageToPngDataUrl(img: PixelImage): string {
  if (typeof document === 'undefined') throw new Error('Képszerkesztés csak böngészőben érhető el');
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D nem érhető el');
  ctx.putImageData(new ImageData(new Uint8ClampedArray(img.data), img.width, img.height), 0, 0);
  return canvas.toDataURL('image/png');
}

function dataUrlBytes(dataUrl: string): number {
  const i = dataUrl.indexOf(',');
  return i < 0 ? dataUrl.length : Math.floor(((dataUrl.length - i - 1) * 3) / 4);
}

function withPixels(asset: Asset, img: PixelImage, extra: Partial<Asset>): Asset {
  const data = pixelImageToPngDataUrl(img);
  const palette = extractPalette(img, 6).map((c) => c.hex);
  return {
    ...asset,
    ...extra,
    name: asset.name.replace(/\.(jpe?g|webp|bmp)$/i, '.png'),
    data,
    size: dataUrlBytes(data),
    width: img.width,
    height: img.height,
    palette,
  };
}

/** Generált sprite feldolgozása: háttér-eltávolítás + paletta + méret.
 *  Háttér/textúra szerepnél csak paletta/méret rögzül, a kép marad.
 *  Böngészőn kívül (teszt) az eredeti asszet tér vissza jelzéssel. */
export async function processGeneratedImage(asset: Asset): Promise<Asset> {
  if (asset.type !== 'image' || typeof document === 'undefined') return asset;
  try {
    const px = await loadPixelImage(asset.data);
    const palette = extractPalette(px, 6).map((c) => c.hex);
    const anim = asset.animation || parseAnimationHint((asset.role || '') + ' ' + (asset.prompt || '')) || undefined;
    if (!needsTransparency((asset.role || '') + ' ' + asset.name)) {
      return { ...asset, width: px.width, height: px.height, palette, animation: anim, transparent: alphaStats(px).transparentRatio > 0.01 };
    }
    const { image, removedRatio } = removeBackground(px, { tolerance: 42, feather: 36 });
    const stats = alphaStats(image);
    const out = withPixels(asset, image, {
      transparent: stats.transparentRatio > 0.01,
      animation: anim,
      styleWarnings:
        removedRatio < 0.02
          ? ['Háttér-eltávolítás alig talált egyszínű hátteret — a sprite háttere megmaradhatott. Próbáld újra a 🎨 szerkesztőben, vagy generáld újra egyszínű háttérrel.']
          : undefined,
    });
    return out;
  } catch {
    return { ...asset, styleWarnings: ['A kép feldolgozása (háttér/paletta) nem sikerült, az eredeti kép maradt.'] };
  }
}

export type AssetEditOp = 'remove-bg' | 'flip' | 'crop-center' | 'resize-half' | 'resize-256';

/** Kézi asszet-szerkesztés az Asszetek fülről. Az eredmény új PNG
 *  asszet-adat; a hívó menti (IndexedDB) a store-on keresztül. */
export async function editAssetImage(asset: Asset, op: AssetEditOp): Promise<Asset> {
  const px = await loadPixelImage(asset.data);
  switch (op) {
    case 'remove-bg': {
      const { image, removedRatio } = removeBackground(px, { tolerance: 42, feather: 36 });
      return withPixels(asset, image, {
        transparent: alphaStats(image).transparentRatio > 0.01,
        styleWarnings: removedRatio < 0.02 ? ['Alig volt eltávolítható egyszínű háttér.'] : undefined,
      });
    }
    case 'flip':
      return withPixels(asset, flipHorizontal(px), { transparent: asset.transparent });
    case 'crop-center': {
      const w = Math.floor(px.width * 0.8);
      const h = Math.floor(px.height * 0.8);
      return withPixels(asset, cropImage(px, Math.floor((px.width - w) / 2), Math.floor((px.height - h) / 2), w, h), {
        transparent: asset.transparent,
      });
    }
    case 'resize-half':
      return withPixels(asset, resizeImage(px, Math.max(1, Math.floor(px.width / 2)), Math.max(1, Math.floor(px.height / 2))), {
        transparent: asset.transparent,
      });
    case 'resize-256': {
      const scale = 256 / Math.max(px.width, px.height);
      return withPixels(asset, resizeImage(px, Math.max(1, Math.round(px.width * scale)), Math.max(1, Math.round(px.height * scale))), {
        transparent: asset.transparent,
      });
    }
  }
}

/** Manifest-/stílus-validálás: hiányzó szerep, átlátszóság nélküli sprite,
 *  animációs méret-eltérés, paletta-eltérés a style bible-hez képest.
 *  Figyelmeztetéseket ad vissza asszetenként (nem blokkol). */
export function validateAssets(assets: Asset[], biblePalette: string[] = []): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const a of assets) {
    const warns: string[] = [];
    if (a.type === 'image') {
      if (!a.role) warns.push('Nincs szerep rögzítve — a kód nehezebben hivatkozik rá.');
      if (needsTransparency((a.role || '') + ' ' + a.name) && a.transparent === false) {
        warns.push('Sprite átlátszó háttér nélkül — távolítsd el a hátteret (🎨), különben téglalapként jelenik meg a játékban.');
      }
      if (a.animation && a.width && a.height) {
        if (a.width % a.animation.cols !== 0 || a.height % a.animation.rows !== 0) {
          warns.push(`Sprite-sheet méret (${a.width}×${a.height}) nem osztható a ${a.animation.cols}×${a.animation.rows} ráccsal — a képkockák elcsúszhatnak.`);
        }
      }
      if (biblePalette.length && a.palette?.length) {
        const drift = paletteDrift(
          a.palette.map((hex) => ({ hex, ratio: 1 / a.palette!.length })),
          biblePalette
        );
        if (drift.score > 0.45) {
          warns.push(
            `Paletta eltér a style bible-től (eltérés: ${Math.round(drift.score * 100)}%) — fontold meg az újragenerálást egységes stílusprompttal.`
          );
        }
      }
    }
    if (warns.length) out.set(a.id, warns);
  }
  return out;
}

/** Style bible paletta-hexek kinyerése strukturált paletta-lépésből. */
export function biblePaletteFromStructured(structured: unknown): string[] {
  const d = structured as { tipus?: string; szinek?: { hex?: string }[] } | null;
  if (!d || d.tipus !== 'paletta' || !Array.isArray(d.szinek)) return [];
  return d.szinek.map((s) => s.hex || '').filter((h) => /^#[0-9a-f]{3,8}$/i.test(h));
}
