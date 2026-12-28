import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import {
  buildWfContext,
  structuredSummary,
  validatePlayabilityCompliance,
  type PlanData,
} from '../../src/lib/studio/workflow-structured';
import { executeStep } from '../../src/lib/studio/workflow-run';
import type { Project, WfStep } from '../../src/lib/studio/types';

const plan: PlanData = {
  tipus: 'terv',
  cel: 'Teszt platformer',
  fo_funkciok: [],
  kepernyok: [],
  vezerles: 'WASD + egér',
  mechanika: 'ugrás és ütközés',
  palyak: ['első pálya'],
  ellensegek: ['goomba'],
  jutalmak: ['érme'],
  gyozes: 'cél elérése',
  vereseg: 'élet nulla',
  jatekos_terv: {
    billentyuzet: 'WASD',
    erintes: 'érintéses gombok',
    sebesseg: '280 px/s',
    gyorsulas: 'gyors elérés',
    frikcio: 'azonnali súrlódás',
    ugras_magassag: 'magas ugrás',
    ugras_ido: 'coyote 0.1',
    utkozesek: 'csempe AABB ütközés',
    kamera: 'oldalnézetes követés',
    ellenseg_viselkedes: 'járőr és támadás',
    jutalmazas: 'érme és pont',
    nehezseg_iv: 'fokozatos nehézség',
  },
};

const planValues = [
  'WASD',
  'érintéses gombok',
  '280 px/s',
  'gyors elérés',
  'azonnali súrlódás',
  'magas ugrás',
  'coyote 0.1',
  'csempe AABB ütközés',
  'oldalnézetes követés',
  'járőr és támadás',
  'érme és pont',
  'fokozatos nehézség',
  'cél elérése',
  'élet nulla',
];

const compliantGame = `<!doctype html><html><body><canvas id="c"></canvas><script>
addEventListener('keydown',function(){});addEventListener('touchstart',function(){});
var speed=280,acceleration=2,friction=.9,vy=0,coyoteTime=.1,jumpBuffer=0,camera={x:0},enemy={ai:true},coin=1;
function jump(){}function jumpCut(){}function collision(){}function win(){}function lose(){}
</script></body></html>`;

const realFetch = globalThis.fetch;

function installBrowserShims() {
  const mem = new Map<string, string>();
  mem.set('ks_keys', JSON.stringify({ pollinations: 'teszt-kulcs-nem-valodi' }));
  const ls = {
    getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
    setItem: (k: string, v: string) => void mem.set(k, String(v)),
    removeItem: (k: string) => void mem.delete(k),
  };
  (globalThis as unknown as { window: unknown }).window = { localStorage: ls, location: { origin: 'http://localhost' } };
}

function testProject(): Project {
  return {
    id: 'p1', name: 'Teszt', created: 0, updated: 0, lang: 'html',
    files: [{ id: 'f1', name: 'index.html', lang: 'html', code: '<html><body>alap</body></html>' }],
    activeFileId: 'f1', chat: [], assets: [], components: [], scenes: [], workflow: { steps: [], running: false }, snapshots: [],
  };
}

function step(kind: WfStep['kind'], prompt: string): WfStep {
  return { id: 's-' + kind, prompt, pid: 'pollinations', model: 'teszt-modell', status: 'pending', result: '', error: '', meta: '', kind };
}

function chatResponse(text: string): Response {
  return new Response(JSON.stringify({ choices: [{ message: { content: text }, finish_reason: 'stop' }] }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

beforeEach(installBrowserShims);
afterEach(() => {
  globalThis.fetch = realFetch;
});

describe('játszhatósági terv megőrzése', () => {
  test('minden fontos mező megjelenik a workflow-kontextusban', () => {
    const summary = structuredSummary(plan);
    const context = buildWfContext([
      { ...step('text', 'Terv'), status: 'done', result: 'terv', structured: plan },
      step('code', 'Kód'),
    ], 1);
    for (const value of planValues) {
      expect(summary).toContain(value);
      expect(context).toContain(value);
    }
  });

  test('a megfelelő kód átmegy, a hiányos kód terv-eltérést kap', () => {
    expect(validatePlayabilityCompliance(plan, compliantGame)).toEqual([]);
    const errors = validatePlayabilityCompliance(plan, "addEventListener('keydown',function(){})").join(' ');
    expect(errors).toContain('kamera');
    expect(errors).toContain('ellenségviselkedés');
    expect(errors).toContain('jutalmazás');
    expect(errors).toContain('győzelmi feltétel');
    expect(errors).toContain('vereségi feltétel');
  });

  test('a kódlépés promptja a teljes tervet kapja, és a megfelelőséget ellenőrzi', async () => {
    let seenPrompt = '';
    globalThis.fetch = (async (_url: string, init: { body: string }) => {
      seenPrompt = (JSON.parse(init.body) as { messages: { content: string }[] }).messages.map((m) => m.content).join('\n');
      return chatResponse('```html\n' + compliantGame + '\n```');
    }) as typeof fetch;
    const planStep = { ...step('text', 'Terv'), status: 'done' as const, result: 'terv', structured: plan };
    const outcome = await executeStep({
      project: testProject(),
      step: step('code', 'Kód: írd meg a játékot'),
      index: 1,
      allSteps: [planStep, step('code', 'Kód')],
      systemPrompt: 'teszt',
      signal: new AbortController().signal,
      fallbackModel: 'teszt-modell',
    });
    for (const value of ['280 px/s', 'oldalnézetes követés', 'járőr és támadás', 'cél elérése']) expect(seenPrompt).toContain(value);
    expect(outcome.check?.errors || []).toEqual([]);
  });

  test('a hiányos megvalósítás a kódlépés eredményében is látszik', async () => {
    const badGame = '<!doctype html><html><body><script>addEventListener("keydown",function(){});</script></body></html>';
    globalThis.fetch = (async () => chatResponse('```html\n' + badGame + '\n```')) as typeof fetch;
    const planStep = { ...step('text', 'Terv'), status: 'done' as const, result: 'terv', structured: plan };
    const outcome = await executeStep({
      project: testProject(),
      step: step('code', 'Kód: írd meg a játékot'),
      index: 1,
      allSteps: [planStep, step('code', 'Kód')],
      systemPrompt: 'teszt',
      signal: new AbortController().signal,
      fallbackModel: 'teszt-modell',
    });
    expect(outcome.result).toContain('Terv-eltérés');
    expect(outcome.result).toContain('kamera');
    expect(outcome.check?.errors.length).toBeGreaterThan(0);
  });
});
