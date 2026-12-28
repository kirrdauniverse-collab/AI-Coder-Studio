import { describe, expect, test } from 'bun:test';
import { GAME_TEMPLATES } from '../../src/lib/studio/game-templates';

const NEW_IDS = ['gazdasag', 'horgasz', 'grafikus-kaland', 'szoveges-kaland', 'puzzle', 'bujocska', 'szamharc-3d'];

describe('2026-12-27 sabloncsomag', () => {
  test('mind a hét új sablon bekötött és egyedi az id', () => {
    expect(GAME_TEMPLATES.length).toBe(64);
    for (const id of NEW_IDS) {
      expect(GAME_TEMPLATES.filter((t) => t.id === id).length).toBe(1);
    }
  });

  test('minden új sablon offline, mobilos és újraindítható', () => {
    for (const id of NEW_IDS) {
      const t = GAME_TEMPLATES.find((x) => x.id === id)!;
      expect(t.code).toContain('name="viewport"');
      expect(t.code).toContain('resetGame');
      expect(t.code).not.toMatch(/https?:\/\//i);
      expect(t.code).toMatch(/onclick|oninput|onchange|addEventListener|keydown|touchstart/i);
      expect(t.code).toMatch(/győzelem|Győzelem|GYŐZELEM/);
      expect(t.code).toMatch(/vereség|Vereség|VERESÉG|VÉGE|Csőd|IDŐ LEJÁRT/i);
    }
  });

  test('a játék-sablonok leírása tartalmazza a célt és a vezérlést', () => {
    for (const id of NEW_IDS) {
      const t = GAME_TEMPLATES.find((x) => x.id === id)!;
      expect(t.kind).toBe('jatek');
      expect(t.desc.length).toBeGreaterThan(60);
      expect(t.desc).toMatch(/cél|Cél/);
    }
  });

  test('a Számháború 3D bújócska és számot begépelős, nem lövős', () => {
    const t = GAME_TEMPLATES.find((x) => x.id === 'szamharc-3d')!;
    expect(t.name).toContain('3D');
    expect(t.name).toContain('bújócska');
    expect(t.desc).toMatch(/sapka|szám/);
    expect(t.desc).not.toMatch(/FPS|DOOM/i);
    expect(t.code).toContain('webgl');
    expect(t.code).toContain('submitGuess');
    expect(t.code).not.toMatch(/shoot|reload|ammo/i);
  });
});
