/* Kódstúdió — GitHub integráció (böngészőből, közvetlen REST API-val)
 * A token kizárólag a böngésző localStorage kulcstárában él (ks_keys, 'github'
 * kulcs) — soha nem kerül projektbe, kódba vagy a szerverre.
 * Funkciók: kapcsolatteszt, repo létrehozás, fájl-feltöltés (push) és
 * -letöltés (pull) egy tetszőleges mappára. */

import { loadJSON, loadKeys, saveJSON } from './storage';
import { redactSecrets } from './key-redaction';

export interface GhCfg {
  owner: string;
  repo: string;
  dir: string; // mappa a repón belül (pl. 'projektek/kigyo'), '' = gyökér
  branch: string;
}

const LS_GH = 'ks_gh';

export function ghCfg(): GhCfg {
  return loadJSON<GhCfg>(LS_GH, { owner: '', repo: '', dir: '', branch: 'main' });
}

export function saveGhCfg(c: GhCfg): void {
  saveJSON(LS_GH, c);
}

export function ghToken(): string {
  return loadKeys()['github'] || '';
}

function enc(s: string): string {
  return encodeURIComponent(s).replace(/%2F/g, '/');
}

function b64of(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(bin);
}

function de64(b64: string): string {
  const bin = atob(b64.replace(/\n/g, ''));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function gh(url: string, token: string, init?: RequestInit): Promise<Response> {
  const r = await fetch('https://api.github.com' + url, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + token,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init?.headers || {}),
    },
  });
  return r;
}

function ghErr(status: number, body: string): string {
  if (status === 401) return 'A tokent elutasította a GitHub (401) — ellenőrizd, hogy érvényes és „repo" jogosultságú-e.';
  if (status === 403) return 'Hozzáférés megtagadva (403) — a tokennek „repo" scope kell, és a repo legyen elérhető.';
  if (status === 404) return 'Nem található (404) — ellenőrizd az owner/repo/mappa nevét.';
  return 'HTTP ' + status + ': ' + body.slice(0, 200);
}

/** Kapcsolatteszt: ki vagyok én? A login-névvel tér vissza. */
export async function ghTest(token: string): Promise<string> {
  const r = await gh('/user', token);
  const d = await r.json();
  if (!r.ok) throw new Error(ghErr(r.status, JSON.stringify(d)));
  return d.login || '(ismeretlen)';
}

/** Új repo létrehozása a fiókban. */
export async function ghCreateRepo(token: string, name: string, priv: boolean): Promise<string> {
  const r = await gh('/user/repos', token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, private: priv, auto_init: true }),
  });
  const d = await r.json();
  if (!r.ok) throw new Error(ghErr(r.status, JSON.stringify(d)));
  return d.full_name || name;
}

/** Fájlok feltöltése: minden fájlt külön commit írt. Visszaadja a siker/hibaszámot. */
export async function ghPushFiles(
  token: string,
  cfg: GhCfg,
  files: { path: string; content: string }[],
  message: string
): Promise<{ ok: number; fail: string[] }> {
  let ok = 0;
  const fail: string[] = [];
  for (const f of files) {
    const path = (cfg.dir ? cfg.dir + '/' : '') + f.path;
    let sha: string | undefined;
    try {
      const gr = await gh(`/repos/${enc(cfg.owner)}/${enc(cfg.repo)}/contents/${enc(path)}?ref=${encodeURIComponent(cfg.branch || 'main')}`, token);
      if (gr.ok) {
        const gd = await gr.json();
        sha = gd.sha;
      }
    } catch {
      /* nincs meglévő fájl */
    }
    const pr = await gh(`/repos/${enc(cfg.owner)}/${enc(cfg.repo)}/contents/${enc(path)}`, token, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: message + ' — ' + f.path,
        content: b64of(redactSecrets(f.content, [token, ...Object.values(loadKeys())])),
        branch: cfg.branch || 'main',
        ...(sha ? { sha } : {}),
      }),
    });
    if (pr.ok) ok++;
    else {
      const t = await pr.text();
      fail.push(f.path + ' → ' + ghErr(pr.status, t));
    }
  }
  return { ok, fail };
}

/** Mappa tartalmának letöltése (csak szöveges fájlok). */
export async function ghPullDir(token: string, cfg: GhCfg): Promise<{ path: string; content: string }[]> {
  const dir = cfg.dir || '';
  const url = `/repos/${enc(cfg.owner)}/${enc(cfg.repo)}/contents/${dir ? enc(dir) : ''}?ref=${encodeURIComponent(cfg.branch || 'main')}`;
  const r = await gh(url, token);
  const d = await r.json();
  if (!r.ok) throw new Error(ghErr(r.status, JSON.stringify(d)));
  if (!Array.isArray(d)) throw new Error('A megadott útvonal nem mappa (vagy üres).');
  const out: { path: string; content: string }[] = [];
  for (const item of d) {
    if (item.type !== 'file') continue;
    const ext = (item.name.split('.').pop() || '').toLowerCase();
    if (!['html', 'css', 'js', 'jsx', 'ts', 'tsx', 'py', 'json', 'txt', 'md', 'csv', 'xml', 'yml', 'yaml', 'lua', 'gd', 'cs', 'gml'].includes(ext)) continue;
    const fr = await gh(`/repos/${enc(cfg.owner)}/${enc(cfg.repo)}/contents/${enc(item.path)}?ref=${encodeURIComponent(cfg.branch || 'main')}`, token);
    const fd = await fr.json();
    if (fr.ok && fd.content) out.push({ path: item.name, content: de64(fd.content) });
  }
  if (!out.length) throw new Error('Nem találtam szöveges fájt a mappában.');
  return out;
}
