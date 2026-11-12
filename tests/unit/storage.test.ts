/* Kódstúdió egységteszt — storage (localStorage-burkolat)
 * Futás: bun test
 * A böngésző helyett mock localStorage-t adunk a globális window-hoz,
 * és annak kvóta-/hozzáférési hibáit is szimuláljuk. */

import { test, expect, beforeEach } from 'bun:test';

/* Egyszerű, tesztelhető localStorage-mock */
function mockStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => {
      m.set(k, v);
    },
    removeItem: (k: string) => {
      m.delete(k);
    },
    clear: () => m.clear(),
    _map: m,
  };
}

let store = mockStorage();
let failWrites = false;

beforeEach(() => {
  store = mockStorage();
  failWrites = false;
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.getItem(k),
      setItem: (k: string, v: string) => {
        if (failWrites) throw new DOMException('quota exceeded', 'QuotaExceededError');
        store.setItem(k, v);
      },
      removeItem: (k: string) => store.removeItem(k),
    },
  };
});

test('safeStorage: írás-olvasás-törlés körút', async () => {
  const { safeStorage } = await import('../../src/lib/studio/storage');
  expect(safeStorage.set('ks_x', 'hello')).toBe(true);
  expect(safeStorage.get('ks_x')).toBe('hello');
  safeStorage.remove('ks_x');
  expect(safeStorage.get('ks_x')).toBe(null);
});

test('saveJSON/loadJSON: objektum körút + sérült JSON esetén fallback', async () => {
  const { saveJSON, loadJSON } = await import('../../src/lib/studio/storage');
  saveJSON('ks_p', [{ id: 1, name: 'Demó' }]);
  expect(loadJSON('ks_p', [])).toEqual([{ id: 1, name: 'Demó' }]);
  store.setItem('ks_bad', '{nem json');
  expect(loadJSON('ks_bad', ['fallback'])).toEqual(['fallback']);
});

test('kvóta megtelt: saveJSON false-t ad (a hívó így jelezhet)', async () => {
  const { saveJSON } = await import('../../src/lib/studio/storage');
  failWrites = true;
  expect(saveJSON('ks_p', [1, 2, 3])).toBe(false);
});

test('window nélkül (pl. hibás környezet): null/false, nem dob kivételt', async () => {
  const { safeStorage, loadJSON } = await import('../../src/lib/studio/storage');
  (globalThis as unknown as { window: unknown }).window = undefined;
  expect(safeStorage.get('ks_x')).toBe(null);
  expect(safeStorage.set('ks_x', 'v')).toBe(false);
  expect(loadJSON('ks_x', 'alap')).toBe('alap');
});

test('serverPin: mentés és törlés', async () => {
  const { loadServerPin, saveServerPin } = await import('../../src/lib/studio/storage');
  expect(loadServerPin()).toBe('');
  saveServerPin('1234');
  expect(loadServerPin()).toBe('1234');
  saveServerPin('');
  expect(loadServerPin()).toBe('');
});
