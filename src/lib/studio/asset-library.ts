/* Kódstúdió — beépített asszet-könyvtár licenccel (2. kör, 4. tétel)
 * Csak saját, kódból generált SVG-képek és szintetizált hangok — nincs
 * letöltött/idegen tartalom, így a licenc tiszta: CC0. Minden asszet
 * forrás- és licencmezőt hordoz, és a ZIP-export licenclistát is tartalmaz,
 * hogy a kész appnál is tudható legyen, mi honnan jött. */

import type { Asset } from './types';
import { uid } from './storage';
import { generateSoundAsset } from './media';

function svgAsset(name: string, svg: string, prompt: string): Asset {
  const data = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  return {
    id: uid(),
    name,
    type: 'image',
    data,
    size: svg.length,
    source: 'Kódstúdió beépített készlet (saját SVG)',
    licence: 'CC0 — szabadon használható, forrásmegjelölés sem kötelező',
    prompt,
  };
}

const S = (inner: string, vb = '0 0 64 64') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${inner}</svg>`;

export interface StarterAssetDef {
  name: string;
  label: string;
  make: () => Asset;
}

export const STARTER_ASSETS: StarterAssetDef[] = [
  {
    name: 'hos.svg',
    label: 'Hős (sprite)',
    make: () =>
      svgAsset(
        'hos.svg',
        S('<circle cx="32" cy="18" r="10" fill="#f2c894"/><rect x="20" y="28" width="24" height="24" rx="6" fill="#3b82f6"/><rect x="22" y="50" width="8" height="12" fill="#1e3a8a"/><rect x="34" y="50" width="8" height="12" fill="#1e3a8a"/><circle cx="28" cy="17" r="2" fill="#222"/><circle cx="36" cy="17" r="2" fill="#222"/>'),
        'egyszerű hős sprite'
      ),
  },
  {
    name: 'ellenfel.svg',
    label: 'Ellenfél (sprite)',
    make: () =>
      svgAsset(
        'ellenfel.svg',
        S('<ellipse cx="32" cy="36" rx="20" ry="18" fill="#7c3aed"/><circle cx="24" cy="30" r="5" fill="#fff"/><circle cx="40" cy="30" r="5" fill="#fff"/><circle cx="24" cy="31" r="2.5" fill="#111"/><circle cx="40" cy="31" r="2.5" fill="#111"/><path d="M22 46 L28 40 L34 46 L40 40 L44 46" stroke="#fff" stroke-width="3" fill="none"/><path d="M16 22 L10 10 M48 22 L54 10" stroke="#7c3aed" stroke-width="5" stroke-linecap="round"/>'),
        'lila szörny ellenfél sprite'
      ),
  },
  {
    name: 'erme.svg',
    label: 'Érme',
    make: () =>
      svgAsset(
        'erme.svg',
        S('<circle cx="32" cy="32" r="24" fill="#fbbf24" stroke="#d97706" stroke-width="5"/><text x="32" y="42" font-size="28" text-anchor="middle" fill="#92400e" font-family="sans-serif" font-weight="bold">$</text>'),
        'arany érme gyűjthető tárgy'
      ),
  },
  {
    name: 'sziv.svg',
    label: 'Szív (élet)',
    make: () =>
      svgAsset(
        'sziv.svg',
        S('<path d="M32 56 C10 40 6 24 16 14 C24 6 32 12 32 20 C32 12 40 6 48 14 C58 24 54 40 32 56 Z" fill="#ef4444" stroke="#991b1b" stroke-width="3"/>'),
        'piros szív élet ikon'
      ),
  },
  {
    name: 'csillag.svg',
    label: 'Csillag',
    make: () =>
      svgAsset(
        'csillag.svg',
        S('<path d="M32 4 L40 24 L61 25 L45 38 L50 59 L32 47 L14 59 L19 38 L3 25 L24 24 Z" fill="#facc15" stroke="#a16207" stroke-width="3" stroke-linejoin="round"/>'),
        'sárga csillag jutalom ikon'
      ),
  },
  {
    name: 'hatter-eg.svg',
    label: 'Háttér (ég)',
    make: () =>
      svgAsset(
        'hatter-eg.svg',
        S('<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0ea5e9"/><stop offset="1" stop-color="#bae6fd"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/><circle cx="540" cy="70" r="36" fill="#fde047"/><ellipse cx="140" cy="80" rx="70" ry="24" fill="#ffffff" opacity="0.9"/><ellipse cx="420" cy="120" rx="90" ry="28" fill="#ffffff" opacity="0.8"/><rect y="320" width="640" height="40" fill="#22c55e"/>', '0 0 640 360'),
        'kék ég, nap, felhők, zöld talaj háttér'
      ),
  },
  {
    name: 'hatter-ur.svg',
    label: 'Háttér (űr)',
    make: () =>
      svgAsset(
        'hatter-ur.svg',
        S('<rect width="640" height="360" fill="#050816"/>' +
          Array.from({ length: 60 }, (_, i) => {
            const x = (i * 97) % 640;
            const y = (i * 57) % 360;
            const r = (i % 3) + 1;
            return `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff" opacity="${0.4 + (i % 5) * 0.12}"/>`;
          }).join('') +
          '<circle cx="520" cy="280" r="46" fill="#6366f1"/><ellipse cx="520" cy="280" rx="78" ry="16" fill="none" stroke="#a5b4fc" stroke-width="6"/>', '0 0 640 360'),
        'sötét űr háttér csillagokkal és bolygóval'
      ),
  },
  {
    name: 'gomb.svg',
    label: 'Gomb (UI)',
    make: () =>
      svgAsset(
        'gomb.svg',
        S('<rect x="4" y="14" width="184" height="52" rx="14" fill="#10b981"/><text x="96" y="48" font-size="22" text-anchor="middle" fill="#04291a" font-family="sans-serif" font-weight="bold">START</text>', '0 0 192 80'),
        'zöld START gomb UI elem'
      ),
  },
  {
    name: 'ugras.wav',
    label: 'Hang: ugrás',
    make: () => generateSoundAsset({ name: 'ugras.wav', kind: 'ugras' }),
  },
  {
    name: 'pont.wav',
    label: 'Hang: pont',
    make: () => generateSoundAsset({ name: 'pont.wav', kind: 'pont' }),
  },
  {
    name: 'gyozelem.wav',
    label: 'Hang: győzelem',
    make: () => generateSoundAsset({ name: 'gyozelem.wav', kind: 'gyozelem' }),
  },
  {
    name: 'dallam.wav',
    label: 'Hang: dallam-loop',
    make: () => generateSoundAsset({ name: 'dallam.wav', kind: 'dallam' }),
  },
];

/** Licenclista szöveg a ZIP-exportba: minden asszet forrása és joga. */
export function licenceListText(assets: Asset[], projectName: string): string {
  const lines = [
    `Asszet-licencek — ${projectName}`,
    `Készült: ${new Date().toISOString().slice(0, 10)} (Kódstúdió export)`,
    '',
  ];
  if (!assets.length) {
    lines.push('A projekt nem tartalmaz asszeteket.');
    return lines.join('\n');
  }
  for (const a of assets) {
    lines.push(`- ${a.name} (${a.type})`);
    lines.push(`  Forrás: ${a.source || 'feltöltött fájl (forrás nem rögzítve)'}`);
    lines.push(`  Licenc: ${a.licence || 'nem rögzített — kereskedelmi használat előtt tisztázd a jogot'}`);
    if (a.prompt) lines.push(`  Prompt: ${a.prompt}`);
  }
  lines.push('', 'Megjegyzés: a generált képek jogi helyzete szolgáltatónként eltérhet; publikálás előtt ellenőrizd a generátor feltételeit.');
  return lines.join('\n');
}

/** Asszet-manifest: név, szerep, típus, méret, forrás/licenc — a kód ez
 *  alapján hivatkozik sprite-okra/objektumokra/hangokra, és a ZIP-exportba
 *  is bekerül (ASSET-MANIFEST.json), hogy előnézet és export ugyanazt
 *  az asszetkészletet használja. */
export function assetManifest(assets: Asset[]): {
  nev: string; szerep: string; tipus: string; hivatkozas: string;
  meret_kb: number; forras: string; licenc: string;
  atlatszo?: boolean; animacio?: Asset['animation']; paletta?: string[];
  szelesseg?: number; magassag?: number;
}[] {
  return assets.map((a) => ({
    nev: a.name,
    szerep: a.role || a.prompt || a.type,
    tipus: a.type,
    hivatkozas: 'assets/' + a.name,
    meret_kb: Math.max(1, Math.round((a.size || a.data.length) / 1024)),
    forras: a.source || 'feltöltött fájl',
    licenc: a.licence || 'nem rögzített',
    ...(a.transparent !== undefined ? { atlatszo: a.transparent } : {}),
    ...(a.animation ? { animacio: a.animation } : {}),
    ...(a.palette?.length ? { paletta: a.palette } : {}),
    ...(a.width ? { szelesseg: a.width } : {}),
    ...(a.height ? { magassag: a.height } : {}),
  }));
}

export function assetManifestText(assets: Asset[]): string {
  if (!assets.length) return '';
  return (
    '\n\nAsszet-manifest (a kód ezekre hivatkozzon assets/<név> formában, ne találj ki új fájlnevet):\n' +
    assetManifest(assets)
      .map((m) => `- ${m.hivatkozas} — szerep: ${m.szerep} (${m.tipus}, ~${m.meret_kb} KB${m.atlatszo ? ', átlátszó háttér' : ''}${m.animacio ? `, sprite-sheet ${m.animacio.cols}×${m.animacio.rows}, ${m.animacio.frames} képkocka, ${m.animacio.fps} fps${m.animacio.loop ? ', loop' : ''}` : ''})`)
      .join('\n')
  );
}
