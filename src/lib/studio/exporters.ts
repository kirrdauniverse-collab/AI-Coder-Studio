/* Kódstúdió — export és mentés
 * ZIP-export (többfájlos projekt), egyfájlos letöltés, munkamenet-mentés
 * a szerverre (/api/session — biztonsági mentés a localStorage mellett). */

import JSZip from 'jszip';
import { LANGS } from './constants';
import type { Project } from './types';

export function downloadBlob(blob: Blob, name: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

export function downloadText(text: string, name: string, mime = 'text/plain'): void {
  downloadBlob(new Blob([text], { type: mime + ';charset=utf-8' }), name);
}

const MIME: Record<string, string> = {
  html: 'text/html',
  css: 'text/css',
  js: 'text/javascript',
  jsx: 'text/javascript',
  ts: 'text/typescript',
  tsx: 'text/typescript',
  py: 'text/x-python',
  txt: 'text/plain',
  json: 'application/json',
};

export function extOf(f: { lang: string; name: string }): string {
  const dot = f.name.lastIndexOf('.');
  if (dot > 0) return f.name.slice(dot + 1);
  return LANGS[f.lang as keyof typeof LANGS]?.ext || 'txt';
}

export function mimeOf(ext: string): string {
  return MIME[ext] || 'text/plain';
}

// A projekt fájlböneve: ékezetek/egyéb karakterek eltávolítása
export function slugify(name: string): string {
  return (
    name
      .replace(/[áäàâ]/gi, 'a')
      .replace(/[éëèê]/gi, 'e')
      .replace(/[íïìî]/gi, 'i')
      .replace(/[óöõòô]/gi, 'o')
      .replace(/[úüûù]/gi, 'u')
      .replace(/[^a-z0-9-_]+/gi, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40) || 'projekt'
  );
}

export async function exportZip(p: Project): Promise<void> {
  const zip = new JSZip();
  const base = slugify(p.name);
  for (const f of p.files) {
    const ext = extOf(f);
    const fname = f.name.includes('.') ? f.name : `${f.name}.${ext}`;
    zip.file(fname, f.code);
  }
  // Metaadatok: jelenetek, komponensek (a workflow-eredmények nagyok, azok a chatben maradnak)
  const meta = {
    nev: p.name,
    letrehozva: new Date(p.created).toISOString(),
    frissitve: new Date(p.updated).toISOString(),
    nyelv: p.lang,
    komponensek: p.components.map((c) => ({ nev: c.name, kod: c.code })),
    jelenetek: p.scenes.map((s) => ({ nev: s.name, tipus: s.template, adat: s.data })),
  };
  zip.file('kodstudio-meta.json', JSON.stringify(meta, null, 2));

  const blob = await zip.generateAsync({ type: 'blob' });
  downloadBlob(blob, `${base}.zip`);
}

// Munkamenet-mentés a szerverre (biztonsági másolat a localStorage mellett)
export interface SessionResult {
  ok: boolean;
  savedAt?: string;
  error?: string;
}

export async function saveSessionToServer(payload: {
  projects: Project[];
  activeId: string;
  settings: SettingsLike;
}): Promise<SessionResult> {
  try {
    const r = await fetch('/api/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const d = (await r.json()) as SessionResult;
    return d;
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function loadSessionFromServer(): Promise<{
  projects: Project[];
  activeId: string;
  savedAt?: string;
} | null> {
  try {
    const r = await fetch('/api/session');
    if (!r.ok) return null;
    const d = (await r.json()) as { projects?: Project[]; activeId?: string; savedAt?: string };
    if (!d.projects || !Array.isArray(d.projects) || d.projects.length === 0) return null;
    return { projects: d.projects, activeId: d.activeId || d.projects[0].id, savedAt: d.savedAt };
  } catch {
    return null;
  }
}

export interface SettingsLike {
  provider: string;
  genre: string;
  [k: string]: unknown;
}
