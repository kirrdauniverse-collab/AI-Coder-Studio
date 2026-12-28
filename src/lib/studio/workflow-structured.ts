/* Kódstúdió — strukturált workflow-kimenetek (2. kör, 2. tétel)
 * A terv/feladatlista/paletta lépések szabad szöveg helyett validált JSON-t
 * adnak vissza (```json blokkban). Így a következő lépés gépileg használható
 * lényeget kap (kontextus-tömörítés), nem az egész prózát, és a felület is
 * meg tudja jeleníteni. Zod-sémákkal validálunk; hibás JSON esetén a lépés
 * eredménye szövegként megmarad, de strukturált adat nem készül — őszintén
 * jelezzük, nem kamuzzuk. */

import { z } from 'zod';
import { boundTextMiddle } from './ai';
import type { Project, WfStep } from './types';

export const planSchema = z.object({
  tipus: z.literal('terv'),
  cel: z.string().min(1),
  fo_funkciok: z.array(z.string()).default([]),
  kepernyok: z.array(z.string()).default([]),
  vezerles: z.string().optional(),
  nehezseg: z.string().optional(),
  stilus: z.string().optional(), // style bible röviden: látványvilág, nézet, körvonal, fény
  mechanika: z.string().optional(),
  palyak: z.array(z.string()).optional(),
  ellensegek: z.array(z.string()).optional(),
  jutalmak: z.array(z.string()).optional(),
  gyozes: z.string().optional(),
  vereseg: z.string().optional(),
  eszkozlista: z.array(z.string()).optional(),
  hanglista: z.array(z.string()).optional(),
  kodmodulok: z.array(z.string()).optional(),
  mentes: z.string().optional(),
  elfogadasi_lista: z.array(z.string()).optional(),
  jatekos_terv: z
    .object({
      billentyuzet: z.string().optional(),
      erintes: z.string().optional(),
      sebesseg: z.string().optional(),
      gyorsulas: z.string().optional(),
      frikcio: z.string().optional(),
      ugras_magassag: z.string().optional(),
      ugras_ido: z.string().optional(),
      utkozesek: z.string().optional(),
      kamera: z.string().optional(),
      ellenseg_viselkedes: z.string().optional(),
      serules: z.string().optional(),
      jutalmazas: z.string().optional(),
      nehezseg_iv: z.string().optional(),
    })
    .optional(),
});
export type PlanData = z.infer<typeof planSchema>;

export const tasksSchema = z.object({
  tipus: z.literal('feladatok'),
  feladatok: z
    .array(
      z.object({
        cim: z.string().min(1),
        tipus: z.enum(['terv', 'sztori', 'grafika', 'hang', 'kod', 'teszt']).catch('kod'),
        nagysag: z.enum(['kis', 'kozepes', 'nagy']).catch('kozepes'),
      })
    )
    .min(1),
});
export type TasksData = z.infer<typeof tasksSchema>;

export const paletteSchema = z.object({
  tipus: z.literal('paletta'),
  szinek: z
    .array(
      z.object({
        nev: z.string().min(1),
        hex: z.string().regex(/^#[0-9a-fA-F]{3,8}$/, 'hex színkód kell'),
        szerep: z.string().optional(),
      })
    )
    .min(1),
  stilus: z.string().optional(),
  stilus_bible: z.string().optional(), // egységes stílusleírás minden generált asszethez
});
export type PaletteData = z.infer<typeof paletteSchema>;

export type StructuredData = PlanData | TasksData | PaletteData;

const SCHEMAS = [planSchema, tasksSchema, paletteSchema] as const;

/** JSON-blokk kinyerése AI-válaszból: ```json ... ``` blokk, vagy a szövegben
 *  található első kiegyensúlyozott {...} objektum. */
export function extractJsonObject(text: string): unknown | null {
  const fenced = /```(?:json)?\s*\n([\s\S]*?)```/gi;
  let m: RegExpExecArray | null;
  while ((m = fenced.exec(text))) {
    try {
      const v = JSON.parse(m[1].trim()) as unknown;
      if (v && typeof v === 'object' && !Array.isArray(v)) return v;
    } catch {
      /* nem JSON — tovább */
    }
  }
  const start = text.indexOf('{');
  if (start < 0) return null;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(text.slice(start, i + 1)) as unknown;
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

/** Strukturált kimenet validálása. Csak akkor ad adatot, ha a JSON valamelyik
 *  ismert sémának (terv/feladatok/paletta) megfelel. */
export function parseStructured(text: string): StructuredData | null {
  const obj = extractJsonObject(text);
  if (!obj) return null;
  for (const schema of SCHEMAS) {
    const r = schema.safeParse(obj);
    if (r.success) return r.data as StructuredData;
  }
  return null;
}

/** Rövid, lényegi összefoglaló a strukturált adatból — ez megy tovább
 *  kontextusként a teljes próza helyett (tömörítés). */
export function structuredSummary(data: unknown): string {
  const d = data as StructuredData | null;
  if (!d || typeof d !== 'object') return '';
  if (d.tipus === 'terv') {
    const play = d.jatekos_terv;
    return [
      `TERV — cél: ${d.cel}`,
      d.mechanika ? `Mechanika: ${d.mechanika}` : '',
      d.fo_funkciok.length ? `Fő funkciók: ${d.fo_funkciok.join('; ')}` : '',
      d.palyak?.length ? `Pályák: ${d.palyak.join('; ')}` : '',
      d.ellensegek?.length ? `Ellenségek: ${d.ellensegek.join('; ')}` : '',
      d.jutalmak?.length ? `Jutalmak: ${d.jutalmak.join('; ')}` : '',
      d.gyozes ? `Győzelem: ${d.gyozes}` : '',
      d.vereseg ? `Vereség: ${d.vereseg}` : '',
      d.kepernyok.length ? `Képernyők: ${d.kepernyok.join('; ')}` : '',
      d.vezerles ? `Vezérlés: ${d.vezerles}` : '',
      play?.billentyuzet || play?.erintes
        ? `Vezérlés: billentyűzet — ${play.billentyuzet || 'nincs rögzítve'}; érintés — ${play.erintes || 'nincs rögzítve'}`
        : '',
      play?.sebesseg || play?.gyorsulas || play?.frikcio
        ? `Mozgás: sebesség — ${play.sebesseg || 'nincs rögzítve'}; gyorsulás — ${play.gyorsulas || 'nincs rögzítve'}; súrlódás — ${play.frikcio || 'nincs rögzítve'}`
        : '',
      play?.ugras_magassag || play?.ugras_ido
        ? `Ugrás: ${play.ugras_magassag || 'magasság nincs rögzítve'}; idő: ${play.ugras_ido || 'nincs rögzítve'}`
        : '',
      play?.utkozesek ? `Ütközések: ${play.utkozesek}` : '',
      play?.kamera ? `Kamera: ${play.kamera}` : '',
      play?.ellenseg_viselkedes ? `Ellenségviselkedés: ${play.ellenseg_viselkedes}` : '',
      play?.jutalmazas ? `Jutalmazás: ${play.jutalmazas}` : '',
      play?.nehezseg_iv ? `Nehézségi ív: ${play.nehezseg_iv}` : '',
      d.nehezseg ? `Nehézség: ${d.nehezseg}` : '',
      d.eszkozlista?.length ? `Eszközök: ${d.eszkozlista.join('; ')}` : '',
      d.hanglista?.length ? `Hangok: ${d.hanglista.join('; ')}` : '',
      d.kodmodulok?.length ? `Kódmodulok: ${d.kodmodulok.join('; ')}` : '',
      d.mentes ? `Mentés: ${d.mentes}` : '',
      d.elfogadasi_lista?.length ? `Elfogadás: ${d.elfogadasi_lista.join('; ')}` : '',
      d.stilus ? `Style bible: ${d.stilus}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }
  if (d.tipus === 'feladatok') {
    return 'FELADATOK:\n' + d.feladatok.map((f, i) => `${i + 1}. [${f.tipus}/${f.nagysag}] ${f.cim}`).join('\n');
  }
  if (d.tipus === 'paletta') {
    return (
      'PALETTA: ' +
      d.szinek.map((s) => `${s.nev} ${s.hex}${s.szerep ? ' (' + s.szerep + ')' : ''}`).join(', ') +
      (d.stilus ? `\nStílus: ${d.stilus}` : '') +
      (d.stilus_bible ? `\nStyle bible: ${d.stilus_bible}` : '')
    );
  }
  return '';
}

/** Tokenbecslés: magyar szövegre/kódra ~3,5 karakter/token közelítés.
 *  Becslés, nem mérés — a felületen is így jelöljük. */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.max(1, Math.round(text.length / 3.5));
}

/** Workflow-kontextus építése tömörítve: strukturált lépésnél csak a lényegi
 *  összefoglaló, kódlépésnél csak jelzés (a kód külön, projektként megy),
 *  egyébként korlátozott hosszúságú eredmény. */
export function buildWfContext(steps: WfStep[], uptoIndex: number): string {
  const parts: string[] = [];
  for (let i = 0; i < uptoIndex && i < steps.length; i++) {
    const s = steps[i];
    if (s.status !== 'done' || !s.result) continue;
    const summary = s.structured ? structuredSummary(s.structured) : '';
    if (summary) {
      parts.push(`--- ${i + 1}. lépés (strukturált lényeg) ---\n${summary}`);
    } else if (s.kind === 'code' || /```/.test(s.result)) {
      // kód: a teljes kód nem ismétlődik kontextusként (a projektkód külön megy),
      // csak a kód körüli magyarázat lényege
      const prose = s.result.replace(/```[\s\S]*?```/g, '[kódblokk a projektben]').trim();
      parts.push(`--- ${i + 1}. lépés eredménye ---\n${boundTextMiddle(prose, 1500, 'lépéseredmény')}`);
    } else {
      parts.push(`--- ${i + 1}. lépés eredménye ---\n${boundTextMiddle(s.result, 3000, 'lépéseredmény')}`);
    }
  }
  return parts.join('\n\n');
}

/** Többfájlos projekt-kontextus a promptba (2. kör, 5. tétel).
 *  Korábban a modell csak egyetlen fájlt látott (files[0] / aktív), a többi
 *  létezéséről sem tudott. Most: fájllista + aktív fájl teljes tartalma +
 *  a többi fájl korlátozott tartalma, összkerettel. */
export function projectContext(p: Project, maxChars = 30000): string {
  const active = p.files.find((f) => f.id === p.activeFileId) || p.files[0];
  const list = p.files
    .map((f) => `- ${f.name} (${f.lang}, ${f.code.length} karakter)${active && f.id === active.id ? ' ← AKTÍV' : ''}`)
    .join('\n');
  const head = `A projekt fájljai (${p.files.length} db):\n${list}\n`;
  if (!active) return head;
  const others = p.files.filter((f) => f.id !== active.id);
  const activeBudget = Math.max(4000, Math.floor(maxChars * (others.length ? 0.6 : 1)));
  let out = head + `\nAktív fájl (${active.name}):\n\`\`\`${active.lang} ${active.name}\n${boundTextMiddle(active.code, activeBudget, 'aktív fájl')}\n\`\`\``;
  if (others.length) {
    const perFile = Math.max(800, Math.floor((maxChars - activeBudget) / others.length));
    for (const f of others) {
      out += `\n\nTársfájl (${f.name}):\n\`\`\`${f.lang} ${f.name}\n${boundTextMiddle(f.code, perFile, f.name)}\n\`\`\``;
    }
  }
  out +=
    '\n\nHa kódot módosítasz, a kódblokk nyelve után írd a célfájl útvonalát (pl. ```html index.html), hogy a megfelelő fájlba kerüljön. Útvonal nélküli kódblokk az AKTÍV fájlba kerül.';
  return out;
}

/** Strukturált kimenetet kérő utasítás a megfelelő lépéstípusokhoz.
 *  A gyártósor-sablonok promptjaiba épül be, de kézi lépésnél is felismerjük
 *  a kulcsszavak alapján. Csak szöveges lépésre jár: a grafika/hang/kód
 *  lépés promptjában is előfordul a „grafika”/„paletta” szó (pl. a Mario
 *  benchmark képlépése), de ott az IMAGE:/SOUND: sorok, illetve a kód a
 *  kimenet — egy ráakasztott paletta-JSON csak zavarná a modellt és a
 *  parsereket (2026-12-15 Mario-futás). */
export function structuredInstruction(prompt: string, kind?: string): string {
  if (kind && kind !== 'text') return '';
  const p = prompt.toLowerCase();
  // Sorrend számít: a tervprompt is említi a grafikai asszeteket, a
  // palettaprompt a tervet — a konkrétabb jel (tervez/terv:, paletta)
  // dönt, nem az első előforduló kulcsszó.
  if (/feladat.*bont|feladatlista/.test(p)) {
    return '\n\nA válasz végén adj egy ```json blokkot pontosan ebben a formában: {"tipus":"feladatok","feladatok":[{"cim":"...","tipus":"grafika","nagysag":"kozepes"}]} — tipus: terv|sztori|grafika|hang|kod|teszt, nagysag: kis|kozepes|nagy.';
  }
  if (/tervez|koncepció|terv:/.test(p) && !/kódolás|írd meg/.test(p)) {
    if (p.includes('"tipus":"terv"')) {
      return '\n\nA "tipus":"terv" JSON-blokkban kövesd a fenti részletes mezőket, különösen a jatekos_terv és az elfogadasi_lista részt; ne cseréld le őket egy rövidebb sémára.';
    }
    return '\n\nA válasz végén adj egy ```json blokkot pontosan ebben a formában: {"tipus":"terv","cel":"...","fo_funkciok":["..."],"kepernyok":["..."],"vezerles":"...","nehezseg":"...","stilus":"style bible: látványvilág, nézet, körvonal, fény"}.';
  }
  if (/palett[aá]|szín|grafika/.test(p) && !/kódolás|írd meg a teljes/.test(p)) {
    if (p.includes('"tipus":"paletta"')) {
      return '\n\nA "tipus":"paletta" JSON-blokkban a stilus_bible rögzítse a fényirányt, körvonalat, nézőpontot, részletességet, háttérrétegeket, szereplőarányokat és felületet.';
    }
    return '\n\nA válasz végén adj egy ```json blokkot pontosan ebben a formában: {"tipus":"paletta","szinek":[{"nev":"háttér","hex":"#101828","szerep":"háttér"}],"stilus":"rövid stílusleírás","stilus_bible":"egységes stílus minden asszethez: nézet, körvonal, fény, részletesség"} — a hex kódok valódiak legyenek, és minden képprompt ezt a style bible-t kövesse.';
  }
  return '';
}

export function findPlan(steps: WfStep[], uptoIndex: number): PlanData | null {
  for (let i = Math.min(uptoIndex, steps.length) - 1; i >= 0; i--) {
    const step = steps[i];
    const data = step.structured ? (step.structured as StructuredData) : parseStructured(step.result);
    if (data?.tipus === 'terv') return data;
  }
  return null;
}

export function playabilityImplementationInstruction(plan: PlanData): string {
  return `\n\nA korábbi játékszervezési tervet kötelező követned. A kódlépés eredménye a terv mezői ellen is validálódik: ${structuredSummary(plan)}`;
}

export function validatePlayabilityCompliance(plan: PlanData, code: string): string[] {
  const errors: string[] = [];
  const play = plan.jatekos_terv;
  const requirePattern = (present: boolean, label: string, re: RegExp) => {
    if (present && !re.test(code)) errors.push(`Terv-eltérés: a kód nem valósítja meg a tervben rögzített ${label} elemet.`);
  };
  requirePattern(!!plan.vezerles || !!play?.billentyuzet, 'billentyűzetes vezérlés', /keydown|keyup|keyCode|keys\s*\[/i);
  requirePattern(!!play?.erintes, 'érintéses vezérlés', /touchstart|touchmove|pointerdown|onclick|ontouch/i);
  requirePattern(!!play?.sebesseg, 'mozgási sebesség', /speed|sebess|velocity|vx|vy/i);
  requirePattern(!!play?.gyorsulas, 'gyorsulás', /accel|gyorsul|gravit|vy\s*\+=/i);
  requirePattern(!!play?.frikcio, 'súrlódás', /friction|frikcio|surlod|drag/i);
  requirePattern(!!play?.ugras_magassag, 'ugrásmagasság', /jump|ugras|jumpCut|vy\s*\*=/i);
  requirePattern(!!play?.ugras_ido, 'ugrás időzítés', /coyote|jumpBuffer|jump.?buffer|ugras.?puffer/i);
  requirePattern(!!play?.utkozesek, 'ütközéskezelés', /collis|utkozes|ütköz|solid|tileAt|aabb|rect/i);
  requirePattern(!!play?.kamera, 'kamera', /camera|camX|scrollX|kamera/i);
  requirePattern(!!play?.ellenseg_viselkedes || !!plan.ellensegek?.length, 'ellenségviselkedés', /enemy|enemies|ellens|monster|ai\b/i);
  requirePattern(!!play?.jutalmazas || !!plan.jutalmak?.length, 'jutalmazás', /coin|erme|pont|score|reward|jutalmaz/i);
  requirePattern(!!plan.gyozes, 'győzelmi feltétel', /gyoz|győz|win|victory|goal|cél/i);
  requirePattern(!!plan.vereseg, 'vereségi feltétel', /veres|lose|game ?over|halál|halal|lives/i);
  return errors;
}
