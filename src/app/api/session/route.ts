/* Kódstúdió — munkamenet API
 * GET  /api/session → az utolsó szerver-oldali mentés betöltése
 * POST /api/session → teljes projekt-állapot mentése (biztonsági másolat)
 * A kulcsok NEM kerülnek a szerverre — azok csak a böngészőben élnek. */

import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

const FILE = path.join(process.cwd(), 'db', 'studio-session.json');

export async function GET() {
  try {
    const raw = await fs.readFile(FILE, 'utf-8');
    const d = JSON.parse(raw);
    return NextResponse.json({
      projects: d.projects || [],
      activeId: d.activeId || '',
      savedAt: d.savedAt || null,
    });
  } catch {
    return NextResponse.json({ projects: [], activeId: '', savedAt: null });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!Array.isArray(body.projects)) {
      return NextResponse.json({ ok: false, error: 'Érvénytelen adat (projects lista kell)' }, { status: 400 });
    }
    // kulcsok szűrése — biztonsági okból a szerver nem tárol API-kulcsot
    const safe = {
      projects: body.projects,
      activeId: typeof body.activeId === 'string' ? body.activeId : '',
      settings: typeof body.settings === 'object' && body.settings ? { provider: body.settings.provider, genre: body.settings.genre } : {},
      savedAt: new Date().toISOString(),
    };
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    // atomikus írás: előbb temp fájl, majd átnevezés
    const tmp = FILE + '.tmp';
    await fs.writeFile(tmp, JSON.stringify(safe, null, 1), 'utf-8');
    await fs.rename(tmp, FILE);
    return NextResponse.json({ ok: true, savedAt: safe.savedAt });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}
