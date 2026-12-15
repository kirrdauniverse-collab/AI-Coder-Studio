/* Kódstúdió egységteszt — 3. kör (minőség) integráció
 * Átlátszó sprite-feldolgozás bekötése, animáció-meta, stílus-validálás,
 * manifest/export körút, képernyőkép-csatorna az előnézetben. */

import { describe, expect, test } from 'bun:test';
import {
  biblePaletteFromStructured,
  needsTransparency,
  parseAnimationHint,
  processGeneratedImage,
  spritePromptSuffix,
  validateAssets,
} from '../../src/lib/studio/asset-edit';
import { assetManifest, assetManifestText } from '../../src/lib/studio/asset-library';
import { buildProjectZip, importZipData } from '../../src/lib/studio/exporters';
import { previewDoc } from '../../src/lib/studio/preview';
import type { Asset, Project } from '../../src/lib/studio/types';

function asset(partial: Partial<Asset> = {}): Asset {
  return {
    id: 'a1',
    name: 'hos.png',
    type: 'image',
    data: 'data:image/png;base64,iVBORw0KGgo=',
    size: 100,
    role: 'főhős sprite',
    source: 'teszt',
    licence: 'CC0',
    ...partial,
  };
}

function proj(assets: Asset[]): Project {
  return {
    id: 'p1', name: 'Mérce játék', created: 0, updated: 0, lang: 'html',
    files: [{ id: 'f1', name: 'index.html', lang: 'html', code: '<html><body><canvas id="c"></canvas><script>console.log(1)</script></body></html>' }],
    activeFileId: 'f1', chat: [], assets, components: [], scenes: [],
    workflow: { steps: [], running: false },
  };
}

describe('átlátszóság-szerepek és prompt', () => {
  test('sprite igen, háttér/textúra nem', () => {
    expect(needsTransparency('főhős sprite')).toBe(true);
    expect(needsTransparency('ellenfél sprite-sheet')).toBe(true);
    expect(needsTransparency('háttér ég')).toBe(false);
    expect(needsTransparency('fal textúra')).toBe(false);
    expect(needsTransparency('padló')).toBe(false);
  });
  test('sprite prompt egyszínű magenta hátteret kér', () => {
    expect(spritePromptSuffix()).toContain('magenta');
    expect(spritePromptSuffix()).toContain('no shadow');
  });
  test('animáció-hint felismerése', () => {
    expect(parseAnimationHint('ellenfél sprite-sheet 4x2 8fps')).toEqual({ cols: 4, rows: 2, frames: 8, fps: 8, loop: true });
    expect(parseAnimationHint('hős animáció 6 képkocka')).toEqual({ cols: 6, rows: 1, frames: 6, fps: 8, loop: true });
    expect(parseAnimationHint('egyszerű háttér')).toBe(null);
  });
  test('feldolgozás böngésző nélkül őszintén eredetit ad', async () => {
    const a = asset();
    const out = await processGeneratedImage(a);
    expect(out.data).toBe(a.data);
  });
});

describe('stílus- és manifest-validálás', () => {
  test('átlátszóság nélküli sprite figyelmeztetést kap', () => {
    const v = validateAssets([asset({ transparent: false })]);
    expect(v.get('a1')?.join(' ')).toContain('átlátszó háttér nélkül');
  });
  test('paletta-eltérés a style bible-től jelződik, egyezés nem', () => {
    const far = validateAssets([asset({ transparent: true, palette: ['#ff00ff', '#00ff00'] })], ['#101828', '#1e3a8a']);
    expect(far.get('a1')?.join(' ')).toContain('Paletta eltér');
    const near = validateAssets([asset({ transparent: true, palette: ['#101828'] })], ['#101828', '#1e3a8a']);
    expect(near.get('a1')).toBeUndefined();
  });
  test('sprite-sheet méret-eltérés jelződik', () => {
    const v = validateAssets([
      asset({ transparent: true, width: 100, height: 64, animation: { cols: 3, rows: 2, frames: 6, fps: 8, loop: true } }),
    ]);
    expect(v.get('a1')?.join(' ')).toContain('nem osztható');
  });
  test('bible paletta kinyerése strukturált lépésből', () => {
    expect(
      biblePaletteFromStructured({ tipus: 'paletta', szinek: [{ nev: 'háttér', hex: '#101828' }, { nev: 'x', hex: 'rossz' }] })
    ).toEqual(['#101828']);
    expect(biblePaletteFromStructured({ tipus: 'terv' })).toEqual([]);
  });
  test('manifest hordozza az átlátszóságot és animációt', () => {
    const a = asset({ transparent: true, animation: { cols: 4, rows: 2, frames: 8, fps: 8, loop: true }, palette: ['#101828'] });
    const m = assetManifest([a])[0];
    expect(m.atlatszo).toBe(true);
    expect(m.animacio?.frames).toBe(8);
    expect(assetManifestText([a])).toContain('sprite-sheet 4×2');
  });
});

describe('export/import körút 3. kör metaadatokkal', () => {
  test('átlátszóság, animáció, paletta visszaér ZIP-ből', async () => {
    const a = asset({
      transparent: true,
      animation: { cols: 4, rows: 2, frames: 8, fps: 10, loop: false },
      palette: ['#101828', '#ef4444'],
      width: 512,
      height: 256,
    });
    const zip = await buildProjectZip(proj([a]));
    const buf = await zip.generateAsync({ type: 'uint8array' });
    const res = await importZipData(buf);
    expect(res).toBeTruthy();
    const back = res!.assets.find((x) => x.name === 'hos.png');
    expect(back?.transparent).toBe(true);
    expect(back?.animation).toEqual({ cols: 4, rows: 2, frames: 8, fps: 10, loop: false });
    expect(back?.palette).toEqual(['#101828', '#ef4444']);
    expect(back?.width).toBe(512);
  });
});

describe('képernyőkép-csatorna az előnézetben', () => {
  test('HTML előnézet tartalmazza a capture figyelőt', () => {
    const doc = previewDoc(proj([]));
    expect(doc).toContain('ks-capture');
    expect(doc).toContain('ks-screenshot');
  });
});
