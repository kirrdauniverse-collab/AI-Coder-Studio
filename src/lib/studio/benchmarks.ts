/* Kódstúdió — minőségi benchmarkok (3. kör).
 *
 * Sanyi mércéje: egy FPS érje el a DOOM szintjét, egy platformer a Super
 * Mario szintjét. A lényeg: az AI az ötletből maga alkotja meg a keretet
 * (terv, grafika, hang, kód) — nem kész sablont paraméterez. Ezért itt
 * NINCS kézzel írt benchmark-játék: csak a mérce (prompt-sor + elfogadási
 * lista) és egy füstteszt-validátor van. A stub-futás kizárólag a csővezeték
 * (harness) bekötésének tesztelésére szolgál, nem játék.
 *
 * Őszinte korlát: a validateBenchmarkOutput funkció-regexei füstjelzések,
 * nem bizonyítékok. Azt mutatják, hogy a kód egyáltalán említi a HUD-ot,
 * ellenséget stb. — hogy az tényleg működik-e, azt a kézi elfogadási lista
 * és a screenshot-kritika dönti el. */

import { parseStructured } from './workflow-structured';

export type BenchmarkId = 'doom-fps' | 'mario-platformer';
export type BenchmarkStepKind = 'text' | 'code' | 'image' | 'sound';

export interface BenchmarkStep {
  kind: BenchmarkStepKind;
  title: string;
  prompt: string;
}

export interface AcceptanceItem {
  id: string;
  label: string;
  check: 'auto' | 'manual';
}

export interface BenchmarkDef {
  id: BenchmarkId;
  name: string;
  emoji: string;
  /** A felhasználói ötlet szövege, ahogy Sanyi beírná. */
  ideaPrompt: string;
  workflowSteps: BenchmarkStep[];
  acceptance: AcceptanceItem[];
}

const IMAGE_FORMAT_NOTE =
  'Minden képhez pontosan egy sort adj ebben a formában: IMAGE: fajlnev.jpg | szerep magyarul | English image prompt. ' +
  'A képpromptok angolul legyenek. A sprite-okat sprite sheet formában kérd: egyenletes rácsban elrendezett képkockák, ' +
  'teljesen egyszínű, sima magenta (#FF00FF) háttérrel, árnyék és szöveg nélkül — így a háttér később átlátszóvá kulcsolható. ' +
  'Minden prompt kövesse a style bible-t (ugyanaz a nézet, körvonal, fény és részletesség), hogy a készlet egységes legyen.';

const SOUND_FORMAT_NOTE =
  'Minden hanghoz pontosan egy sort adj ebben a formában: SOUND: fajlnev.wav | tipus | frekvencia. ' +
  'A tipus a következők egyike legyen: ugras, pont, talalat, vesztes, gyozelem, katt, robbanas, loves. ' +
  'A kód később assets/<fajlnev> hivatkozással játssza le őket.';

export const BENCHMARKS: BenchmarkDef[] = [
  {
    id: 'doom-fps',
    name: 'DOOM-szintű FPS',
    emoji: '👹',
    ideaPrompt:
      'Készíts egy DOOM-szintű FPS játékot egyetlen HTML fájlban: textúrázott falak és padló, nyitható ajtók, ' +
      'animált sprite-ellenségek, fegyver visszarúgással, HUD élettel és lőszerrel, hangok, és egy végigjátszható pálya céllal.',
    workflowSteps: [
      {
        kind: 'text',
        title: 'Terv (strukturált)',
        prompt:
          'Tervezd meg egy DOOM-szintű FPS játék keretét egyetlen HTML fájlra. Ne sablont paraméterezz: az ötletből ' +
          'alkosd meg a szerkezetet — raycasting vagy valódi 3D renderelés, pályaelrendezés szobákkal és ajtókkal, ' +
          'ellenségtípusok viselkedéssel, fegyver, HUD, győzelmi feltétel. Sorold fel a szükséges grafikai és hang-asszeteket is. ' +
          'A válasz végén adj egy ```json blokkot pontosan ebben a formában: ' +
          '{"tipus":"terv","cel":"...","fo_funkciok":["..."],"kepernyok":["..."],"vezerles":"WASD + egér","nehezseg":"...","stilus":"style bible: látványvilág, nézet, körvonal, fény"}.',
      },
      {
        kind: 'text',
        title: 'Paletta és style bible',
        prompt:
          'A terv alapján készíts színpalettát és style bible-t a DOOM-szintű FPS-hez: sötét, kontrasztos, ' +
          'retro sci-fi/horror hangulat, egységes nézet és körvonal minden sprite-on, textúrákhoz illő színek. ' +
          'A válasz végén adj egy ```json blokkot pontosan ebben a formában: ' +
          '{"tipus":"paletta","szinek":[{"nev":"háttér","hex":"#101828","szerep":"háttér"}],"stilus":"rövid stílusleírás",' +
          '"stilus_bible":"egységes stílus minden asszethez: nézet, körvonal, fény, részletesség"} — a hex kódok valódiak legyenek.',
      },
      {
        kind: 'image',
        title: 'Grafika (textúrák + sprite-ok)',
        prompt:
          'Készítsd el a DOOM-szintű FPS grafikai asszetkészletét a style bible alapján. Szükséges legalább: ' +
          'faltextúra (varratmentesen csempézhető), padlótextúra, ajtótextúra, legalább két animált ellenség-sprite ' +
          'sprite sheet formában (séta- és támadásképkockák), kézben tartott fegyver sprite visszarúgás-képkockával, ' +
          'lőszer- és élet-felvehető tárgy. ' + IMAGE_FORMAT_NOTE +
          ' A textúrák kivételesen töltsék ki a teljes képet (seamless tileable texture), háttérkulcsolás nélkül.',
      },
      {
        kind: 'sound',
        title: 'Hangok',
        prompt:
          'Készítsd el a DOOM-szintű FPS hangkészletét: lövés, találat/ellenség-sebzés, ellenség-halál, ajtónyitás, ' +
          'felvehető tárgy, játékos-sebzés, győzelem. ' + SOUND_FORMAT_NOTE,
      },
      {
        kind: 'code',
        title: 'Kód (keret + játék)',
        prompt:
          'Írd meg a teljes DOOM-szintű FPS-t egyetlen HTML fájlban, a terv, a style bible és a kész asszetek alapján. ' +
          'Az asszetekre assets/<fajlnev> formában hivatkozz, és csak olyan fájlra hivatkozz, ami tényleg elkészült. ' +
          'Kötelező elemek: textúrázott falak és padló (nem egyszínű felületek), nyitható ajtók, animált sprite-ellenségek ' +
          'mozgással és támadással, fegyver lövéssel és visszarúgással (recoil), HUD élet- és lőszerkijelzéssel, ' +
          'hangok minden fontos eseményre, egy végigjátszható pálya egyértelmű céllal (pl. kijárat vagy kapcsoló), ' +
          'vereség- és győzelemképernyő. WASD + egér irányítás, pointer lock. A kód legyen hibátlan: konzolhiba nélkül fusson, ' +
          'hiányzó asszet ne törje meg a játékot.',
      },
      {
        kind: 'text',
        title: 'Kritikus / teszt',
        prompt:
          'Légy szigorú kritikus: vizsgáld meg a kész FPS kódját és a csatolt képernyőképet a DOOM-mérce alapján. ' +
          'Ellenőrizd: textúrázottak-e a falak és a padló, működnek-e az ajtók, animáltak-e az ellenségek, van-e fegyver ' +
          'visszarúgással, látszik-e a HUD élettel és lőszerrel, szólnak-e a hangok, végigjátszható-e a pálya céllal, ' +
          'van-e hiányzó asszet vagy konzolhiba. Minden hibához adj konkrét javítási utasítást, és pontozd 1–10 skálán, ' +
          'mennyire közelíti a DOOM szintjét. Ne udvariaskodj: a hiányosságot nevezd nevén.',
      },
    ],
    acceptance: [
      { id: 'textured-walls-floor', label: 'Textúrázott falak és padló (nem egyszínű felületek)', check: 'manual' },
      { id: 'doors', label: 'Nyitható ajtók működnek', check: 'manual' },
      { id: 'animated-enemies', label: 'Animált sprite-ellenségek mozognak és támadnak', check: 'manual' },
      { id: 'weapon-recoil', label: 'Fegyver lövéssel és visszarúgással (recoil)', check: 'manual' },
      { id: 'hud-health-ammo', label: 'HUD élet- és lőszerkijelzéssel', check: 'auto' },
      { id: 'sounds', label: 'Hangok a fontos eseményekre (lövés, találat, ajtó)', check: 'auto' },
      { id: 'completable-level', label: 'Végigjátszható pálya egyértelmű céllal', check: 'manual' },
      { id: 'no-missing-assets', label: 'Nincs hiányzó asszet-hivatkozás', check: 'auto' },
      { id: 'no-console-errors', label: 'Nincs konzolhiba futás közben', check: 'manual' },
    ],
  },
  {
    id: 'mario-platformer',
    name: 'Super Mario-szintű platformer',
    emoji: '🍄',
    ideaPrompt:
      'Készíts egy Super Mario-szintű platformer játékot egyetlen HTML fájlban: csempealapú pálya, parallax háttér, ' +
      'animált hős és ellenségek, jó ugrásfizika, érmék és blokkok, hosszú vagy több pálya, hangok és zene, cél a pálya végén.',
    workflowSteps: [
      {
        kind: 'text',
        title: 'Terv (strukturált)',
        prompt:
          'Tervezd meg egy Super Mario-szintű platformer keretét egyetlen HTML fájlra. Ne sablont paraméterezz: az ötletből ' +
          'alkosd meg a szerkezetet — csempealapú (tile) pályarendszer, kamera-követés, parallax háttérrétegek, ' +
          'ugrásfizika (coyote time, változó ugrásmagasság), ellenségek, érmék, üthető blokkok, pályavégi cél, ' +
          'hosszú vagy több pálya. Sorold fel a szükséges grafikai és hang-asszeteket is. ' +
          'A válasz végén adj egy ```json blokkot pontosan ebben a formában: ' +
          '{"tipus":"terv","cel":"...","fo_funkciok":["..."],"kepernyok":["..."],"vezerles":"nyilak + szóköz","nehezseg":"...","stilus":"style bible: látványvilág, nézet, körvonal, fény"}.',
      },
      {
        kind: 'text',
        title: 'Paletta és style bible',
        prompt:
          'A terv alapján készíts színpalettát és style bible-t a Mario-szintű platformerhez: vidám, élénk színek, ' +
          'oldalnézet, egységes körvonal és fény minden sprite-on és csempén. ' +
          'A válasz végén adj egy ```json blokkot pontosan ebben a formában: ' +
          '{"tipus":"paletta","szinek":[{"nev":"ég","hex":"#5c94fc","szerep":"háttér"}],"stilus":"rövid stílusleírás",' +
          '"stilus_bible":"egységes stílus minden asszethez: nézet, körvonal, fény, részletesség"} — a hex kódok valódiak legyenek.',
      },
      {
        kind: 'image',
        title: 'Grafika (sprite-ok + csempék + háttér)',
        prompt:
          'Készítsd el a Mario-szintű platformer grafikai asszetkészletét a style bible alapján. Szükséges legalább: ' +
          'animált hős sprite sheet (állás, futás, ugrás képkockákkal), legalább két animált ellenség-sprite sheet, ' +
          'csempekészlet (talaj, tégla, kérdés-blokk, cső), érme sprite, parallax háttérrétegek (távoli hegyek/felhők ' +
          'és közelebbi dombok külön képként). ' + IMAGE_FORMAT_NOTE,
      },
      {
        kind: 'sound',
        title: 'Hangok és zene',
        prompt:
          'Készítsd el a Mario-szintű platformer hangkészletét: ugrás, érme-felvétel, ellenség-legyőzés, sebzés/halál, ' +
          'blokk-ütés, pálya-teljesítés győzelmi hang. ' + SOUND_FORMAT_NOTE +
          ' A háttérzenét a kód WebAudio-val, procedurálisan szólaltassa meg — erre külön sor nem kell, de a tervben szerepeljen.',
      },
      {
        kind: 'code',
        title: 'Kód (keret + játék)',
        prompt:
          'Írd meg a teljes Mario-szintű platformert egyetlen HTML fájlban, a terv, a style bible és a kész asszetek alapján. ' +
          'Az asszetekre assets/<fajlnev> formában hivatkozz, és csak olyan fájlra hivatkozz, ami tényleg elkészült. ' +
          'Kötelező elemek: csempealapú (tile) pálya, parallax háttér, animált hős és ellenségek, jó ugrásfizika ' +
          '(coyote time és változó ugrásmagasság a gombnyomás hosszától függően), érmék és üthető blokkok, ' +
          'hosszú vagy több pálya, hangok és procedurális háttérzene, egyértelmű cél a pálya végén (zászló/kijárat), ' +
          'pont- és életszámláló HUD. A kód legyen hibátlan: konzolhiba nélkül fusson, hiányzó asszet ne törje meg a játékot.',
      },
      {
        kind: 'text',
        title: 'Kritikus / teszt',
        prompt:
          'Légy szigorú kritikus: vizsgáld meg a kész platformer kódját és a csatolt képernyőképet a Super Mario-mérce alapján. ' +
          'Ellenőrizd: csempealapú-e a pálya, van-e parallax háttér, animált-e a hős és az ellenség, jó-e az ugrásfizika ' +
          '(coyote time, változó ugrásmagasság), vannak-e érmék és blokkok, elég hosszú-e a pálya vagy több pálya van-e, ' +
          'szólnak-e a hangok és a zene, elérhető-e a cél, van-e hiányzó asszet vagy konzolhiba. Minden hibához adj konkrét ' +
          'javítási utasítást, és pontozd 1–10 skálán, mennyire közelíti a Super Mario szintjét. Ne udvariaskodj.',
      },
    ],
    acceptance: [
      { id: 'tile-level', label: 'Csempealapú (tile) pálya', check: 'auto' },
      { id: 'parallax', label: 'Parallax háttér', check: 'manual' },
      { id: 'animated-hero-enemies', label: 'Animált hős és ellenségek', check: 'manual' },
      { id: 'jump-physics', label: 'Jó ugrásfizika (coyote time, változó ugrásmagasság)', check: 'manual' },
      { id: 'coins-blocks', label: 'Érmék és üthető blokkok', check: 'auto' },
      { id: 'long-or-multi-level', label: 'Hosszú pálya vagy több pálya', check: 'manual' },
      { id: 'sounds-music', label: 'Hangok és háttérzene', check: 'auto' },
      { id: 'goal', label: 'Elérhető cél a pálya végén', check: 'manual' },
      { id: 'no-missing-assets', label: 'Nincs hiányzó asszet-hivatkozás', check: 'auto' },
      { id: 'no-console-errors', label: 'Nincs konzolhiba futás közben', check: 'manual' },
    ],
  },
];

export function benchmarkById(id: BenchmarkId): BenchmarkDef {
  const def = BENCHMARKS.find((b) => b.id === id);
  if (!def) throw new Error('Ismeretlen benchmark: ' + id);
  return def;
}

/* ------------------------------------------------------------------ */
/* Validálás — füstteszt, nem bizonyíték                               */
/* ------------------------------------------------------------------ */

export interface BenchmarkOutputInput {
  planText?: string;
  code: string;
  assetNames: string[];
  manifestRoles?: string[];
}

export interface BenchmarkValidation {
  passed: string[];
  failed: string[];
  warnings: string[];
}

/** Minimális kódméret: ennél rövidebb kód biztosan nem DOOM/Mario-szint. */
export const MIN_BENCHMARK_CODE_CHARS = 2000;

/** Funkció-füstjelzések: a kód említi-e egyáltalán az elemet (HU/EN). */
const FEATURE_PATTERNS: Record<BenchmarkId, { id: string; label: string; re: RegExp }[]> = {
  'doom-fps': [
    { id: 'feature-hud', label: 'HUD', re: /\bhud\b|életcsík|health ?bar|status ?bar/i },
    { id: 'feature-health', label: 'élet (health)', re: /health|élet|eletero|életerő|hp\b/i },
    { id: 'feature-ammo', label: 'lőszer (ammo)', re: /ammo|lőszer|loszer|töltény|tolteny/i },
    { id: 'feature-weapon', label: 'fegyver (weapon/recoil)', re: /weapon|fegyver|shotgun|puska|recoil|visszarúg|visszarug/i },
    { id: 'feature-enemy', label: 'ellenség (enemy)', re: /enemy|enemies|ellenség|ellenseg|szörny|szorny|demon|monster/i },
    { id: 'feature-door', label: 'ajtó (door)', re: /\bdoor|ajtó|ajto/i },
  ],
  'mario-platformer': [
    { id: 'feature-tile', label: 'csempe/tile pálya', re: /\btile|csempe|térkép|terkep|level ?map|tilemap/i },
    { id: 'feature-parallax', label: 'parallax háttér', re: /parallax|parallaxis|háttérréteg|hatterréteg|background ?layer/i },
    { id: 'feature-coin', label: 'érme (coin)', re: /coin|érme|erme|aranypénz/i },
    { id: 'feature-jump', label: 'ugrásfizika (jump/coyote)', re: /jump|ugr|coyote|gravit/i },
    { id: 'feature-enemy', label: 'ellenség (enemy)', re: /enemy|enemies|ellenség|ellenseg|szörny|szorny|monster|goomba/i },
  ],
};

/** Asszet-hivatkozások kinyerése a kódból: assets/<név>, asset://<név>,
 *  {{asset:<név>}}, illetve idézőjeles fájlnevek ismert kiterjesztéssel. */
export function extractAssetRefs(code: string): string[] {
  const refs = new Set<string>();
  const add = (raw: string) => {
    const name = raw.split('/').pop()?.trim();
    if (name) refs.add(name);
  };
  for (const m of code.matchAll(/(?:assets\/|asset:\/\/|\{\{asset:)([A-Za-z0-9._-]+)/g)) add(m[1]);
  for (const m of code.matchAll(/['"`]([A-Za-z0-9._-]+\.(?:png|jpe?g|svg|gif|webp|wav|mp3|ogg))['"`]/gi)) add(m[1]);
  return [...refs];
}

export function validateBenchmarkOutput(def: BenchmarkDef, input: BenchmarkOutputInput): BenchmarkValidation {
  const passed: string[] = [];
  const failed: string[] = [];
  const warnings: string[] = [
    'A funkció-regexek csak füstjelzések: azt mutatják, hogy a kód említi az elemet, nem azt, hogy működik is. ' +
      'A valódi mércét a kézi elfogadási lista és a képernyőkép-kritika adja.',
  ];
  const code = input.code || '';

  if (code.trim().length > 0) passed.push('code-present');
  else failed.push('code-present');

  if (code.length >= MIN_BENCHMARK_CODE_CHARS) passed.push('code-sizeable');
  else {
    failed.push('code-sizeable');
    warnings.push(
      `A kód csak ${code.length} karakter (minimum ${MIN_BENCHMARK_CODE_CHARS}) — ekkora kódból nem lesz ${def.name}.`,
    );
  }

  const known = new Set(input.assetNames.map((n) => n.split('/').pop() || n));
  const refs = extractAssetRefs(code);
  const missing = refs.filter((r) => !known.has(r));
  if (missing.length === 0) passed.push('no-missing-assets');
  else {
    failed.push('no-missing-assets');
    warnings.push('Hiányzó asszet-hivatkozások a kódban: ' + missing.join(', '));
  }
  if (refs.length === 0) {
    warnings.push('A kód egyetlen asszetre sem hivatkozik — a grafika/hang lépés eredménye nem épült be.');
  }

  for (const f of FEATURE_PATTERNS[def.id]) {
    if (f.re.test(code)) passed.push(f.id);
    else {
      failed.push(f.id);
      warnings.push(`A kód nem említi: ${f.label} — valószínűleg hiányzik (füstjelzés, kézzel ellenőrizendő).`);
    }
  }

  const soundRef = /\.(wav|mp3|ogg)\b|new Audio|AudioContext|playSound|lejátsz|lejatsz/i.test(code);
  if (soundRef) passed.push('sounds-referenced');
  else {
    failed.push('sounds-referenced');
    warnings.push('A kód nem hivatkozik hangra (nincs .wav/.mp3, Audio vagy WebAudio) — a hanglépés nem épült be.');
  }

  if (input.planText !== undefined) {
    const plan = parseStructured(input.planText);
    if (plan && plan.tipus === 'terv') passed.push('plan-json');
    else {
      failed.push('plan-json');
      warnings.push(
        plan
          ? 'A tervszövegben van strukturált JSON, de nem "terv" típusú.'
          : 'A tervszövegben nincs érvényes strukturált terv-JSON (```json blokk, tipus:"terv").',
      );
    }
  }

  if (input.manifestRoles !== undefined) {
    if (input.manifestRoles.filter((r) => r.trim()).length > 0) passed.push('manifest-roles');
    else {
      failed.push('manifest-roles');
      warnings.push('Az asszet-manifest szerepei üresek — a kód nem tudja, melyik asszet mire való.');
    }
  }

  const manual = def.acceptance.filter((a) => a.check === 'manual').length;
  warnings.push(`Kézzel ellenőrizendő elfogadási pontok: ${manual} db (lásd a benchmark elfogadási listáját).`);

  return { passed, failed, warnings };
}

/* ------------------------------------------------------------------ */
/* Stub-futás — CSAK a harness bekötésének füsttesztjére, nem játék    */
/* ------------------------------------------------------------------ */

export interface StubBenchmarkRun {
  planText: string;
  paletteText: string;
  imageSpecsText: string;
  soundSpecsText: string;
  code: string;
  assetNames: string[];
  manifestRoles: string[];
}

const STUB_ASSETS: Record<BenchmarkId, { images: [string, string, string][]; sounds: [string, string, number][] }> = {
  'doom-fps': {
    images: [
      ['fal-textura.jpg', 'faltextúra', 'seamless tileable dark sci-fi metal wall texture, rivets and warning stripes, full frame'],
      ['padlo-textura.jpg', 'padlótextúra', 'seamless tileable dark metal floor plates texture, full frame'],
      ['ajto.jpg', 'ajtó', 'heavy sci-fi sliding door texture, full frame, centered'],
      ['szorny-sprite.jpg', 'ellenség sprite', 'demon monster sprite sheet, 4 walk frames and 2 attack frames in a grid, solid flat magenta background #FF00FF, no shadow, no text'],
      ['fegyver.jpg', 'fegyver', 'first person shotgun view sprite sheet, idle and recoil frames, solid flat magenta background #FF00FF, no shadow, no text'],
      ['loszer.jpg', 'lőszer-felvehető', 'ammo box pickup sprite, solid flat magenta background #FF00FF, no shadow, no text'],
    ],
    sounds: [
      ['loves.wav', 'loves', 160],
      ['talalat.wav', 'talalat', 220],
      ['ajto-nyitas.wav', 'katt', 90],
      ['gyozelem.wav', 'gyozelem', 523],
    ],
  },
  'mario-platformer': {
    images: [
      ['hos-sprite.jpg', 'főhős sprite', 'cute plumber hero sprite sheet, idle run and jump frames in a grid, side view, solid flat magenta background #FF00FF, no shadow, no text'],
      ['ellenseg-sprite.jpg', 'ellenség sprite', 'round mushroom enemy sprite sheet, walk frames in a grid, side view, solid flat magenta background #FF00FF, no shadow, no text'],
      ['csempe-keszlet.jpg', 'csempekészlet', 'platformer tile set sprite sheet, ground brick question block and pipe tiles in a grid, solid flat magenta background #FF00FF, no shadow, no text'],
      ['erme.jpg', 'érme', 'spinning gold coin sprite sheet, 4 frames in a row, solid flat magenta background #FF00FF, no shadow, no text'],
      ['hatter-hegyek.jpg', 'parallax háttér', 'layered green hills and clouds parallax background, side view, full frame, no characters'],
    ],
    sounds: [
      ['ugras.wav', 'ugras', 440],
      ['erme.wav', 'pont', 988],
      ['talalat.wav', 'talalat', 220],
      ['gyozelem.wav', 'gyozelem', 523],
    ],
  },
};

/** Determinisztikus stub-kimenetek a harness füsttesztjéhez.
 *  A kód szándékosan NEM játszható játék: helykitöltő váz, ami a funkció-
 *  szavakat és az asszet-hivatkozásokat tartalmazza, hogy a validátor
 *  bekötése ellenőrizhető legyen valódi modellhívás nélkül. */
export function stubBenchmarkRun(def: BenchmarkDef): StubBenchmarkRun {
  const assets = STUB_ASSETS[def.id];
  const assetNames = [...assets.images.map((i) => i[0]), ...assets.sounds.map((s) => s[0])];
  const manifestRoles = [...assets.images.map((i) => i[1]), ...assets.sounds.map((s) => 'hang: ' + s[1])];

  const planText =
    'STUB TERV — nem valódi modellkimenet, csak a harness füsttesztjéhez.\n```json\n' +
    JSON.stringify({
      tipus: 'terv',
      cel: def.ideaPrompt,
      fo_funkciok: def.acceptance.map((a) => a.label),
      kepernyok: ['menü', 'játék', 'győzelem', 'vereség'],
      vezerles: def.id === 'doom-fps' ? 'WASD + egér' : 'nyilak + szóköz',
      nehezseg: 'közepes',
      stilus: 'style bible: egységes nézet, körvonal, fény minden asszeten',
    }) +
    '\n```';

  const paletteText =
    'STUB PALETTA — nem valódi modellkimenet.\n```json\n' +
    JSON.stringify({
      tipus: 'paletta',
      szinek: [
        { nev: 'háttér', hex: '#101828', szerep: 'háttér' },
        { nev: 'kiemelés', hex: '#e33f2e', szerep: 'kiemelés' },
      ],
      stilus: 'stub stílus',
      stilus_bible: 'egységes nézet, körvonal, fény, részletesség minden asszeten',
    }) +
    '\n```';

  const imageSpecsText = assets.images.map(([name, role, prompt]) => `IMAGE: ${name} | ${role} | ${prompt}`).join('\n');
  const soundSpecsText = assets.sounds.map(([name, kind, freq]) => `SOUND: ${name} | ${kind} | ${freq}`).join('\n');

  const featureLines =
    def.id === 'doom-fps'
      ? [
          '// HUD: health (élet) és ammo (lőszer) kijelzés',
          '// weapon: shotgun fegyver, recoil visszarúgással',
          '// enemy: szörny ellenségek, door: nyitható ajtó',
          'const hud = { health: 100, ammo: 50 };',
          'const weapon = { name: "shotgun", recoil: 0 };',
          'const enemies = []; const doors = [];',
        ]
      : [
          '// tile csempe pálya, parallax háttérréteg',
          '// coin érme gyűjtés, jump ugrás coyote time-mal, enemy ellenség',
          'const tileMap = []; const parallaxLayers = [];',
          'const coins = []; const enemies = [];',
          'let jumpVelocity = 0; const coyoteTime = 0.1; const gravity = 0.5;',
        ];

  const assetLines = assetNames.map((n) => `  '${n}': 'assets/${n}',`);
  const filler = Array.from(
    { length: 40 },
    (_, i) => `// STUB helykitöltő sor ${i + 1}: a valódi kódot az AI írja a benchmark-futásban, ez csak a harness füsttesztje.`,
  );

  const code = [
    '<!doctype html><html><head><meta charset="utf-8"><title>STUB — nem játék</title></head><body>',
    '<canvas id="game" width="960" height="540"></canvas>',
    '<script>',
    '// STUB KÓD — NEM JÁTÉK. Csak a benchmark-harness bekötésének füsttesztjére.',
    ...featureLines,
    'const ASSETS = {',
    ...assetLines,
    '};',
    "function playSound(name) { const a = new Audio(ASSETS[name]); a.play().catch(() => {}); }",
    "const ctx = document.getElementById('game').getContext('2d');",
    "ctx.fillStyle = '#101828'; ctx.fillRect(0, 0, 960, 540);",
    "ctx.fillStyle = '#fff'; ctx.font = '24px sans-serif';",
    "ctx.fillText('STUB — a valódi játékot az AI generálja', 40, 80);",
    ...filler,
    '</script></body></html>',
  ].join('\n');

  return { planText, paletteText, imageSpecsText, soundSpecsText, code, assetNames, manifestRoles };
}
