/* Kódstúdió — export és mentés
 * ZIP-export (többfájlos projekt), egyfájlos letöltés, munkamenet-mentés
 * a szerverre (/api/session — biztonsági mentés a localStorage mellett). */

import JSZip from 'jszip';
import { LANGS } from './constants';
import type { Asset, LangKey, Project } from './types';
import { previewDoc } from './preview';
import { LANG_MAP } from './preview';
import { loadKeys, loadServerPin, saveServerPin } from './storage';
import { redactSecrets, redactSecretValue } from './key-redaction';
import { assetManifest, licenceListText } from './asset-library';

export function downloadBlob(blob: Blob, name: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

export function downloadText(text: string, name: string, mime = 'text/plain'): void {
  downloadBlob(new Blob([redactSecrets(text, Object.values(loadKeys()))], { type: mime + ';charset=utf-8' }), name);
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
// (a teljes magyar ékezetkészlet: á é í ó ö ő ú ü ű — kis- és nagybetű)
export function slugify(name: string): string {
  return (
    name
      .replace(/[áäàâ]/gi, 'a')
      .replace(/[éëèê]/gi, 'e')
      .replace(/[íïìî]/gi, 'i')
      .replace(/[óöõòôő]/gi, 'o')
      .replace(/[úüûùű]/gi, 'u')
      .replace(/[^a-z0-9-_]+/gi, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40) || 'projekt'
  );
}

/* Asszet-méretkorlátok: az asszet-adat a 2. kör óta IndexedDB-ben él
 * (asset-db.ts), nem a localStorage kvótáját terheli, ezért a korlátok
 * magasabbak. Egy asszet max 4 MB, projektenként összesen max 16 MB —
 * ennél nagyobb média már nem böngészős projektbe való. */
export const MAX_ASSET_BYTES = 4 * 1024 * 1024;
export const MAX_ASSETS_TOTAL_BYTES = 16 * 1024 * 1024;

export function assetDataBytes(a: Asset): number {
  if (typeof a.size === 'number' && a.size > 0) return a.size;
  const m = /^data:[^;,]+;base64,([\s\S]*)$/.exec(a.data || '');
  if (m) return Math.floor((m[1].length * 3) / 4);
  return (a.data || '').length;
}

/** Beengedhető-e egy új asszet a méretkorlátok alapján? Hibaüzenet vagy null. */
export function assetLimitError(existing: Asset[], incomingBytes: number): string | null {
  if (incomingBytes > MAX_ASSET_BYTES) {
    return `Az asszet túl nagy (${Math.round(incomingBytes / 1024)} KB, max ${Math.round(MAX_ASSET_BYTES / 1024)} KB) — a böngésző tárolója nem bírná. Kicsinyítsd/tömörítsd, vagy tárold fájlként a projekt mellett.`;
  }
  const total = existing.reduce((sum, a) => sum + assetDataBytes(a), 0);
  if (total + incomingBytes > MAX_ASSETS_TOTAL_BYTES) {
    return `A projekt asszetei megtöltenék a böngésző tárolóját (összesen max ${Math.round(MAX_ASSETS_TOTAL_BYTES / 1024)} KB). Törölj régi asszetet, vagy exportálj ZIP-be és üríts.`;
  }
  return null;
}

const ASSET_MIME: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
  webp: 'image/webp', svg: 'image/svg+xml', bmp: 'image/bmp', ico: 'image/x-icon',
  mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', m4a: 'audio/mp4',
  json: 'application/json', txt: 'text/plain',
};

function assetFileName(a: Asset, used: Set<string>): string {
  const clean = (a.name || 'asszet').replace(/[\\/:*?"<>|]/g, '_');
  let name = clean;
  let i = 2;
  while (used.has(name.toLowerCase())) {
    const dot = clean.lastIndexOf('.');
    name = dot > 0 ? `${clean.slice(0, dot)}-${i}${clean.slice(dot)}` : `${clean}-${i}`;
    i++;
  }
  used.add(name.toLowerCase());
  return name;
}

/** A projekt ZIP-je: fájlok + asszetek (assets/ mappa) + meta.
 *  Korábban az asszetek kimaradtak az exportból, és sima exporttal
 *  elvesztek a feltöltött képek/hangok. (1. kör, 6. tétel) */
export async function buildProjectZip(pIn: Project): Promise<JSZip> {
  const p = redactSecretValue(pIn, Object.values(loadKeys()));
  const zip = new JSZip();
  for (const f of p.files) {
    const ext = extOf(f);
    const fname = f.name.includes('.') ? f.name : `${f.name}.${ext}`;
    zip.file(fname, f.code);
  }
  const used = new Set<string>();
  const assetMeta: { nev: string; tipus: string; fajl: string; meret: number; forras?: string; licenc?: string; prompt?: string; szerep?: string; atlatszo?: boolean; animacio?: Asset['animation']; paletta?: string[]; szelesseg?: number; magassag?: number; }[] = [];
  for (const a of p.assets || []) {
    const fname = assetFileName(a, used);
    const m = /^data:([^;,]+);base64,([\s\S]*)$/.exec(a.data || '');
    if (m) {
      zip.file('assets/' + fname, m[2], { base64: true });
    } else {
      zip.file('assets/' + fname, a.data || '');
    }
    assetMeta.push({ nev: a.name, tipus: a.type, fajl: 'assets/' + fname, meret: assetDataBytes(a), forras: a.source, licenc: a.licence, prompt: a.prompt, szerep: a.role, atlatszo: a.transparent, animacio: a.animation, paletta: a.palette, szelesseg: a.width, magassag: a.height });
  }
  // Metaadatok: jelenetek, komponensek, asszetek (a workflow-eredmények
  // nagyok, azok a chatben maradnak)
  const meta = {
    nev: p.name,
    letrehozva: new Date(p.created).toISOString(),
    frissitve: new Date(p.updated).toISOString(),
    nyelv: p.lang,
    komponensek: p.components.map((c) => ({ nev: c.name, kod: c.code })),
    jelenetek: p.scenes.map((s) => ({ nev: s.name, tipus: s.template, adat: s.data })),
    asszetek: assetMeta,
  };
  zip.file('kodstudio-meta.json', JSON.stringify(meta, null, 2));
  // Licenclista: minden asszet forrása és joga a kész app mellett is tudható
  zip.file('LICENCEK.txt', licenceListText(p.assets || [], p.name));
  zip.file('ASSET-MANIFEST.json', JSON.stringify(assetManifest(p.assets || []), null, 2));
  return zip;
}

export async function exportZip(p: Project): Promise<void> {
  const zip = await buildProjectZip(p);
  const blob = await zip.generateAsync({ type: 'blob' });
  downloadBlob(blob, `${slugify(p.name)}.zip`);
}

// ————— EXE telepítő-készlet (Electron) —————
// A böngésző nem tud .exe-t fordítani, ezért kész, egy parancsos build-készletet
// adunk: kicsomagolás után a build.bat (vagy npm run dist) elkészíti a Windows
// telepítőt (NSIS .exe) a saját gépen. A main.js + index.html azonnal fut is
// (npm start), a telepítőhöz csak egyszer kell Node.js + npm.

const ELECTRON_MAIN = `// Kódstúdió — Electron indító
const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    backgroundColor: '#0b1020',
    autoHideMenuBar: true,
    title: process.env.APP_NAME || 'Kódstúdió alkalmazás',
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });
  win.loadFile(path.join(__dirname, 'index.html'));
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
`;

function electronPackageJson(name: string, slug: string, title: string): string {
  return JSON.stringify(
    {
      name: slug,
      productName: slug,
      version: '1.0.0',
      description: `${title} — Kódstúdió-val készített alkalmazás`,
      main: 'main.js',
      scripts: {
        start: 'electron .',
        dist: 'electron-builder --win nsis',
      },
      devDependencies: {
        electron: '^33.2.0',
        'electron-builder': '^25.1.8',
      },
      build: {
        appId: 'hu.kodstudio.' + slug,
        productName: slug,
        files: ['main.js', 'index.html'],
        directories: { output: 'dist' },
        win: { target: ['nsis'] },
        nsis: {
          oneClick: false,
          allowToChangeInstallationDirectory: true,
          createDesktopShortcut: true,
          shortcutName: title,
        },
      },
    },
    null,
    2
  );
}

const BUILD_BAT = `@echo off
chcp 65001 >nul
title EXE telepito keszites
where npm >nul 2>nul
if errorlevel 1 (
  echo ElOBB telepitsd a Node.js-t innen: https://nodejs.org  ^(LTS verzio^), utana probald ujra.
  pause
  exit /b 1
)
echo Csomagok letoltese es telepitese... ^(elso alkalommal tobb perc, internet kell^)
call npm install
echo Telepito forditasa...
call npm run dist
echo.
echo KESZ! A telepito a "dist" mappaban van: *-setup.exe
start "" explorer dist
pause
`;

const BUILD_SH = `#!/usr/bin/env bash
# Linux/Mac: a Windows telepítőhöz wine kell; fejlesztői futtatáshoz: npm start
command -v npm >/dev/null 2>&1 || { echo "Előbb telepítsd a Node.js-t: https://nodejs.org"; exit 1; }
npm install
npm run dist
echo "Kész! A kimenet a dist mappában van."
`;

function electronGuide(title: string): string {
  return `# ${title} — EXE telepítő készítése

Ez a csomag a Kódstúdió-ból exportált, kész alkalmazás **Windows-telepítő build-készlete** (Electron).

## Mit tartalmaz?
- \`index.html\` — a teljes alkalmazás egy fájlban (ez fut önállóan is: dupla katt elég, böngészőben nyílik).
- \`main.js\` — az asztali app ablakot nyitó Electron indító.
- \`package.json\` — build-beállítások (NSIS telepítő, asztali parancsikon).
- \`build.bat\` — egy kattintásos készítő Windows alatt.

## Hogyan lesz belőle .exe telepítő?
1. Telepítsd a Node.js-t (LTS): https://nodejs.org — EZT CSAK EGYSZER KELL, bármelyik projekthez jó.
2. Csomagold ki ezt a ZIP-t egy mappába.
3. Dupla katt a **build.bat**-ra (vagy parancssorból a mappában: \`npm install\` majd \`npm run dist\`).
4. Kész! A telepítő a **dist** mappában jelenik meg: \`*-setup.exe\` — ezt bárkinek odaadhatod, feltelepíti az appot asztali parancsikonnal.

## Megjegyzések
- Az első fordítás letölti az Electron keretrendszert (~100 MB), internet kell hozzá.
- Saját ikonhoz: készíts legalább 256×256-os \`icon.ico\` fájlt, tedd egy \`build\` mappába, és a \`package.json\` \`build.win\` részébe vedd fel: \`"icon": "build/icon.ico"\`.
- Linux/Mac-ről is futtatható az app (\`npm start\`), a Windows telepítőhöz Windows (vagy Wine) kell.
- A Python/szöveg típusú projektek nem futnak böngészőben — ezeknél a kód a \`index.html\`-ben olvasható.
`;
}

// Összeállítja a projekt futtatható, egyfájlos HTML-jét (az előnézeti motorral),
// hogy az Electron ablak és a telepítő ugyanezt töltse be.
function assembleAppHtml(pIn: Project): string {
  const p = redactSecretValue(pIn, Object.values(loadKeys()));
  const doc = previewDoc(p);
  if (doc) return doc;
  // Python/szöveg projektek: olvasható kódlap
  const main = p.files.find((f) => f.id === p.activeFileId) || p.files[0];
  const code = main?.code || '';
  const esc = code.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c] || c);
  return `<!doctype html><html lang="hu"><head><meta charset="utf-8"><title>${p.name}</title><style>body{background:#0b1020;color:#e2e8f0;font:13px ui-monospace,monospace;padding:16px;white-space:pre-wrap}</style></head><body><h1 style="font-size:18px">${p.name}</h1><div style="color:#94a3b8">Ez a projekt Python/szöveg nyelvű — böngészőben nem fut, a forráskód alább. Futtatás: Python telepítő a saját gépen (python main.py).</div><pre>${esc}</pre></body></html>`;
}

export async function exportExeKit(p: Project): Promise<void> {
  const zip = new JSZip();
  const base = slugify(p.name);
  const title = p.name;
  zip.file('index.html', assembleAppHtml(p));
  zip.file('main.js', ELECTRON_MAIN);
  zip.file('package.json', electronPackageJson(base, base, title));
  zip.file('build.bat', BUILD_BAT);
  zip.file('build.sh', BUILD_SH);
  zip.file('OLVASS_EL.md', electronGuide(title));
  const blob = await zip.generateAsync({ type: 'blob' });
  downloadBlob(blob, `${base}-exe-keszlet.zip`);
}

// Munkamenet-mentés a szerverre (biztonsági másolat a localStorage mellett)
export interface SessionResult {
  ok: boolean;
  savedAt?: string;
  error?: string;
  needPin?: boolean;
}

/* /api/session hívás PIN-tudatosan: ha a szerver SESSION_PIN-nel fut és a
 * tárolt PIN hiányzik/hibás (HTTP 401 + needPin), egyszer megkérdezzük a
 * felhasználótól, elmentjük és újrapróbáljuk. PIN nélküli szervernél
 * a működés változatlan. */
async function sessionFetch(url: string, init?: RequestInit): Promise<Response> {
  const doFetch = (pin: string) => {
    const headers: Record<string, string> = { ...(init?.headers as Record<string, string> | undefined) };
    if (pin) headers['x-session-pin'] = pin;
    return fetch(url, { ...init, headers });
  };
  let r = await doFetch(loadServerPin());
  if (r.status === 401) {
    const d = (await r.clone().json().catch(() => ({}))) as { needPin?: boolean };
    if (d.needPin && typeof window !== 'undefined' && typeof window.prompt === 'function') {
      const pin = window.prompt('A szerver-oldali mentés kódvédett.\nAdd meg a munkamenet-kódot (a szerver SESSION_PIN beállítása):');
      if (pin) {
        saveServerPin(pin);
        r = await doFetch(pin);
      }
    }
  }
  return r;
}

export async function saveSessionToServer(payload: {
  projects: Project[];
  activeId: string;
  settings: SettingsLike;
}): Promise<SessionResult> {
  try {
    const r = await sessionFetch('/api/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(redactSecretValue(payload, Object.values(loadKeys()))),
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
    const r = await sessionFetch('/api/session');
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

// ————— ZIP-import (az exportZip párja) —————
// A Kódstúdióban exportált (kodstudio-meta.json-t tartalmazó) VAGY sima
// szöveges fájlokat tartalmazó ZIP-et olvas vissza projektbe.

const IMPORT_EXTS = new Set(['html', 'htm', 'css', 'js', 'jsx', 'ts', 'tsx', 'py', 'txt', 'md', 'json']);
const MAX_IMPORT_FILES = 60;
const MAX_IMPORT_FILE_BYTES = 2 * 1024 * 1024; // 2 MB / fájl

export interface ZipImportResult {
  name: string;
  lang: LangKey;
  files: { name: string; lang: LangKey; code: string }[];
  components: { id: string; name: string; code: string }[];
  scenes: { id: string; name: string; template: string; data: unknown }[];
  assets: Asset[];
}

export async function importZipData(data: Blob | ArrayBuffer): Promise<ZipImportResult | null> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(data);
  } catch {
    throw new Error('Ez a fájl nem olvasható ZIP-ként');
  }

  // meta (ha Kódstúdió-export)
  let name = '';
  let lang: LangKey | '' = '';
  let components: ZipImportResult['components'] = [];
  let scenes: ZipImportResult['scenes'] = [];
  let assetMeta: { nev?: string; tipus?: string; fajl?: string; forras?: string; licenc?: string; prompt?: string; szerep?: string; atlatszo?: boolean; animacio?: Asset['animation']; paletta?: string[]; szelesseg?: number; magassag?: number; }[] = [];
  const metaF = zip.file('kodstudio-meta.json');
  if (metaF) {
    try {
      const m = JSON.parse(await metaF.async('string')) as {
        nev?: string;
        nyelv?: string;
        komponensek?: { nev?: string; kod?: string }[];
        jelenetek?: { nev?: string; tipus?: string; adat?: unknown }[];
        asszetek?: { nev?: string; tipus?: string; fajl?: string; forras?: string; licenc?: string; prompt?: string; szerep?: string; atlatszo?: boolean; animacio?: Asset['animation']; paletta?: string[]; szelesseg?: number; magassag?: number; }[];
      };
      name = m.nev || '';
      if (m.nyelv && LANGS[m.nyelv as LangKey]) lang = m.nyelv as LangKey;
      components = (m.komponensek || [])
        .filter((c) => c && typeof c.kod === 'string')
        .map((c, i) => ({ id: 'imp-c' + i + '-' + Math.random().toString(36).slice(2, 8), name: c.nev || 'Komponens ' + (i + 1), code: c.kod as string }));
      assetMeta = Array.isArray(m.asszetek) ? m.asszetek : [];
      scenes = (m.jelenetek || [])
        .filter((s) => s && s.tipus)
        .map((s, i) => ({ id: 'imp-s' + i + '-' + Math.random().toString(36).slice(2, 8), name: s.nev || 'Jelenet ' + (i + 1), template: s.tipus as string, data: s.adat ?? {} }));
    } catch {
      /* sérült meta — sima ZIP-ként kezeljük */
    }
  }

  // szöveges fájlok beolvasása (kiterjesztés-szűréssel, méret- és darabszámlimittel)
  const files: ZipImportResult['files'] = [];
  const entries = Object.values(zip.files).filter(
    (f) =>
      !f.dir &&
      !f.name.startsWith('.') &&
      !f.name.includes('__MACOSX') &&
      f.name !== 'kodstudio-meta.json' &&
      f.name !== 'LICENCEK.txt' &&
      f.name !== 'ASSET-MANIFEST.json' &&
      !f.name.startsWith('assets/')
  );
  for (const f of entries) {
    if (files.length >= MAX_IMPORT_FILES) break;
    const base = f.name.split('/').pop() || f.name;
    const ext = (base.split('.').pop() || '').toLowerCase();
    if (!IMPORT_EXTS.has(ext)) continue; // bináris/egyéb kihagyása
    const size = (f as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize;
    if (typeof size === 'number' && size > MAX_IMPORT_FILE_BYTES) continue;
    let code: string;
    try {
      code = await f.async('string');
    } catch {
      continue;
    }
    if (code.length > MAX_IMPORT_FILE_BYTES) continue;
    files.push({ name: base, lang: (LANG_MAP[ext] || 'text') as LangKey, code });
  }
  if (!files.length) return null; // nincs importálható szöveges fájl

  // asszetek visszaolvasása az assets/ mappából (meta alapján, vagy
  // meta nélkül kiterjesztésből következtetve), méretkorláttal
  const assets: Asset[] = [];
  const metaByPath = new Map(assetMeta.filter((a) => a.fajl).map((a) => [a.fajl as string, a]));
  const assetEntries = Object.values(zip.files).filter((f) => !f.dir && f.name.startsWith('assets/'));
  for (const f of assetEntries) {
    const base = f.name.split('/').pop() || f.name;
    const ext = (base.split('.').pop() || '').toLowerCase();
    const meta = metaByPath.get(f.name);
    const type = (meta?.tipus as Asset['type']) ||
      (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico'].includes(ext)
        ? 'image'
        : ['mp3', 'wav', 'ogg', 'm4a'].includes(ext)
          ? 'audio'
          : ext === 'json'
            ? 'json'
            : 'text');
    try {
      if (type === 'image' || type === 'audio') {
        const b64 = await f.async('base64');
        const bytes = Math.floor((b64.length * 3) / 4);
        if (assetLimitError(assets, bytes)) continue;
        assets.push({
          id: 'imp-a' + assets.length + '-' + Math.random().toString(36).slice(2, 8),
          name: meta?.nev || base,
          type,
          data: `data:${ASSET_MIME[ext] || 'application/octet-stream'};base64,${b64}`,
          size: bytes,
          source: meta?.forras,
          licence: meta?.licenc,
          prompt: meta?.prompt,
          role: meta?.szerep,
          transparent: meta?.atlatszo,
          animation: meta?.animacio,
          palette: meta?.paletta,
          width: meta?.szelesseg,
          height: meta?.magassag,
        });
      } else {
        const text = await f.async('string');
        if (assetLimitError(assets, text.length)) continue;
        assets.push({
          id: 'imp-a' + assets.length + '-' + Math.random().toString(36).slice(2, 8),
          name: meta?.nev || base,
          type,
          data: text,
          size: text.length,
          source: meta?.forras,
          licence: meta?.licenc,
          prompt: meta?.prompt,
          role: meta?.szerep,
          transparent: meta?.atlatszo,
          animation: meta?.animacio,
          palette: meta?.paletta,
          width: meta?.szelesseg,
          height: meta?.magassag,
        });
      }
    } catch {
      /* sérült asszet kihagyása */
    }
  }

  if (!name) name = files[0].name.replace(/\.[^.]+$/, '') || 'Importált projekt';
  if (!lang) {
    // fő nyelv: az első html/js fájl nyelve, egyébként az első fájlé
    const main = files.find((f) => f.lang === 'html') || files.find((f) => f.lang === 'javascript') || files[0];
    lang = main.lang;
  }
  return { name, lang, files, components, scenes, assets };
}
