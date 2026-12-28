import { describe, expect, test } from 'bun:test';
import { GAME_TEMPLATES } from '../../src/lib/studio/game-templates';

const NEW_IDS = ['gazdasag', 'horgasz', 'grafikus-kaland', 'szoveges-kaland', 'puzzle', 'bujocska', 'szamharc-2d'];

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

  test('a Számháború 2D célbalövőként van nevezve, nem FPS-ként', () => {
    const t = GAME_TEMPLATES.find((x) => x.id === 'szamharc-2d')!;
    expect(t.name).toContain('2D');
    expect(t.name).not.toMatch(/FPS|DOOM/i);
    expect(t.desc).not.toMatch(/FPS|DOOM/i);
    expect(t.code).not.toMatch(/Számháború FPS/i);
  });
});
