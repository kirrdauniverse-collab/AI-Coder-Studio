/* Kódstúdió egységteszt — Mario workflow élő futás javításai (2026-12-15)
 * Az élő Pollinations-futás hibái, mockolt fetch-csel bizonyítva:
 *  - grafikai lépés 4 képes korlátja némán levágta a Mario-készletet
 *  - egyetlen 402-es kép az egész workflow-t megállította
 *  - strukturált paletta-utasítás a képlépésre is rákerült
 *  - kódlépés eredménye nem került a projektbe (kritikus vak volt)
 *  - 401 kulccsal is „adj meg kulcsot” üzenetet adott
 *  - HTTP 200-as egyenleg-üzenet modellválaszként ment át
 * Futás: bun test (élő hívás nincs) */

import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { callProviderDetailed, isPollinationsBalanceMessage, pollinationsHelp } from '../../src/lib/studio/ai';
import {
  generateImageAsset,
  parseRetryAfterSeconds,
  pollinationsGenImageUrl,
  pollinationsImageEndpoints,
} from '../../src/lib/studio/media';
import { structuredInstruction } from '../../src/lib/studio/workflow-structured';
import { executeStep, MAX_IMAGE_SPECS, MAX_SOUND_SPECS } from '../../src/lib/studio/workflow-run';
import { benchmarkById } from '../../src/lib/studio/benchmarks';
import type { Project, WfStep } from '../../src/lib/studio/types';

const realFetch = globalThis.fetch;

function installBrowserShims(keys: Record<string, string> = {}) {
  const mem = new Map<string, string>();
  mem.set('ks_keys', JSON.stringify(keys));
  const ls = {
    getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
    setItem: (k: string, v: string) => void mem.set(k, String(v)),
    removeItem: (k: string) => void mem.delete(k),
  };
  (globalThis as unknown as { window: unknown }).window = { localStorage: ls, location: { origin: 'http://localhost' } };
  (globalThis as unknown as { FileReader: unknown }).FileReader = class {
    result: string | null = null;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    async readAsDataURL(blob: Blob) {
      const buf = Buffer.from(await blob.arrayBuffer());
      this.result = `data:${blob.type};base64,${buf.toString('base64')}`;
      this.onload?.();
    }
  };
}

function chatResponse(text: string, finishReason = 'stop'): Response {
  return new Response(JSON.stringify({ choices: [{ message: { content: text }, finish_reason: finishReason }] }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

function imageResponse(): Response {
  return new Response(new Blob([new Uint8Array(2048)], { type: 'image/jpeg' }), {
    status: 200,
    headers: { 'Content-Type': 'image/jpeg' },
  });
}

function testProject(): Project {
  return {
    id: 'p1',
    name: 'Teszt',
    created: 0,
    updated: 0,
    lang: 'html',
    files: [{ id: 'f1', name: 'index.html', lang: 'html', code: '<html><body>sablon</body></html>' }],
    activeFileId: 'f1',
    chat: [],
    assets: [],
    components: [],
    scenes: [],
    workflow: { steps: [], running: false },
    snapshots: [],
  };
}

function step(kind: WfStep['kind'], prompt: string): WfStep {
  return { id: 's-' + kind, prompt, pid: 'pollinations', model: 'teszt-modell', status: 'pending', result: '', error: '', meta: '', kind };
}

beforeEach(() => installBrowserShims({ pollinations: 'teszt-kulcs-nem-valodi', mistral: 'teszt-kulcs-nem-valodi' }));
afterEach(() => {
  globalThis.fetch = realFetch;
});

describe('strukturált utasítás csak szöveglépésre', () => {
  test('Mario képlépés nem kap paletta-JSON utasítást', () => {
    const def = benchmarkById('mario-platformer');
    const imagePrompt = 'Grafika: ' + def.workflowSteps[2].prompt;
    expect(structuredInstruction(imagePrompt, 'image')).toBe('');
    expect(structuredInstruction(def.workflowSteps[3].prompt, 'sound')).toBe('');
    expect(structuredInstruction(def.workflowSteps[4].prompt, 'code')).toBe('');
  });

  test('terv- és paletta-lépés továbbra is kap strukturált utasítást', () => {
    const def = benchmarkById('mario-platformer');
    expect(structuredInstruction('Terv: ' + def.workflowSteps[0].prompt, 'text')).toContain('"tipus":"terv"');
    expect(structuredInstruction(def.workflowSteps[0].prompt, 'text')).toContain('jatekos_terv');
    expect(structuredInstruction('Paletta: ' + def.workflowSteps[1].prompt, 'text')).toContain('"tipus":"paletta"');
    expect(structuredInstruction(def.workflowSteps[1].prompt, 'text')).toContain('fényirányt');
    // kind nélkül (régi hívók) a kulcsszavas felismerés marad
    expect(structuredInstruction('Készíts palettát')).toContain('"tipus":"paletta"');
  });
});

describe('Pollinations őrök', () => {
  test('401 kulccsal: érvénytelen kulcs/egyenleg, nem „adj meg kulcsot”', () => {
    expect(pollinationsHelp(401, '', true)).toContain('elutasította a megadott API-kulcsot');
    expect(pollinationsHelp(401, '', false)).toContain('API-kulcsot kér');
  });

  test('HTTP 200-as egyenleg-üzenet felismerése', () => {
    expect(
      isPollinationsBalanceMessage('This request needs $0.0020 available. One balance must cover it: you have $0.0015 in Quest balance.')
    ).toBe(true);
    expect(isPollinationsBalanceMessage('OK')).toBe(false);
    expect(isPollinationsBalanceMessage('This request needs a hero, coins and a goal. ' + 'x'.repeat(700))).toBe(false);
  });

  test('egyenleg-üzenetnél kisebb tokenlimittel újrapróbál, jegyzettel', async () => {
    const limits: number[] = [];
    globalThis.fetch = (async (_url: string, init: { body: string }) => {
      const body = JSON.parse(init.body) as { max_tokens: number };
      limits.push(body.max_tokens);
      if (limits.length === 1) {
        return chatResponse('This request needs about $0.0014 available. That is more than your balance.');
      }
      return chatResponse('OK');
    }) as typeof fetch;
    const r = await callProviderDetailed('pollinations', 'teszt-modell', [{ role: 'user', content: 'szia' }]);
    expect(limits).toEqual([8192, 4096]);
    expect(r.text).toBe('OK');
    expect(r.note).toContain('4096 tokenes limittel próbáltam újra');
  });

  test('429 rate limit: várakozás után újrapróbál, jegyzettel', async () => {
    let calls = 0;
    globalThis.fetch = (async () => {
      calls++;
      if (calls === 1) {
        return new Response('{"message":"Rate limit exceeded"}', {
          status: 429,
          headers: { 'Retry-After': '0' },
        });
      }
      return chatResponse('OK');
    }) as typeof fetch;
    const r = await callProviderDetailed('mistral', 'codestral-latest', [{ role: 'user', content: 'szia' }], undefined, undefined, {
      retryWaitScale: 0,
    });
    expect(calls).toBe(2);
    expect(r.text).toBe('OK');
    expect(r.note).toContain('rate limitet jelzett');
  });

  test('képvégpont-sorrend és Retry-after parse', () => {
    expect(pollinationsImageEndpoints(true)).toEqual(['gen', 'classic']);
    expect(pollinationsImageEndpoints(false)).toEqual(['classic']);
    expect(pollinationsGenImageUrl('a cat')).toContain('gen.pollinations.ai/image/a%20cat');
    expect(parseRetryAfterSeconds('Free limit reached. Retry after 35s, or get unlimited')).toBe(35);
    expect(parseRetryAfterSeconds('nincs ilyen')).toBeNull();
  });
});

describe('képgenerálás korlát-újrapróbálással', () => {
  test('402 Retry-after 0-val újrapróbál és sikerül (gen végpont)', async () => {
    const urls: string[] = [];
    let calls = 0;
    globalThis.fetch = (async (url: string) => {
      urls.push(String(url));
      calls++;
      if (calls === 1) return new Response('{"error":{"message":"Free limit. Retry after 0s"}}', { status: 402 });
      return imageResponse();
    }) as typeof fetch;
    const asset = await generateImageAsset({ name: 'erme.jpg', prompt: 'gold coin', role: 'érme sprite' });
    expect(calls).toBe(2);
    expect(urls[0]).toContain('gen.pollinations.ai/image/');
    expect(asset.data.startsWith('data:image/jpeg;base64,')).toBe(true);
    expect(asset.source).toContain('gen végpont');
  });

  test('gen hiba után klasszikus tartalék, forrás rögzítve', async () => {
    globalThis.fetch = (async (url: string) => {
      if (String(url).includes('gen.pollinations.ai')) return new Response('hiba', { status: 500 });
      return imageResponse();
    }) as typeof fetch;
    const asset = await generateImageAsset({ name: 'hatter.jpg', prompt: 'hills', role: 'parallax háttér' });
    expect(asset.source).toContain('klasszikus végpont');
  });
});

describe('workflow lépések (mockolt modell)', () => {
  test('képlépés: 9 kért képből 8 készül, a kimaradó jelzést kap, egy hiba nem állítja meg', async () => {
    const specs = Array.from({ length: 9 }, (_, i) => `IMAGE: kep${i}.jpg | szerep ${i} sprite | prompt ${i}`).join('\n');
    globalThis.fetch = (async (url: string) => {
      const u = String(url);
      if (u.includes('/chat/completions')) return chatResponse('Készlet:\n' + specs);
      if (u.includes('prompt%203') || u.includes('prompt 3')) return new Response('szerverhiba', { status: 500 });
      return imageResponse();
    }) as typeof fetch;
    const outcome = await executeStep({
      project: testProject(),
      step: step('image', 'Grafika: készíts sprite-okat'),
      index: 2,
      allSteps: [],
      systemPrompt: 'teszt',
      signal: new AbortController().signal,
      fallbackModel: 'teszt-modell',
    });
    expect(MAX_IMAGE_SPECS).toBe(8);
    expect(outcome.assets.length).toBe(7); // 8-ból 1 elhasalt
    expect(outcome.error).toBeUndefined(); // részleges siker: workflow folytatódik
    expect(outcome.result).toContain('kimaradt: kep8.jpg');
    expect(outcome.result).toContain('a workflow a meglévő asszetekkel folytatódik');
  });

  test('hanglépés: 9 kért hangból 8 készül, kimaradó jelzéssel', async () => {
    const specs = Array.from({ length: 9 }, (_, i) => `SOUND: hang${i}.wav | pont | ${440 + i}`).join('\n');
    globalThis.fetch = (async () => chatResponse(specs)) as typeof fetch;
    const outcome = await executeStep({
      project: testProject(),
      step: step('sound', 'Hangok: készíts effekteket'),
      index: 3,
      allSteps: [],
      systemPrompt: 'teszt',
      signal: new AbortController().signal,
      fallbackModel: 'teszt-modell',
    });
    expect(MAX_SOUND_SPECS).toBe(8);
    expect(outcome.assets.length).toBe(8);
    expect(outcome.result).toContain('kimaradt: hang8.wav');
  });

  test('csonkolt kódlépés: tömör újrapróbálás, teljes kód kerül az eredménybe', async () => {
    let calls = 0;
    globalThis.fetch = (async () => {
      calls++;
      if (calls === 1) return chatResponse('```html\n<html><body><canvas></canvas><script>const x=', 'length');
      return chatResponse('```html\n<html><body><canvas id="c"></canvas><script>const coin=1;</script></body></html>\n```');
    }) as typeof fetch;
    const outcome = await executeStep({
      project: testProject(),
      step: step('code', 'Kód: írd meg a játékot'),
      index: 4,
      allSteps: [],
      systemPrompt: 'teszt',
      signal: new AbortController().signal,
      fallbackModel: 'teszt-modell',
    });
    expect(calls).toBe(2);
    expect(outcome.error).toBeUndefined();
    expect(outcome.truncated).toBe(false);
    expect(outcome.result).toContain('const coin=1');
    expect(outcome.result).toContain('tömör kóddal újrapróbáltam');
  });

  test('kétszer csonkolt kódlépés őszinte hibát ad, nem „kész”', async () => {
    globalThis.fetch = (async () => chatResponse('```html\n<html><script>const x=', 'length')) as typeof fetch;
    const outcome = await executeStep({
      project: testProject(),
      step: step('code', 'Kód: írd meg a játékot'),
      index: 4,
      allSteps: [],
      systemPrompt: 'teszt',
      signal: new AbortController().signal,
      fallbackModel: 'teszt-modell',
    });
    expect(outcome.error).toContain('nem adott teljes, lezárt kódblokkot');
  });

  test('hanglépés promptja tiltja a kódot/HTML-t', async () => {
    let seenPrompt = '';
    globalThis.fetch = (async (_url: string, init: { body: string }) => {
      seenPrompt = (JSON.parse(init.body) as { messages: { content: string }[] }).messages.map((m) => m.content).join('\n');
      return chatResponse('SOUND: ugras.wav | ugras | 440');
    }) as typeof fetch;
    await executeStep({
      project: testProject(),
      step: step('sound', 'Hangok és zene: készíts effekteket'),
      index: 3,
      allSteps: [],
      systemPrompt: 'teszt',
      signal: new AbortController().signal,
      fallbackModel: 'teszt-modell',
    });
    expect(seenPrompt).toContain('NE írj kódot vagy HTML-t');
  });

  test('kódlépés auto-beillesztése a store-ban (kritikus a generált kódot látja)', async () => {
    const game = '<!doctype html><html><body><canvas id="c"></canvas><script>const coin=1;</script></body></html>';
    globalThis.fetch = (async () => chatResponse('Itt a játék:\n```html\n' + game + '\n```')) as typeof fetch;
    const { useStudio } = await import('../../src/lib/studio/store');
    const st = useStudio.getState();
    st.newProject('Mario teszt', 'html');
    st.setProvider('pollinations');
    st.setModel('pollinations', 'teszt-modell');
    st.wfApplyBenchmark('mario-platformer');
    const codeStep = useStudio.getState().cur()!.workflow.steps.find((s) => s.kind === 'code')!;
    await useStudio.getState().wfRunStep(codeStep.id);
    const p = useStudio.getState().cur()!;
    const file = p.files.find((f) => f.id === p.activeFileId)!;
    expect(file.code).toContain('const coin=1');
    expect(p.snapshots?.length).toBeGreaterThan(0);
    const done = p.workflow.steps.find((s) => s.id === codeStep.id)!;
    expect(done.status).toBe('done');
    expect(done.meta).toContain('kód beillesztve a projektbe');
  });
});
