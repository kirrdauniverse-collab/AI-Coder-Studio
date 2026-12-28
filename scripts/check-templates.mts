/* Sablon-ellenőrző: minden sablon <script> részét szintaxisra és
 * függvényhivatkozásra vizsgálja. Futtatás: bun scripts/check-templates.mts */
import { GAME_TEMPLATES } from '../src/lib/studio/game-templates';
import { EXTRA_TEMPLATES } from '../src/lib/studio/game-templates-extra';

// a GAME_TEMPLATES már tartalmazza a kiegészítőket (...EXTRA_TEMPLATES) — külön az id-k átfedés-ellenőrzéséhez
const baseOnly = GAME_TEMPLATES.filter((t) => !EXTRA_TEMPLATES.some((e) => e.id === t.id));
const all = GAME_TEMPLATES;
let bad = 0;
let warnings = 0;

if (baseOnly.length + EXTRA_TEMPLATES.length !== GAME_TEMPLATES.length) {
  console.error('HIBA: EXTRA_TEMPLATES nincs bekötve a GAME_TEMPLATES-be, vagy duplikált id van');
  bad++;
}

// név-ütközések
const ids = new Set<string>();
for (const t of all) {
  if (ids.has(t.id)) {
    console.error(`DUP id: ${t.id}`);
    bad++;
  }
  ids.add(t.id);
}

function checkScript(id: string, html: string): boolean {
  const m = html.match(/<script>\n([\s\S]*?)\n<\/script>/);
  if (!m) {
    console.error(`${id}: nincs <script> blokk`);
    return false;
  }
  const src = m[1];
  try {
    new Function(src);
  } catch (e) {
    console.error(`${id}: SZINTAXISHIBA — ${e instanceof Error ? e.message : e}`);
    return false;
  }
  // minden onclick/oninput/onchange által hivatkozott függvény definiálva legyen
  const calls = new Set<string>();
  for (const mm of html.matchAll(/on(?:click|input|change|keydown)="([A-Za-z_$][\w$]*)\(/g)) calls.add(mm[1]);
  const missing: string[] = [];
  for (const fn of calls) {
    const re = new RegExp(`function\\s+${fn}\\b|var\\s+${fn}\\s*=|const\\s+${fn}\\s*=|${fn}\\s*=\\s*function`);
    if (!re.test(src)) missing.push(fn);
  }
  if (missing.length) {
    console.error(`${id}: HIÁNYZÓ FÜGGVÉNY(ek): ${missing.join(', ')}`);
    return false;
  }
  // <\/script> helytelen escapes a JS-ben (runtime-on <\\/script> nem zárna a blokkot)
  if (html.includes('<\\\\/script>')) {
    console.error(`${id}: hibás <\\\\/script> escape`);
    return false;
  }
  return true;
}

for (const t of all) {
  const okHtml = t.code.includes('</html>') && t.code.includes('<script>') && t.code.includes('</script>');
  if (!okHtml) {
    console.error(`${t.id}: hiányos HTML szerkezet`);
    bad++;
    continue;
  }
  if (!/<meta[^>]+name=["']viewport["']/i.test(t.code)) {
    console.error(`${t.id}: hiányzó viewport meta tag — mobilos megjelenés sérülhet`);
    bad++;
  }
  if (!/keydown|keyup|touchstart|touchmove|pointerdown|onclick|oninput|onchange/i.test(t.code)) {
    console.warn(`⚠️ ${t.id}: nem látszik billentyűzetes, érintéses vagy kattintásos vezérlés`);
    warnings++;
  }
  if (!checkScript(t.id, t.code)) bad++;
}

console.log(`\nÖsszesen ${all.length} sablon (${baseOnly.length} alap + ${EXTRA_TEMPLATES.length} kiegészítő)`);
if (bad) {
  console.log(`❌ ${bad} hibás, ${warnings} figyelmeztetés`);
  process.exit(1);
} else {
  console.log(`✅ MINDEN SABLON RENDBEN (${warnings} figyelmeztetés)`);
}
