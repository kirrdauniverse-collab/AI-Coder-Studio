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
