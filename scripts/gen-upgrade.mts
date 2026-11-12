/* Régi sablonverziók kinyerése a git-előzményekből és a
 * template-upgrade.ts OLD_CODES szekciójának generálása. */
import { execSync } from 'child_process';

type Ctx = { HEAD: string; DARK: string; TAIL: string };

function evalBlock(src: string, constName: string, ctx: Ctx): string {
  const start = src.indexOf('const ' + constName + ' =');
  if (start < 0) throw new Error('nincs: ' + constName);
  const endMarker = "'<\\/script>' + TAIL;";
  const end = src.indexOf(endMarker, start);
  if (end < 0) throw new Error('nincs vége: ' + constName);
  const block = src.slice(start, end + endMarker.length);
  const fn = new Function('HEAD', 'DARK', 'TAIL', block + '\n return ' + constName + ';') as (h: string, d: string, t: string) => string;
  return fn(ctx.HEAD, ctx.DARK, ctx.TAIL);
}

function ctxFrom(src: string): Ctx {
  const pre = src.slice(src.indexOf('const HEAD ='), src.indexOf('/* —————————————————'));
  const fn = new Function(pre + '\n return {HEAD:HEAD,DARK:DARK,TAIL:TAIL};') as () => Ctx;
  return fn();
}

function gitShow(rev: string, path: string): string {
  return execSync('git show ' + rev + ':' + path, { cwd: '/home/z/my-project', encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
}

const G1 = 'src/lib/studio/game-templates.ts';
const G2 = 'src/lib/studio/game-templates-extra2.ts';
const G3 = 'src/lib/studio/game-templates-extra3.ts';

// régi (929ed28 előtti) csomag
const oldSrc = gitShow('929ed28~1', G1);
const oldCtx = ctxFrom(oldSrc);
// e73f519 = az utolsó commit a mai javítások ELŐTT (a "HEAD" közben auto-commitolt!)
const head1 = gitShow('e73f519', G1);
const head2 = gitShow('e73f519', G2);
const head3 = gitShow('e73f519', G3);
const ctx1 = ctxFrom(head1);
const ctx2 = ctxFrom(head2);
const ctx3 = ctxFrom(head3);

const OLD: Record<string, string[]> = {
  flappy: [evalBlock(oldSrc, 'FLAPPY', oldCtx)],
  urlovo: [evalBlock(oldSrc, 'SHOOTER', oldCtx), evalBlock(head1, 'SHOOTER', ctx1)],
  pacman: [evalBlock(oldSrc, 'MAZE', oldCtx), evalBlock(head1, 'MAZE', ctx1)],
  verseny: [evalBlock(head2, 'VERSENY', ctx2)],
  fajlkezelo: [evalBlock(head3, 'FAJL', ctx3)],
  osztokep: [evalBlock(head2, 'OSZTOK', ctx2)],
};

let total = 0;
let body = '';
for (const [id, codes] of Object.entries(OLD)) {
  body += "  '" + id + "': [\n";
  for (const c of codes) {
    body += '    ' + JSON.stringify(c) + ',\n';
    total++;
  }
  body += '  ],\n';
}
console.log(total, 'régi sablonverzió beágyazva');
const path = '/home/z/my-project/src/lib/studio/template-upgrade.ts';
const TPL = `/* Régi sablonból készült projektek automatikus frissítése.
 * A fájlt a scripts/gen-upgrade.mts generálja a git-előzményekből — kézzel NE szerkeszd!
 * Működés: ha egy projekt fájljának kódja PONTOSAN egyezik egy régi sablonverzióval
 * (a felhasználó nem szerkesztette), lecseréljük a jelenlegi sablon kódjára.
 * Az osztott képernyőnél marker-alapú felismerés is van (közbenső verziókhoz). */

import { GAME_TEMPLATES } from './game-templates';

const OLD_CODES: Record<string, string[]> = {
__BODY__
};

// Az osztott képernyő közbenső (nem git-ben lévő) verzióinak felismerése:
// ugyanaz a cím, de hiányzik a v2 útmutató (kapac-rajzolók).
function matchOsztokMarker(code: string): boolean {
  return (
    code.includes('Osztott képernyő — labirintus-verseny') &&
    code.includes('stepP(p1') &&
    !code.includes('wasdCaps') &&
    !code.includes('1. játékos: WASD')
  );
}

export function matchOldTemplate(code: string): string | null {
  for (const id of Object.keys(OLD_CODES)) {
    if (OLD_CODES[id].some((c) => c === code)) return id;
  }
  if (matchOsztokMarker(code)) return 'osztokep';
  return null;
}

/** Régi sablonkódot felismer és a jelenlegi sablon kódját adja vissza (vagy null). */
export function upgradeProjectCode(code: string): string | null {
  const id = matchOldTemplate(code);
  if (!id) return null;
  const t = GAME_TEMPLATES.find((g) => g.id === id);
  return t ? t.code : null;
}
`;
(await import('fs')).writeFileSync(path, TPL.replace('__BODY__', body));
console.log('template-upgrade.ts újragenerálva');
