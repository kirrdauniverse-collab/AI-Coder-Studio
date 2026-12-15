/* Kódstúdió egységteszt — tiszta kép-eszközök (round 3)
 * Futás: bun test tests/unit/round3-image-tools.test.ts
 * Szintetikus képeken tesztelünk, DOM/canvas nélkül. */

import { describe, expect, test } from 'bun:test';
import {
  alphaStats,
  animationMeta,
  colorDistance,
  createPixelImage,
  cropImage,
  extractPalette,
  flipHorizontal,
  frameAtTime,
  hasTransparency,
  hexToRgb,
  inferGrid,
  paletteDrift,
  removeBackground,
  resizeImage,
  rgbToHex,
  sampleCornerColor,
  sliceSpriteSheet,
  spriteAnimationHelperCode,
  type PixelImage,
  type Rgb,
} from '../../src/lib/studio/image-tools';

/* Téglalap festése egy képre (teszt-segéd). */
function paint(img: PixelImage, x0: number, y0: number, w: number, h: number, c: Rgb & { a?: number }): void {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const i = (y * img.width + x) * 4;
      img.data[i] = c.r;
      img.data[i + 1] = c.g;
      img.data[i + 2] = c.b;
      img.data[i + 3] = c.a ?? 255;
    }
  }
}

function alphaAt(img: PixelImage, x: number, y: number): number {
  return img.data[(y * img.width + x) * 4 + 3];
}

function rgbAt(img: PixelImage, x: number, y: number): Rgb {
  const i = (y * img.width + x) * 4;
  return { r: img.data[i], g: img.data[i + 1], b: img.data[i + 2] };
}

const WHITE: Rgb = { r: 255, g: 255, b: 255 };
const RED: Rgb = { r: 220, g: 30, b: 30 };

describe('szín-segédek', () => {
  test('hex oda-vissza, rövid forma, hibás hex', () => {
    expect(hexToRgb('#1a2b3c')).toEqual({ r: 26, g: 43, b: 60 });
    expect(hexToRgb('#f00')).toEqual({ r: 255, g: 0, b: 0 });
    expect(hexToRgb('00ff00')).toEqual({ r: 0, g: 255, b: 0 });
    expect(hexToRgb('piros')).toBe(null);
    expect(rgbToHex({ r: 26, g: 43, b: 60 })).toBe('#1a2b3c');
    expect(rgbToHex({ r: 300, g: -5, b: 128 })).toBe('#ff0080');
  });

  test('colorDistance: azonos 0, fekete–fehér 255', () => {
    expect(colorDistance(RED, RED)).toBe(0);
    expect(colorDistance({ r: 0, g: 0, b: 0 }, WHITE)).toBeCloseTo(255, 5);
    expect(colorDistance(RED, { r: 30, g: 30, b: 220 })).toBeGreaterThan(100);
  });
});

describe('háttéreltávolítás', () => {
  test('fehér háttér eltűnik, a középső négyzet megmarad, bemenet nem módosul', () => {
    const img = createPixelImage(20, 20, { ...WHITE, a: 255 });
    paint(img, 6, 6, 8, 8, RED);
    const before = new Uint8ClampedArray(img.data);

    const { image, removedRatio, keyColor } = removeBackground(img);
    expect(keyColor).toEqual(WHITE);
    expect(alphaAt(image, 0, 0)).toBe(0);
    expect(alphaAt(image, 19, 19)).toBe(0);
    expect(alphaAt(image, 10, 10)).toBe(255);
    expect(rgbAt(image, 10, 10)).toEqual(RED);
    // 400 pixelből 64 a négyzet, tehát 336/400 = 0,84 tűnik el.
    expect(removedRatio).toBeCloseTo(336 / 400, 5);
    expect(img.data).toEqual(before);
  });

  test('a figura belsejében zárt háttérszínű lyuk átlátszatlan marad', () => {
    const img = createPixelImage(20, 20, { ...WHITE, a: 255 });
    paint(img, 5, 5, 10, 10, RED);
    paint(img, 9, 9, 2, 2, WHITE); // zárt lyuk a négyzet belsejében
    const { image } = removeBackground(img);
    expect(alphaAt(image, 0, 0)).toBe(0);
    expect(alphaAt(image, 9, 9)).toBe(255);
    expect(alphaAt(image, 10, 10)).toBe(255);
  });

  test('feather: a tolerancia-sávba eső pixel részleges alfát kap', () => {
    const img = createPixelImage(20, 20, { ...WHITE, a: 255 });
    paint(img, 6, 6, 8, 8, RED);
    paint(img, 2, 10, 1, 1, { r: 200, g: 200, b: 200 }); // eltérés a fehértől: 55
    const { image, featheredRatio } = removeBackground(img, { tolerance: 32, feather: 48 });
    const a = alphaAt(image, 2, 10);
    expect(a).toBeGreaterThan(0);
    expect(a).toBeLessThan(255);
    expect(featheredRatio).toBeGreaterThan(0);
    // Feather nélkül ugyanez a pixel érintetlen marad.
    const hard = removeBackground(img, { tolerance: 32, feather: 0 });
    expect(alphaAt(hard.image, 2, 10)).toBe(255);
  });

  test('megadott kulcsszín felülírja a sarok-mintavételt', () => {
    const img = createPixelImage(10, 10, { r: 0, g: 200, b: 0, a: 255 });
    paint(img, 3, 3, 4, 4, RED);
    const { image, keyColor } = removeBackground(img, { keyColor: { r: 0, g: 200, b: 0 } });
    expect(keyColor).toEqual({ r: 0, g: 200, b: 0 });
    expect(alphaAt(image, 0, 0)).toBe(0);
    expect(alphaAt(image, 5, 5)).toBe(255);
  });

  test('sampleCornerColor a sarkok átlaga', () => {
    const img = createPixelImage(10, 10, { r: 10, g: 20, b: 30, a: 255 });
    paint(img, 4, 4, 2, 2, RED);
    expect(sampleCornerColor(img)).toEqual({ r: 10, g: 20, b: 30 });
  });

  test('hasTransparency és alphaStats', () => {
    const img = createPixelImage(10, 10, { ...WHITE, a: 255 });
    expect(hasTransparency(img)).toBe(false);
    expect(alphaStats(img)).toEqual({ transparentRatio: 0, opaqueRatio: 1 });
    paint(img, 0, 0, 5, 10, { ...WHITE, a: 0 });
    paint(img, 5, 0, 1, 10, { ...WHITE, a: 128 });
    expect(hasTransparency(img)).toBe(true);
    const stats = alphaStats(img);
    expect(stats.transparentRatio).toBeCloseTo(0.5, 5);
    expect(stats.opaqueRatio).toBeCloseTo(0.4, 5);
  });
});

describe('geometria', () => {
  test('cropImage szorít a kép határaira és a jó pixeleket adja', () => {
    const img = createPixelImage(10, 10, { ...WHITE, a: 255 });
    paint(img, 8, 8, 2, 2, RED);
    const clamped = cropImage(img, -5, -5, 100, 100);
    expect(clamped.width).toBe(10);
    expect(clamped.height).toBe(10);
    const corner = cropImage(img, 8, 8, 10, 10);
    expect(corner.width).toBe(2);
    expect(corner.height).toBe(2);
    expect(rgbAt(corner, 0, 0)).toEqual(RED);
    const outside = cropImage(img, 50, 50, 5, 5);
    expect(outside.width).toBe(1);
    expect(alphaAt(outside, 0, 0)).toBe(0);
  });

  test('flipHorizontal megcseréli a bal és jobb oldalt', () => {
    const img = createPixelImage(2, 1, { ...RED, a: 255 });
    paint(img, 1, 0, 1, 1, { r: 30, g: 30, b: 220 });
    const flipped = flipHorizontal(img);
    expect(rgbAt(flipped, 0, 0)).toEqual({ r: 30, g: 30, b: 220 });
    expect(rgbAt(flipped, 1, 0)).toEqual(RED);
    expect(rgbAt(img, 0, 0)).toEqual(RED); // bemenet érintetlen
  });

  test('resizeImage méretet vált, egyszínű kép egyszínű marad, átmenet sima', () => {
    const solid = createPixelImage(1, 1, { ...RED, a: 255 });
    const big = resizeImage(solid, 3, 3);
    expect(big.width).toBe(3);
    expect(big.height).toBe(3);
    expect(rgbAt(big, 1, 1)).toEqual(RED);
    expect(alphaAt(big, 1, 1)).toBe(255);

    const grad = createPixelImage(2, 1, { r: 0, g: 0, b: 0, a: 255 });
    paint(grad, 1, 0, 1, 1, WHITE);
    const wide = resizeImage(grad, 4, 1);
    expect(wide.width).toBe(4);
    const values = [0, 1, 2, 3].map((x) => rgbAt(wide, x, 0).r);
    expect(values[0]).toBeLessThan(values[1]);
    expect(values[1]).toBeLessThan(values[2]);
    expect(values[2]).toBeLessThan(values[3]);
    expect(values[1]).toBeGreaterThan(0);
    expect(values[2]).toBeLessThan(255);
  });
});

describe('paletta', () => {
  test('extractPalette: a domináns szín az első, átlátszó nem számít', () => {
    const img = createPixelImage(20, 20, { r: 30, g: 60, b: 200, a: 255 });
    paint(img, 6, 6, 8, 8, RED);
    const palette = extractPalette(img, 6);
    expect(palette.length).toBeGreaterThanOrEqual(2);
    expect(palette[0].hex).toBe('#1e3cc8');
    expect(palette[0].ratio).toBeCloseTo(336 / 400, 2);
    expect(palette[1].hex).toBe('#dc1e1e');

    const half = createPixelImage(10, 10, { r: 0, g: 180, b: 0, a: 255 });
    paint(half, 0, 0, 5, 10, { ...RED, a: 0 }); // átlátszó piros: nem számít
    const p2 = extractPalette(half);
    expect(p2).toHaveLength(1);
    expect(p2[0].hex).toBe('#00b400');
    expect(p2[0].ratio).toBeCloseTo(1, 5);

    expect(extractPalette(createPixelImage(4, 4))).toEqual([]);
  });

  test('paletteDrift: azonos paletta ~0, távoli színek magas pontszám', () => {
    const bible = ['#dc1e1e', '#1e3cc8', '#f5f5f5'];
    const same = paletteDrift(
      [
        { hex: '#dc1e1e', ratio: 0.5 },
        { hex: '#1e3cc8', ratio: 0.5 },
      ],
      bible,
    );
    expect(same.score).toBeCloseTo(0, 5);

    const far = paletteDrift([{ hex: '#ff0000', ratio: 1 }], ['#0000ff']);
    expect(far.score).toBeGreaterThan(0.5);
    expect(far.worst?.hex).toBe('#ff0000');
    expect(far.worst?.nearest).toBe('#0000ff');
    expect(far.worst?.distance).toBeGreaterThan(100);

    expect(paletteDrift([], bible).score).toBe(1);
    expect(paletteDrift([{ hex: '#ff0000', ratio: 1 }], []).score).toBe(1);
  });
});

describe('sprite sheet és animáció', () => {
  test('sliceSpriteSheet téglalapjai sorfolytonosak', () => {
    const frames = sliceSpriteSheet(256, 128, 4, 2);
    expect(frames).toHaveLength(8);
    expect(frames[0]).toEqual({ x: 0, y: 0, w: 64, h: 64, index: 0 });
    expect(frames[3]).toEqual({ x: 192, y: 0, w: 64, h: 64, index: 3 });
    expect(frames[7]).toEqual({ x: 192, y: 64, w: 64, h: 64, index: 7 });
  });

  test('inferGrid méretből és heurisztikával', () => {
    expect(inferGrid(256, 64)).toEqual({ cols: 4, rows: 1, frameWidth: 64, frameHeight: 64 });
    expect(inferGrid(256, 64, 32)).toEqual({ cols: 8, rows: 2, frameWidth: 32, frameHeight: 32 });
    expect(inferGrid(200, 100, 50, 25)).toEqual({ cols: 4, rows: 4, frameWidth: 50, frameHeight: 25 });
  });

  test('animationMeta érvényesít és frameAtTime loop/szorítás', () => {
    const meta = animationMeta(4, 2, 10, true);
    expect(meta.frameCount).toBe(8);
    expect(meta.frameDurationMs).toBe(100);
    expect(meta.durationMs).toBe(800);
    expect(animationMeta(0, 0, 0).cols).toBe(1);
    expect(animationMeta(1, 1, 999).fps).toBe(60);

    expect(frameAtTime(meta, 0)).toBe(0);
    expect(frameAtTime(meta, 100)).toBe(1);
    expect(frameAtTime(meta, 799)).toBe(7);
    expect(frameAtTime(meta, 800)).toBe(0); // loop körbefordul
    expect(frameAtTime(meta, -50)).toBe(0);

    const once = animationMeta(4, 2, 10, false);
    expect(frameAtTime(once, 10000)).toBe(7); // utolsó kockán megáll
  });

  test('spriteAnimationHelperCode: asset-név, kockaszám és működő frameAt', () => {
    const meta = animationMeta(4, 2, 10, true);
    const code = spriteAnimationHelperCode('hos.png', meta);
    expect(code).toContain('assets/hos.png');
    expect(code).toContain('FRAMES = 8');
    expect(code).toContain('hosAnim');
    // A generált kód DOM nélkül is kiértékelhető, frameAt helyesen számol.
    const anim = new Function(`${code}\nreturn hosAnim;`)() as {
      frameAt: (t: number) => number;
      frameCount: number;
    };
    expect(anim.frameCount).toBe(8);
    expect(anim.frameAt(0)).toBe(0);
    expect(anim.frameAt(250)).toBe(2);
    expect(anim.frameAt(800)).toBe(0);
  });
});
