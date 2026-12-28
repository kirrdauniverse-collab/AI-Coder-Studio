/* Kódstúdió egységteszt — benchmark smoke-validáció és elfogadási jelentés
 * (2. lépcső, 2026-12-15). A tesztjáték-kód itt, a tesztben él — a
 * benchmarks.ts továbbra sem tartalmaz kézzel írt benchmark-játékot. */

import { describe, expect, test } from 'bun:test';
import {
  acceptanceReport,
  benchmarkById,
  measureLevelData,
  smokeValidateBenchmarkGame,
  stubBenchmarkRun,
} from '../../src/lib/studio/benchmarks';

const ROW = '#'.repeat(40) + '....o..E..?....' + '#'.repeat(40) + '....G....' + '.'.repeat(24);
const GOOD_MARIO = `<!doctype html><html><head><meta charset="utf-8"><title>Teszt</title></head><body>
<canvas id="game" width="960" height="540"></canvas>
<script>
// tile csempe pálya, parallax háttérréteg, coin érme, enemy ellenség
const LEVELS = [[
${Array.from({ length: 12 }, () => `  '${ROW}',`).join('\n')}
]];
const tileMap = LEVELS[0];
const ASSETS = { hero: 'assets/hero.png', coin: 'assets/coin.png', jump: 'assets/ugras.wav' };
const img = new Image(); img.src = ASSETS.hero;
let camera = { x: 0 }; let scrollX = 0; // kamera
const player = { x: 0, y: 0, vy: 0, lives: 3, score: 0 };
const gravity = 0.5; let coyoteTime = 0.1; let jumpVelocity = 0; let jumpBuffer = 0;
const keys = {};
addEventListener('keydown', (e) => { keys[e.code] = true; });
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('touchstart', () => { keys['Space'] = true; });
function isSolid(tx, ty) { const row = tileMap[ty] || ''; return row[tx] === '#'; }
function collision() { return isSolid(0, 0); }
let frame = 0;
function playSound() { const a = new Audio(ASSETS.jump); a.play().catch(() => {}); }
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function music() { const o = audioCtx.createOscillator(); o.type = 'square'; o.frequency.value = 523; }
function goalReached() { return player.x > 9000; } // cél, győzelem
function gameOver() { return player.lives <= 0; } // vereség
function loop() {
  frame++;
  player.vy += gravity;
  if (!keys['Space'] && player.vy < 0) player.vy *= 0.45; // változó ugrásmagasság
  collision();
  const ctx = document.getElementById('game').getContext('2d');
  const sx = (frame % 4) * 32;
  ctx.drawImage(img, sx, 0, 32, 32, player.x - camera.x, player.y, 32, 32);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
${'// töltelék sor a mérethez\n'.repeat(60)}
</script></body></html>`;

const ASSETS = [
  { name: 'hero.png', role: 'főhős sprite', type: 'image', animation: { cols: 4, rows: 1, frames: 4, fps: 8 } },
  { name: 'coin.png', role: 'érme sprite', type: 'image', animation: { cols: 4, rows: 1, frames: 4, fps: 8 } },
  { name: 'ugras.wav', role: 'ugras', type: 'audio' },
];

describe('smoke-validáció', () => {
  test('jó szerkezetű Mario-kód átmegy a smoke ellenőrzéseken', () => {
    const def = benchmarkById('mario-platformer');
    const smoke = smokeValidateBenchmarkGame(def, {
      code: GOOD_MARIO,
      assetNames: ASSETS.map((a) => a.name),
      assets: ASSETS,
      runtimeErrors: [],
    });
    expect(smoke.failed).toBe(0);
    expect(smoke.levelCols).toBeGreaterThanOrEqual(100);
    const ids = smoke.checks.map((c) => c.id);
    for (const id of ['html-structure', 'script-syntax', 'game-loop', 'input', 'touch-controls', 'gravity-collision', 'camera', 'jump-assist', 'level-data', 'asset-refs', 'sprite-animation', 'sounds', 'runtime-errors']) {
      expect(ids).toContain(id);
    }
  });

  test('stub nem játék: nincs játékhurok és bemenet', () => {
    const def = benchmarkById('mario-platformer');
    const stub = stubBenchmarkRun(def);
    const smoke = smokeValidateBenchmarkGame(def, { code: stub.code, assetNames: stub.assetNames });
    const byId = new Map(smoke.checks.map((c) => [c.id, c.status]));
    expect(byId.get('game-loop')).toBe('fail');
    expect(byId.get('input')).toBe('fail');
    expect(byId.get('script-syntax')).toBe('pass');
  });

  test('szintaxishiba és hiányzó asszet bukik, fel nem használt figyelmeztet', () => {
    const def = benchmarkById('mario-platformer');
    const bad = GOOD_MARIO.replace('const gravity = 0.5;', 'const gravity = ;') + "\n<!-- assets/nincs.jpg -->";
    const smoke = smokeValidateBenchmarkGame(def, {
      code: bad,
      assetNames: [...ASSETS.map((a) => a.name), 'felesleges.png'],
      assets: ASSETS,
    });
    const byId = new Map(smoke.checks.map((c) => [c.id, c]));
    expect(byId.get('script-syntax')?.status).toBe('fail');
    expect(byId.get('asset-refs')?.status).toBe('fail');
    expect(byId.get('asset-refs')?.evidence).toContain('nincs.jpg');
  });

  test('measureLevelData térképsorokat mér', () => {
    const m = measureLevelData(GOOD_MARIO);
    expect(m.rows).toBe(12);
    expect(m.cols).toBe(ROW.length);
    expect(measureLevelData('const x = 1;').rows).toBe(0);
  });
});

describe('elfogadási jelentés', () => {
  test('jó Mario: auto pontok átmennek, érzeti pontok kéziek maradnak', () => {
    const def = benchmarkById('mario-platformer');
    const report = acceptanceReport(def, {
      code: GOOD_MARIO,
      assetNames: ASSETS.map((a) => a.name),
      assets: ASSETS,
      runtimeErrors: [],
    });
    const byId = new Map(report.map((r) => [r.id, r.status]));
    expect(byId.get('tile-level')).toBe('pass');
    expect(byId.get('coins-blocks')).toBe('pass');
    expect(byId.get('long-or-multi-level')).toBe('pass');
    expect(byId.get('sounds-music')).toBe('pass');
    expect(byId.get('no-missing-assets')).toBe('pass');
    expect(byId.get('no-console-errors')).toBe('pass');
    // Őszintén kézi: statikusan nem bizonyítható
    expect(byId.get('jump-physics')).toBe('manual');
    expect(byId.get('mobile-controls')).toBe('manual');
    expect(byId.get('parallax')).toBe('manual');
    expect(byId.get('goal')).toBe('manual');
    for (const r of report) expect(r.evidence.length).toBeGreaterThan(0);
  });

  test('üres kód: minden auto pont bukik, konzolhiba futási adat nélkül kézi', () => {
    const def = benchmarkById('mario-platformer');
    const report = acceptanceReport(def, { code: '<html></html>', assetNames: [] });
    const byId = new Map(report.map((r) => [r.id, r.status]));
    expect(byId.get('tile-level')).toBe('fail');
    expect(byId.get('coins-blocks')).toBe('fail');
    expect(byId.get('sounds-music')).toBe('fail');
    expect(byId.get('no-console-errors')).toBe('manual');
  });

  test('DOOM elfogadási jelentés HUD és asszet pontjai', () => {
    const def = benchmarkById('doom-fps');
    const stub = stubBenchmarkRun(def);
    const report = acceptanceReport(def, {
      code: stub.code,
      assetNames: stub.assetNames,
      assets: stub.assetNames.map((name, i) => ({ name, role: stub.manifestRoles[i], type: name.endsWith('.wav') ? 'audio' : 'image' })),
      runtimeErrors: ['Futási hiba: teszt'],
    });
    const byId = new Map(report.map((r) => [r.id, r.status]));
    expect(byId.get('hud-health-ammo')).toBe('pass');
    expect(byId.get('no-missing-assets')).toBe('pass');
    expect(byId.get('no-console-errors')).toBe('fail');
    expect(byId.get('completable-level')).toBe('manual');
  });
});
