/* Kódstúdió egységteszt — template-upgrade (régi projektek auto-frissítése)
 * Futás: bun test
 * Fő szabály: a felhasználó által módosított kódot SOHA nem írja felül. */

import { test, expect } from 'bun:test';
import { matchOldTemplate, upgradeProjectCode } from '../../src/lib/studio/template-upgrade';
import { GAME_TEMPLATES } from '../../src/lib/studio/game-templates';

test('képzeletbeli, szerkesztett kód → nincs felülírás (null)', () => {
  expect(matchOldTemplate('<!doctype html><h1>saját alkotás</h1>')).toBe(null);
  expect(upgradeProjectCode('const x = 1;')).toBe(null);
});

test('a JELENLEGI sablonkód nem „régi” → nincs redundáns frissítés', () => {
  const pacman = GAME_TEMPLATES.find((g) => g.id === 'pacman');
  expect(pacman).toBeTruthy();
  expect(upgradeProjectCode(pacman!.code)).toBe(null);
  const flappy = GAME_TEMPLATES.find((g) => g.id === 'flappy');
  expect(upgradeProjectCode(flappy!.code)).toBe(null);
});

test('osztott képernyő közbenső verzió (marker) → felismerés és frissítés', () => {
  // közbenső v1.5: új cím, de még nincs kapac-útmutató (wasdCaps)
  const intermediate =
    '<!doctype html><h1>Osztott képernyő — labirintus-verseny</h1>' +
    '<script>function stepP(p1){/*...*/} reset(); </script>';
  expect(matchOldTemplate(intermediate)).toBe('osztokep');
  const upgraded = upgradeProjectCode(intermediate);
  const cur = GAME_TEMPLATES.find((g) => g.id === 'osztokep');
  expect(upgraded).toBe(cur!.code);
});

test('a frissített osztokep-kód már tartalmazza a gomb-útmutatót (wasdCaps)', () => {
  const cur = GAME_TEMPLATES.find((g) => g.id === 'osztokep');
  expect(cur!.code).toContain('wasdCaps');
});
