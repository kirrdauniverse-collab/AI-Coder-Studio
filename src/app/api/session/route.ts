/* Kódstúdió — munkamenet API
 * GET  /api/session → az utolsó szerver-oldali mentés betöltése
 * POST /api/session → teljes projekt-állapot mentése (biztonsági másolat)
 *
 * Védelem (2026-11-13 audit + 1. kör, 5. tétel):
 *  - Origin-ellenőrzés írásra: idegen weboldal „simple request" POST-tal
 *    nem írhatja felül a mentést (korábban bizonyítottan lehetett).
 *    POST csak application/json tartalomtípussal fogadható el.
 *  - Ha a szerver SESSION_PIN környezeti változóval fut, MINDKÉT végpont
 *    x-session-pin fejlécet követel (timing-safe összehasonlítással).
 *    Nem-loopback Host esetén PIN nélkül a végpont zárva van — LAN-ra
 *    vagy publikus címre kitéve a PIN kötelező, nem opcionális extra.
 *  - A mentés helye rögzített (~/.kodstudio/ vagy SESSION_FILE env),
 *    nem cwd-függő, így újrabuild nem tünteti el.
 *  - Méretkorlát (15 MB) és projects-darabszám-korlát (500).
 *  - Bejövő adat minimál validálása (név + files tömb; fájlonkénti méretlimit).
 *  - Párhuzamos mentések biztonsága: egyedi (.pid + időbélyeg) tmp fájlnév.
 *
 * A kulcsok NEM kerülnek a szerverre — azok csak a böngészőben élnek. */

import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';
import { timingSafeEqual } from 'crypto';
import {
  crossSiteFetch,
  hostnameOfHost,
  isLoopbackHost,
  legacySessionFilePath,
  originAllowed,
  sessionFilePath,
} from '@/lib/studio/session-guard';
import { redactSecretValue } from '@/lib/studio/key-redaction';

const FILE = sessionFilePath(process.env, os.homedir());
const LEGACY_FILE = legacySessionFilePath(process.cwd());
const PIN = process.env.SESSION_PIN || '';
const MAX_BYTES = 15 * 1024 * 1024; // 15 MB — e felett a mentés elutasítva
const MAX_PROJECTS = 500;
const MAX_FILE_CODE = 2 * 1024 * 1024; // egy projekt-fájl kódja max 2 MB

function pinOk(req: Request): boolean {
  if (!PIN) return true; // nincs PIN beállítva → helyi mód, változatlan működés
  const got = req.headers.get('x-session-pin') || '';
  const a = Buffer.from(got);
  const b = Buffer.from(PIN);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** Írási védelem: idegen Origin / cross-site fetch / nem-JSON → elutasítás. */
function writeGuard(req: Request): NextResponse | null {
  if (crossSiteFetch(req.headers.get('sec-fetch-site'))) {
    return NextResponse.json({ ok: false, error: 'Idegen oldalról érkező írás elutasítva' }, { status: 403 });
  }
  if (!originAllowed(req.headers.get('origin'), req.headers.get('host'))) {
    return NextResponse.json({ ok: false, error: 'Idegen Origin — írás elutasítva' }, { status: 403 });
  }
  const ct = (req.headers.get('content-type') || '').toLowerCase();
  if (!ct.includes('application/json')) {
    return NextResponse.json({ ok: false, error: 'Csak application/json tartalomtípus fogadható el' }, { status: 415 });
  }
  return null;
}

/** Nem-loopback Host + nincs PIN → zárva (LAN/publikus kitettség védelme). */
function pinRequiredButMissing(req: Request): boolean {
  if (PIN) return false;
  const host = hostnameOfHost(req.headers.get('host'));
  return !!host && !isLoopbackHost(host);
}

function needPinResponse(extra: Record<string, unknown> = {}) {
  return NextResponse.json(
    { ok: false, needPin: true, error: 'A munkamenet-kód hiányzik vagy hibás (x-session-pin fejléc)', ...extra },
    { status: 401 }
  );
}

export async function GET(req: Request) {
  if (!pinOk(req) || pinRequiredButMissing(req)) return needPinResponse({ projects: [], activeId: '', savedAt: null });
  try {
    // rögzített hely; ha ott még nincs, a régi cwd-függő helyről olvasunk
    // (egyszeri migrációs visszaesés, írás már az új helyre megy)
    const raw = await fs.readFile(FILE, 'utf-8').catch(() => fs.readFile(LEGACY_FILE, 'utf-8'));
    const d = JSON.parse(raw);
    return NextResponse.json({
      projects: redactSecretValue(d.projects || []),
      activeId: d.activeId || '',
      savedAt: d.savedAt || null,
    });
  } catch {
    return NextResponse.json({ projects: [], activeId: '', savedAt: null });
  }
}

export async function POST(req: Request) {
  const guard = writeGuard(req);
  if (guard) return guard;
  if (!pinOk(req) || pinRequiredButMissing(req)) return needPinResponse();

  // méretkorlát már a fejlőcből is (ha megvan adva)
  const cl = Number(req.headers.get('content-length') || '0');
  if (cl && cl > MAX_BYTES) {
    return NextResponse.json({ ok: false, error: 'Túl nagy mentés (max 15 MB) — törölj régi projekteket vagy exportálj ZIP-be' }, { status: 413 });
  }

  let body: { projects?: unknown; activeId?: unknown; settings?: unknown };
  try {
    const text = await req.text();
    if (text.length > MAX_BYTES) {
      return NextResponse.json({ ok: false, error: 'Túl nagy mentés (max 15 MB) — törölj régi projekteket vagy exportálj ZIP-be' }, { status: 413 });
    }
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ ok: false, error: 'Érvénytelen JSON' }, { status: 400 });
  }

  if (!Array.isArray(body.projects)) {
    return NextResponse.json({ ok: false, error: 'Érvénytelen adat (projects lista kell)' }, { status: 400 });
  }
  if (body.projects.length > MAX_PROJECTS) {
    return NextResponse.json({ ok: false, error: `Túl sok projekt (max ${MAX_PROJECTS})` }, { status: 413 });
  }

  // Minimális szerkezeti validáció: csak érvényes alakú projekteket mentünk,
  // a sérült bejegyzések kiszűrésre kerülnek (a mentés többi része megmarad).
  const projects = redactSecretValue(body.projects as unknown[]).filter(
    (p): p is Record<string, unknown> =>
      !!p &&
      typeof p === 'object' &&
      typeof (p as { name?: unknown }).name === 'string' &&
      Array.isArray((p as { files?: unknown }).files) &&
      ((p as { files?: { code?: unknown }[] }).files || []).every((f) => typeof f?.code !== 'string' || f.code.length <= MAX_FILE_CODE)
  );

  // kulcsok szűrése — biztonsági okból a szerver nem tárol API-kulcsot
  const safe = {
    projects,
    activeId: typeof body.activeId === 'string' ? body.activeId : '',
    settings: typeof body.settings === 'object' && body.settings ? { provider: (body.settings as { provider?: unknown }).provider, genre: (body.settings as { genre?: unknown }).genre } : {},
    savedAt: new Date().toISOString(),
  };
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  // atomikus írás: egyedi tmp fájl (párhuzamos mentések nem ütik egymást), majd átnevezés
  const tmp = `${FILE}.${process.pid}.${Date.now()}.tmp`;
  try {
    await fs.writeFile(tmp, JSON.stringify(safe, null, 1), 'utf-8');
    await fs.rename(tmp, FILE);
  } catch (e) {
    await fs.unlink(tmp).catch(() => {});
    throw e;
  }
  return NextResponse.json({ ok: true, savedAt: safe.savedAt, kept: projects.length });
}
