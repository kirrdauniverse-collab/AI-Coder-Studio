/* Kódstúdió — asszet-tárolás IndexedDB-ben (2. kör, 4. tétel)
 * Korábban az asszetek dataURL-ként a projektekkel együtt a localStorage-ban
 * éltek (~5 MB kvóta): egy-két nagyobb kép megtöltötte, és onnantól semmi
 * nem mentődött. Most az asszet-adat IndexedDB-be kerül (sokkal nagyobb
 * kvóta), a localStorage-ban csak az asszet-metaadatok maradnak.
 *
 * Migráció: betöltéskor a régi, localStorage-ban lévő asszet-adatokat
 * átírjuk IndexedDB-be; a következő mentés már adat nélkül írja a
 * projekteket. Ha az IndexedDB nem elérhető (régi böngésző/sandbox),
 * visszaesünk a régi viselkedésre (adat a localStorage-ban marad) —
 * adatvesztés helyett inkább kvótakockázat, őszintén jelezve a naplóban.
 *
 * A kulcsok (API-kulcsok) továbbra is localStorage-ban vannak, változatlanul;
 * ez a modul csak asszet-adatot kezel. */

import type { Asset, Project } from './types';

const DB_NAME = 'kodstudio-assets';
const STORE = 'assets';

export function assetDbAvailable(): boolean {
  return idbAvailable();
}

function idbAvailable(): boolean {
  try {
    return typeof indexedDB !== 'undefined' && !!indexedDB;
  } catch {
    return false;
  }
}

let dbPromise: Promise<IDBDatabase> | null = null;
function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((res, rej) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
      };
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej(req.error || new Error('IndexedDB hiba'));
    });
  }
  return dbPromise;
}

function tx<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((res, rej) => {
        const t = db.transaction(STORE, mode);
        const req = fn(t.objectStore(STORE));
        req.onsuccess = () => res(req.result);
        req.onerror = () => rej(req.error || new Error('IndexedDB műveleti hiba'));
      })
  );
}

const keyOf = (projectId: string, assetId: string) => projectId + ':' + assetId;

/** Projektek szétválasztása mentéshez: metaadatok localStorage-ba,
 *  asszet-adat IndexedDB-be. Tiszta függvény (tesztelhető). */
export function splitProjectsForStorage(projects: Project[]): {
  stripped: Project[];
  assetData: { key: string; data: string }[];
} {
  const assetData: { key: string; data: string }[] = [];
  const stripped = projects.map((p) => ({
    ...p,
    assets: (p.assets || []).map((a) => {
      if (a.data) assetData.push({ key: keyOf(p.id, a.id), data: a.data });
      return { ...a, data: '' };
    }),
  }));
  return { stripped, assetData };
}

/** Asszet-adatok visszaillesztése a projektekbe betöltéskor. Tiszta függvény. */
export function mergeAssetData(projects: Project[], dataByKey: Map<string, string>): Project[] {
  return projects.map((p) => ({
    ...p,
    assets: (p.assets || []).map((a) => (a.data ? a : { ...a, data: dataByKey.get(keyOf(p.id, a.id)) || '' })),
  }));
}

let writeQueue: Promise<void> = Promise.resolve();

/** Asszet-adatok kiírása IndexedDB-be (sorba állítva, nem blokkolja a UI-t).
 *  Visszaadja, sikerült-e ütemezni; hiba esetén a hívó dönthet. */
export function persistAssetData(projects: Project[]): Promise<boolean> {
  if (!idbAvailable()) return Promise.resolve(false);
  const { assetData } = splitProjectsForStorage(projects);
  writeQueue = writeQueue.then(async () => {
    const db = await openDb();
    await new Promise<void>((res, rej) => {
      const t = db.transaction(STORE, 'readwrite');
      const store = t.objectStore(STORE);
      for (const { key, data } of assetData) store.put(data, key);
      t.oncomplete = () => res();
      t.onerror = () => rej(t.error || new Error('IndexedDB írási hiba'));
    });
  });
  return writeQueue.then(
    () => true,
    () => false
  );
}

/** Asszet-adatok betöltése és visszaillesztése. Régi (localStorage-os)
 *  adatokat migrál: ami már a projektben van, azt kiírja IndexedDB-be. */
export async function hydrateAssetData(projects: Project[]): Promise<Project[]> {
  if (!idbAvailable()) return projects;
  try {
    // migráció: régi formátumú (adatot tartalmazó) asszetek átírása
    const hasInline = projects.some((p) => (p.assets || []).some((a) => a.data));
    if (hasInline) await persistAssetData(projects);
    const keys: string[] = [];
    for (const p of projects) for (const a of p.assets || []) if (!a.data) keys.push(keyOf(p.id, a.id));
    if (!keys.length) return projects;
    const dataByKey = new Map<string, string>();
    await Promise.all(
      keys.map(async (k) => {
        const v = await tx<string | undefined>('readonly', (s) => s.get(k) as IDBRequest<string | undefined>);
        if (typeof v === 'string' && v) dataByKey.set(k, v);
      })
    );
    return mergeAssetData(projects, dataByKey);
  } catch {
    return projects; // IndexedDB-hiba: a metaadatok megmaradnak, adat nélkül
  }
}

export async function deleteAssetData(projectId: string, assetId: string): Promise<void> {
  if (!idbAvailable()) return;
  try {
    await tx('readwrite', (s) => s.delete(keyOf(projectId, assetId)));
  } catch {
    /* törlési hiba nem kritikus */
  }
}

export async function deleteProjectAssetData(project: Project): Promise<void> {
  if (!idbAvailable()) return;
  try {
    const db = await openDb();
    await new Promise<void>((res) => {
      const t = db.transaction(STORE, 'readwrite');
      const store = t.objectStore(STORE);
      for (const a of project.assets || []) store.delete(keyOf(project.id, a.id));
      t.oncomplete = () => res();
      t.onerror = () => res();
    });
  } catch {
    /* nem kritikus */
  }
}

/** Asszet-metaadat forrás/licenc alapértékekkel (régi asszetekhez). */
export function withAssetDefaults(a: Asset): Asset {
  return {
    ...a,
    source: a.source || 'feltöltött fájl',
    licence: a.licence || 'nem rögzített — kereskedelmi használat előtt tisztázd a jogot',
  };
}
