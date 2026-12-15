/* Képgenerálás minőségi kör (2026-12-15): Sanyi kritikája szerint a
 * háttérképek gyengék voltak. Okok: minden kép 1024×1024 négyzetes,
 * azonos 42-es seed, háttérprompt kompozíciós kiegészítés nélkül,
 * egyetlen gyors flux modell. Ezek a tesztek a szerep szerinti tervet
 * rögzítik: széles háttér, részletes prompt, asszetenkénti seed,
 * erősebb elsődleges modell kulcsos úton. */
import { describe, expect, test } from 'bun:test';
import {
  imageAssetKind,
  imageSeedFor,
  planImageGeneration,
  pollinationsGenImageUrl,
  pollinationsImageUrl,
} from '../../src/lib/studio/media';

describe('képgenerálási terv szerep szerint', () => {
  test('háttér: széles 16:9, rétegzett részletes prompt, gptimage elsődleges', () => {
    const plan = planImageGeneration(
      { name: 'hatter.jpg', role: 'háttér', prompt: 'green hills and clouds' },
      'vibrant cartoon, bold outlines'
    );
    expect(plan.kind).toBe('background');
    expect(plan.width).toBe(1536);
    expect(plan.height).toBe(864);
    expect(plan.preferredModel).toBe('gptimage');
    expect(plan.prompt).toContain('layered depth');
    expect(plan.prompt).toContain('atmospheric');
    expect(plan.prompt).toContain('no characters');
    expect(plan.prompt).toContain('Consistent style: vibrant cartoon');
  });

  test('parallax réteg: széles, vízszintesen varrat nélküli', () => {
    const plan = planImageGeneration({ name: 'hatter-hegyek.jpg', role: 'parallax háttér', prompt: 'distant mountains' });
    expect(plan.kind).toBe('parallax');
    expect(plan.width).toBeGreaterThan(plan.height);
    expect(plan.prompt).toContain('seamless tileable');
  });

  test('sprite: négyzetes, magenta kulcsolási háttér megmarad, zimage elsődleges', () => {
    const plan = planImageGeneration({ name: 'hos.jpg', role: 'főhős sprite', prompt: 'cute plumber hero, side view' });
    expect(plan.kind).toBe('sprite');
    expect(plan.width).toBe(1024);
    expect(plan.height).toBe(1024);
    expect(plan.preferredModel).toBe('zimage');
    expect(plan.prompt).toContain('magenta');
    expect(plan.prompt).toContain('crisp silhouette');
  });

  test('sprite-sheet: széles rács, animációs kiegészítés', () => {
    const plan = planImageGeneration({
      name: 'hos-sheet.jpg',
      role: 'főhős sprite-sheet 4x2 8fps',
      prompt: 'cute plumber hero run cycle',
    });
    expect(plan.kind).toBe('sprite-sheet');
    expect(plan.width).toBe(1536);
    expect(plan.prompt).toContain('sprite sheet');
    expect(plan.prompt).toContain('magenta');
  });

  test('textúra: négyzetes, varrat nélküli, lapos nézet', () => {
    const plan = planImageGeneration({ name: 'fal.jpg', role: 'faltextúra', prompt: 'dark metal wall' });
    expect(plan.kind).toBe('texture');
    expect(plan.width).toBe(plan.height);
    expect(plan.prompt).toContain('seamless tileable texture');
    expect(plan.prompt).toContain('no perspective');
  });

  test('pixel-art style bible esetén pixel minőségi kiegészítés jár', () => {
    const plan = planImageGeneration(
      { name: 'hatter.jpg', role: 'háttér', prompt: 'forest clearing' },
      '16-bit pixel art, retro palette'
    );
    expect(plan.prompt).toContain('pixel art');
    expect(plan.prompt).not.toContain('digital painting');
  });

  test('seed asszetenként különböző, de reprodukálható', () => {
    const a = { name: 'hatter.jpg', prompt: 'green hills' };
    const b = { name: 'hatter2.jpg', prompt: 'green hills' };
    expect(imageSeedFor(a)).toBe(imageSeedFor({ ...a }));
    expect(imageSeedFor(a)).not.toBe(imageSeedFor(b));
    expect(imageSeedFor(a)).not.toBe(42);
  });

  test('szerepfelismerés magyar szerepnevekkel is működik', () => {
    expect(imageAssetKind({ name: 'x.jpg', role: 'parallax háttér', prompt: 'hills' })).toBe('parallax');
    expect(imageAssetKind({ name: 'x.jpg', role: 'ellenfél sprite', prompt: 'monster' })).toBe('sprite');
    expect(imageAssetKind({ name: 'x.jpg', role: 'főmenü főkép', prompt: 'medieval town at sunset' })).toBe('art');
  });

  test('URL-építők átadják a méretet, seedet és modellt', () => {
    const gen = pollinationsGenImageUrl('a castle', 7, { width: 1536, height: 864, seed: 123, model: 'gptimage' });
    expect(gen).toContain('width=1536');
    expect(gen).toContain('height=864');
    expect(gen).toContain('seed=123');
    expect(gen).toContain('model=gptimage');
    const classic = pollinationsImageUrl('a castle');
    expect(classic).toContain('model=flux');
    expect(classic).toContain('width=1024');
  });
});
