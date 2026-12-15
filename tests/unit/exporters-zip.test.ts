/* Kódstúdió egységteszt — ZIP-import (az exportZip párja)
 * Futás: bun test
 * Memóriában készítünk egy Kódstúdió-formátumú ZIP-et, majd visszatöltjük. */

import { test, expect } from 'bun:test';
import JSZip from 'jszip';
import { importZipData, slugify, extOf, mimeOf } from '../../src/lib/studio/exporters';

test('Kódstúdió-export körút: fájlok + meta (komponensek, jelenetek) visszatöltése', async () => {
  const zip = new JSZip();
  zip.file('index.html', '<!doctype html><h1>Teszt app</h1>');
  zip.file('stilus.css', 'body{background:#000}');
  zip.file('kodstudio-meta.json', JSON.stringify({
    nev: 'Teszt projekt',
    nyelv: 'html',
    komponensek: [{ nev: 'Gomb', kod: '<button>Gomb</button>' }],
    jelenetek: [{ nev: 'Menü', tipus: 'ui', adat: { cim: 'Menü' } }],
  }));
  const buf = await zip.generateAsync({ type: 'uint8array' });

  const res = await importZipData(buf);
  expect(res).toBeTruthy();
  expect(res!.name).toBe('Teszt projekt');
  expect(res!.lang).toBe('html');
  expect(res!.files.map((f) => f.name).sort()).toEqual(['index.html', 'stilus.css']);
  expect(res!.files.find((f) => f.name === 'stilus.css')!.lang).toBe('css');
  expect(res!.components).toHaveLength(1);
  expect(res!.components[0].name).toBe('Gomb');
  expect(res!.scenes).toHaveLength(1);
  expect(res!.scenes[0].template).toBe('ui');
});

test('sima ZIP (meta nélkül): első html alapján nyelv + név', async () => {
  const zip = new JSZip();
  zip.file('alma.html', '<b>szia</b>');
  zip.file('olvassel.txt', 'leírás');
  const buf = await zip.generateAsync({ type: 'uint8array' });
  const res = await importZipData(buf);
  expect(res).toBeTruthy();
  expect(res!.name).toBe('alma');
  expect(res!.lang).toBe('html');
  expect(res!.files).toHaveLength(2);
});

test('bináris-only ZIP → null (nincs importálható fájl)', async () => {
  const zip = new JSZip();
  zip.file('kep.png', Uint8Array.from([137, 80, 78, 71]));
  zip.file('adat.bin', Uint8Array.from([1, 2, 3]));
  const buf = await zip.generateAsync({ type: 'uint8array' });
  const res = await importZipData(buf);
  expect(res).toBe(null);
});

test('rejtett/__MACOSX fájlok kihagyása', async () => {
  const zip = new JSZip();
  zip.file('.DS_Store', 'junk');
  zip.file('__MACOSX/alma.html', 'junk');
  zip.file('jo.html', '<i>ok</i>');
  const buf = await zip.generateAsync({ type: 'uint8array' });
  const res = await importZipData(buf);
  expect(res!.files.map((f) => f.name)).toEqual(['jo.html']);
});

test('slugify: ékezetek és veszélyes karakterek tisztítása', () => {
  expect(slugify('Űrhajós Játék v2!')).toBe('urhajos_Jatek_v2');
  expect(slugify('Köröző öt űrhajós')).toBe('Korozo_ot_urhajos');
  expect(slugify('')).toBe('projekt');
});

test('extOf/mimeOf', () => {
  expect(extOf({ lang: 'html', name: 'a.b.html' })).toBe('html');
  expect(extOf({ lang: 'python', name: 'fajl' })).toBe('py');
  expect(mimeOf('css')).toBe('text/css');
  expect(mimeOf('ismeretlen')).toBe('text/plain');
});

import { buildProjectZip, assetLimitError, MAX_ASSET_BYTES } from '../../src/lib/studio/exporters';
import type { Project } from '../../src/lib/studio/types';

test('ZIP körút asszetekkel: kép és hang exportból importba visszaér', async () => {
  const pngB64 = Buffer.from([137, 80, 78, 71, 1, 2, 3]).toString('base64');
  const mp3B64 = Buffer.from([73, 68, 51, 4, 5, 6]).toString('base64');
  const p = {
    id: 'p1', name: 'Asszetes', created: 0, updated: 0, lang: 'html',
    files: [{ id: 'f1', name: 'index.html', lang: 'html', code: '<h1>x</h1>' }],
    activeFileId: 'f1', chat: [], components: [], scenes: [],
    workflow: { steps: [], running: false },
    assets: [
      { id: 'a1', name: 'kep.png', type: 'image', data: 'data:image/png;base64,' + pngB64, size: 7 },
      { id: 'a2', name: 'hang.mp3', type: 'audio', data: 'data:audio/mpeg;base64,' + mp3B64, size: 6 },
      { id: 'a3', name: 'adat.json', type: 'json', data: '{"szint":3}', size: 10 },
    ],
  } as unknown as Project;
  const zip = await buildProjectZip(p);
  expect(zip.file('assets/kep.png')).toBeTruthy();
  expect(zip.file('assets/hang.mp3')).toBeTruthy();
  const buf = await zip.generateAsync({ type: 'uint8array' });
  const res = await importZipData(buf);
  expect(res).toBeTruthy();
  expect(res!.assets).toHaveLength(3);
  const kep = res!.assets.find((a) => a.name === 'kep.png')!;
  expect(kep.type).toBe('image');
  expect(kep.data).toBe('data:image/png;base64,' + pngB64);
  const hang = res!.assets.find((a) => a.name === 'hang.mp3')!;
  expect(hang.type).toBe('audio');
  expect(hang.data).toContain(mp3B64);
  const adat = res!.assets.find((a) => a.name === 'adat.json')!;
  expect(adat.data).toBe('{"szint":3}');
  // asszetek nem keverednek a kód-fájlok közé:
  expect(res!.files.map((f) => f.name)).toEqual(['index.html']);
});

test('assetLimitError: egyedi és összesített korlát', () => {
  expect(assetLimitError([], 1000)).toBe(null);
  expect(assetLimitError([], MAX_ASSET_BYTES + 1)).toContain('túl nagy');
  const many = [
    { id: 'a', name: 'a.png', type: 'image' as const, data: '', size: 7 * 1024 * 1024 },
    { id: 'b', name: 'b.png', type: 'image' as const, data: '', size: 7 * 1024 * 1024 },
  ];
  expect(assetLimitError(many, 3 * 1024 * 1024)).toContain('megtöltenék');
});
