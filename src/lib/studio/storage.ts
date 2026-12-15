/* Kódstúdió — perzisztencia
 * Sandbox-biztonságos localStorage: iframe-ekben a localStorage hozzáférés
 * SecurityError-t dobhat, ezért MINDEN hívás try-catch-ben fut.
 * A projekteket, kulcsokat és beállításokat itt tároljuk; a kulcsok
 * soha nem kerülnek kódba vagy szerverre. */

import type { Project, Settings } from './types';

export const LS = {
  projects: 'ks_projects',
  active: 'ks_active',
  keys: 'ks_keys',
  seeded: 'ks_seeded',
  settings: 'ks_settings',
  models: 'ks_models', // dinamikusan lekért modelllisták szolgáltatónként
  serverPin: 'ks_server_pin', // szerver-oldali munkamenet-kód (opcionális SESSION_PIN)
};

// Biztonságos tároló — a sandboxos iframe-ekben is működik (try-catch)
export const safeStorage = {
  get(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): boolean {
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  },
  remove(key: string): void {
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* figyelmen kívül hagyjuk */
    }
  },
};

export function loadJSON<T>(key: string, fallback: T): T {
  const raw = safeStorage.get(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJSON(key: string, value: unknown): boolean {
  return safeStorage.set(key, JSON.stringify(value));
}

export function loadKeys(): Record<string, string> {
  return loadJSON<Record<string, string>>(LS.keys, {});
}

export function saveKeys(keys: Record<string, string>): boolean {
  return saveJSON(LS.keys, keys);
}

export function loadSettings(): Settings {
  const s = loadJSON<Partial<Settings>>(LS.settings, {});
  return {
    provider: s.provider || 'pollinations',
    fallback: !!s.fallback,
    autoApply: !!s.autoApply,
    selected: s.selected || {},
    custom: s.custom || {},
    info: s.info || {},
    localType: s.localType || 'lmstudio',
    localUrl: s.localUrl || '',
    genre: s.genre || '',
    platform: s.platform || 'web',
  };
}

export function saveSettings(s: Settings): boolean {
  return saveJSON(LS.settings, s);
}

export function loadProjects(): Project[] {
  return loadJSON<Project[]>(LS.projects, []);
}

export function saveProjects(projects: Project[]): boolean {
  return saveJSON(LS.projects, projects);
}

export function loadActiveId(): string | null {
  return safeStorage.get(LS.active);
}

export function saveActiveId(id: string): void {
  safeStorage.set(LS.active, id);
}

// Élő modelllisták: [azonosító, név, kategória?] — a kategória nélküli
// régi mentések is olvashatók (besorolás ilyenkor azonosítóból történik).
export function loadDynModels(): Record<string, [string, string, string?][]> {
  return loadJSON<Record<string, [string, string, string?][]>>(LS.models, {});
}

export function saveDynModels(m: Record<string, [string, string, string?][]>): void {
  saveJSON(LS.models, m);
}

// Szerver-oldali munkamenet-kód (ha a szerver SESSION_PIN-nel fut).
// Ez NEM titkos kulcs — csak a saját /api/session-ünk felé nyit, a böngészőben él.
export function loadServerPin(): string {
  return safeStorage.get(LS.serverPin) || '';
}

export function saveServerPin(pin: string): void {
  if (pin) safeStorage.set(LS.serverPin, pin);
  else safeStorage.remove(LS.serverPin);
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
