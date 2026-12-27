import { describe, expect, test } from 'bun:test';
import {
  BENCHMARKS,
  benchmarkById,
  extractAssetRefs,
  stubBenchmarkRun,
  validateBenchmarkOutput,
} from '../../src/lib/studio/benchmarks';
import {
  CAPTURE_SCRIPT,
  isVisionCapableModel,
  requestScreenshot,
  screenshotMessageParts,
  type ScreenshotMessageHandler,
} from '../../src/lib/studio/screenshot';
import { parseImageSpecs, parseSoundSpecs } from '../../src/lib/studio/media';

describe('benchmark definíciók', () => {
  test('mindkét mérce létezik: DOOM FPS és Mario platformer', () => {
    expect(BENCHMARKS.map((b) => b.id).sort()).toEqual(['doom-fps', 'mario-platformer']);
    expect(benchmarkById('doom-fps').emoji).toBeTruthy();
    expect(benchmarkById('mario-platformer').ideaPrompt).toContain('Mario');
  });

  test('teljes pipeline: terv -> paletta -> grafika -> hang -> kód -> kritikus', () => {
    for (const def of BENCHMARKS) {
      expect(def.workflowSteps.map((s) => s.kind)).toEqual(['text', 'text', 'image', 'sound', 'code', 'text']);
      for (const step of def.workflowSteps) expect(step.prompt.length).toBeGreaterThan(80);
      // A terv strukturált JSON-t kér, a grafika sprite sheet + egyszínű háttér utasítást.
      expect(def.workflowSteps[0].prompt).toContain('"tipus":"terv"');
      expect(def.workflowSteps[2].prompt).toContain('sprite sheet');
      expect(def.workflowSteps[2].prompt).toContain('#FF00FF');
      expect(def.workflowSteps[2].prompt).toContain('IMAGE:');
      expect(def.workflowSteps[3].prompt).toContain('SOUND:');
    }
  });

  test('elfogadási listák a mércét fedik', () => {
    const doom = benchmarkById('doom-fps').acceptance.map((a) => a.id);
    for (const id of ['textured-walls-floor', 'doors', 'animated-enemies', 'weapon-recoil', 'hud-health-ammo', 'sounds', 'completable-level', 'no-missing-assets', 'no-console-errors', 'mobile-controls']) {
      expect(doom).toContain(id);
    }
    const mario = benchmarkById('mario-platformer').acceptance.map((a) => a.id);
    for (const id of ['tile-level', 'parallax', 'animated-hero-enemies', 'jump-physics', 'coins-blocks', 'long-or-multi-level', 'sounds-music', 'goal', 'mobile-controls']) {
      expect(mario).toContain(id);
    }
    for (const def of BENCHMARKS) {
      expect(def.acceptance.some((a) => a.check === 'auto')).toBe(true);
      expect(def.acceptance.some((a) => a.check === 'manual')).toBe(true);
    }
  });
});

describe('stub-futás és validálás', () => {
  test('a stub mindkét benchmarknál átmegy a validátoron', () => {
    for (const def of BENCHMARKS) {
      const stub = stubBenchmarkRun(def);
      const v = validateBenchmarkOutput(def, {
        planText: stub.planText,
        code: stub.code,
        assetNames: stub.assetNames,
        manifestRoles: stub.manifestRoles,
      });
      expect(v.failed).toEqual([]);
      expect(v.passed).toContain('plan-json');
      expect(v.passed).toContain('no-missing-assets');
      expect(v.passed).toContain('sounds-referenced');
      // Őszinte figyelmeztetés: a regex csak füstjelzés.
      expect(v.warnings.join(' ')).toContain('füstjelzés');
    }
  });

  test('hiányos játszhatósági terv külön jelzést kap', () => {
    const def = benchmarkById('mario-platformer');
    const stub = stubBenchmarkRun(def);
    const incomplete = stub.planText
      .replace('"jatekos_terv":', '"jatekos_terv_kimaradt":')
      .replace('"palyak":', '"palyak_kimaradtak":');
    const v = validateBenchmarkOutput(def, {
      planText: incomplete,
      code: stub.code,
      assetNames: stub.assetNames,
      manifestRoles: stub.manifestRoles,
    });
    expect(v.failed).toContain('plan-playability');
    expect(v.failed).toContain('plan-levels');
    expect(v.warnings.join(' ')).toContain('billentyűzetes és érintéses');
  });

  test('a stub spec-szövegek a meglévő parserekkel olvashatók', () => {
    for (const def of BENCHMARKS) {
      const stub = stubBenchmarkRun(def);
      const images = parseImageSpecs(stub.imageSpecsText, 10);
      const sounds = parseSoundSpecs(stub.soundSpecsText, 10);
      expect(images.length).toBeGreaterThanOrEqual(5);
      expect(sounds.length).toBeGreaterThanOrEqual(4);
      for (const img of images) expect(stub.assetNames).toContain(img.name);
      for (const snd of sounds) expect(stub.assetNames).toContain(snd.name);
    }
  });

  test('hiányzó asszet-hivatkozás bukik', () => {
    const def = benchmarkById('doom-fps');
    const stub = stubBenchmarkRun(def);
    const v = validateBenchmarkOutput(def, {
      code: stub.code + "\nconst x = 'assets/nincs-ilyen.jpg';",
      assetNames: stub.assetNames,
    });
    expect(v.failed).toContain('no-missing-assets');
    expect(v.warnings.join(' ')).toContain('nincs-ilyen.jpg');
  });

  test('funkció-füstjelzések: üres kód minden funkcióra bukik', () => {
    const def = benchmarkById('mario-platformer');
    const v = validateBenchmarkOutput(def, { code: '<html></html>', assetNames: [] });
    expect(v.failed).toContain('code-sizeable');
    expect(v.failed).toContain('feature-tile');
    expect(v.failed).toContain('feature-coin');
    expect(v.failed).toContain('sounds-referenced');
  });

  test('magyar funkciószavak is számítanak', () => {
    const def = benchmarkById('doom-fps');
    const code = ('// élet lőszer fegyver ellenség ajtó HUD ' + 'x'.repeat(2100) + " new Audio('assets/loves.wav')");
    const v = validateBenchmarkOutput(def, { code, assetNames: ['loves.wav'] });
    expect(v.failed).toEqual([]);
  });

  test('hibás terv-JSON bukik, terv nélkül nincs terv-ellenőrzés', () => {
    const def = benchmarkById('doom-fps');
    const stub = stubBenchmarkRun(def);
    const bad = validateBenchmarkOutput(def, { planText: 'csak szöveg, JSON nélkül', code: stub.code, assetNames: stub.assetNames });
    expect(bad.failed).toContain('plan-json');
    const none = validateBenchmarkOutput(def, { code: stub.code, assetNames: stub.assetNames });
    expect(none.passed).not.toContain('plan-json');
    expect(none.failed).not.toContain('plan-json');
  });

  test('extractAssetRefs minden hivatkozási formát megtalál', () => {
    const refs = extractAssetRefs(
      "a='assets/hos.jpg'; b='asset://erme.png'; c='{{asset:ugras.wav}}'; d=\"zene.mp3\"; e='nem-asszet.txt'",
    );
    expect(refs.sort()).toEqual(['erme.png', 'hos.jpg', 'ugras.wav', 'zene.mp3']);
  });
});

/* ------------------------------------------------------------------ */

function fakeBus() {
  let handler: ScreenshotMessageHandler | null = null;
  return {
    addEventListener: (_t: 'message', h: ScreenshotMessageHandler) => { handler = h; },
    removeEventListener: (_t: 'message', h: ScreenshotMessageHandler) => { if (handler === h) handler = null; },
    emit: (data: unknown) => handler?.({ data }),
    hasHandler: () => handler !== null,
  };
}

describe('képernyőkép-kérés', () => {
  test('sikeres válasz feloldja a promise-t és takarít', async () => {
    const bus = fakeBus();
    const sent: unknown[] = [];
    const win = { postMessage: (m: unknown) => { sent.push(m); } };
    const p = requestScreenshot(win, bus);
    expect(sent).toEqual([{ ks: 'ks-capture' }]);
    bus.emit({ ks: 'mas-uzenet', dataUrl: 'data:image/png;base64,xxx' }); // nem a miénk
    bus.emit({ ks: 'ks-screenshot', dataUrl: 'data:image/png;base64,iVBOR' });
    expect(await p).toEqual({ ok: true, dataUrl: 'data:image/png;base64,iVBOR' });
    expect(bus.hasHandler()).toBe(false);
  });

  test('hibaüzenet (pl. nincs canvas) ok:false-t ad', async () => {
    const bus = fakeBus();
    const p = requestScreenshot({ postMessage: () => {} }, bus);
    bus.emit({ ks: 'ks-screenshot-error', error: 'nincs canvas' });
    expect(await p).toEqual({ ok: false, error: 'nincs canvas' });
  });

  test('érvénytelen dataUrl elutasítva', async () => {
    const bus = fakeBus();
    const p = requestScreenshot({ postMessage: () => {} }, bus);
    bus.emit({ ks: 'ks-screenshot', dataUrl: 'https://pelda.hu/kep.png' });
    const r = await p;
    expect(r.ok).toBe(false);
  });

  test('timeout válasz nélkül', async () => {
    const bus = fakeBus();
    const r = await requestScreenshot({ postMessage: () => {} }, { ...bus, timeoutMs: 20 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('időtúllépés');
    expect(bus.hasHandler()).toBe(false);
  });

  test('nincs ablak: azonnali hiba, nem dob', async () => {
    expect((await requestScreenshot(null)).ok).toBe(false);
    expect((await requestScreenshot(undefined)).ok).toBe(false);
  });

  test('CAPTURE_SCRIPT tartalmazza a protokollt', () => {
    expect(CAPTURE_SCRIPT).toContain('ks-capture');
    expect(CAPTURE_SCRIPT).toContain('ks-screenshot');
    expect(CAPTURE_SCRIPT).toContain('canvas');
    expect(CAPTURE_SCRIPT).toContain('toDataURL');
    expect(CAPTURE_SCRIPT).toContain('nincs canvas');
  });
});

describe('vision-heurisztika és üzenetrészletek', () => {
  test('vision-képes modellek', () => {
    for (const m of ['gpt-4o', 'gpt-4o-mini', 'claude-sonnet-4', 'claude-3-5-sonnet', 'gemini-2.5-flash', 'gemini-1.5-pro', 'llava:13b', 'qwen2.5-vl-7b', 'pixtral-12b', 'llama-3.2-11b-vision', 'moondream']) {
      expect(isVisionCapableModel(m)).toBe(true);
    }
  });

  test('szöveges modellek nem vision-képesek (konzervatív)', () => {
    for (const m of ['gpt-3.5-turbo', 'deepseek-chat', 'mistral-small', 'llama-3.1-8b', 'qwen2.5-coder', '', '   ']) {
      expect(isVisionCapableModel(m)).toBe(false);
    }
  });

  test('screenshotMessageParts az ai.ts ContentPart formátuma', () => {
    expect(screenshotMessageParts('Nézd meg!', 'data:image/png;base64,AAA')).toEqual([
      { type: 'text', text: 'Nézd meg!' },
      { type: 'image_url', image_url: { url: 'data:image/png;base64,AAA' } },
    ]);
  });
});
