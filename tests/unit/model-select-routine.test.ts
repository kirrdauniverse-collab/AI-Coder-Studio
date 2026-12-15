/* Kódstúdió egységteszt — modellválasztó rutin (StoryAlive-lényeg)
 * Besorolás, élő lista-értelmezés, banana/Imagen útvonal, Puter csupasz
 * név, angol képprompt magyar címkével, őszinte kép-ellenőrzés,
 * statikus tartalék egyesítése, kulcsablak rétegsorrendje. */

import { test, expect } from 'bun:test';
import { readFileSync } from 'fs';
import {
  CATEGORY_LABELS_HU,
  CATEGORY_TEST_LABELS_HU,
  TEST_PROMPTS,
  assertImageDataUrl,
  classifyModel,
  extractGoogleImageDataUrl,
  extractImagenDataUrl,
  extractOpenAiImageDataUrl,
  filterModels,
  googleImageRoute,
  isImageGenerationModel,
  mergeModelLists,
  parseGoogleModels,
  parseOpenAiCompatModels,
  parsePollinationsClassicModels,
  pollinationsImageModelParam,
  puterBareModel,
} from '../../src/lib/studio/model-select';
import { PROVIDERS } from '../../src/lib/studio/constants';

test('kötelező szolgáltatók megvannak, kulcsosaknál élő lista kérhető', () => {
  for (const pid of ['pollinations', 'openrouter', 'google', 'mistral', 'deepseek', 'kimi', 'glm', 'together', 'puter']) {
    expect(PROVIDERS[pid]).toBeDefined();
    expect(PROVIDERS[pid].dyn).toBe(true);
    expect(PROVIDERS[pid].models.length).toBeGreaterThan(0);
  }
  // Pollinations elsődleges végpont a gen, nem a régi klasszikus
  expect(PROVIDERS.pollinations.base).toBe('https://gen.pollinations.ai/v1');
  expect(PROVIDERS.pollinations.optKey).toBe(true);
});

test('besorolás: szöveg/kód/kép/látás', () => {
  expect(classifyModel('deepseek/deepseek-chat')).toBe('text');
  expect(classifyModel('qwen/qwen2.5-coder-32b-instruct')).toBe('code');
  expect(classifyModel('codestral-latest')).toBe('code');
  expect(classifyModel('gemini-2.5-flash-image')).toBe('image');
  expect(classifyModel('imagen-4.0-generate-001')).toBe('image');
  expect(classifyModel('black-forest-labs/flux.1-schnell')).toBe('image');
  expect(classifyModel('pixtral-large-latest')).toBe('vision');
  expect(classifyModel('glm-4v-plus')).toBe('vision');
  // szolgáltatói kategória felülírja az azonosító-heurisztikát
  expect(classifyModel('valami/modell', 'image')).toBe('image');
  expect(classifyModel('valami/modell', 'text')).toBe('text');
});

test('képgenerátor-felismerés chat-védelemhez', () => {
  expect(isImageGenerationModel('gemini-2.5-flash-image')).toBe(true);
  expect(isImageGenerationModel('gpt-image-1')).toBe(true);
  expect(isImageGenerationModel('gemini-2.5-flash')).toBe(false);
  expect(isImageGenerationModel('gpt-4o')).toBe(false);
});

test('Google élő lista: supportedGenerationMethods alapján, banana+imagen+robotics bekerül', () => {
  const raw = {
    models: [
      { name: 'models/gemini-2.5-flash', displayName: 'Gemini 2.5 Flash', supportedGenerationMethods: ['generateContent', 'countTokens'] },
      { name: 'models/gemini-2.5-flash-image', displayName: 'Gemini 2.5 Flash Image', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/imagen-4.0-generate-001', displayName: 'Imagen 4', supportedGenerationMethods: ['predict'] },
      { name: 'models/gemini-robotics-er-2-preview', displayName: 'Gemini Robotics ER 2', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/text-embedding-004', displayName: 'Embedding', supportedGenerationMethods: ['embedContent'] },
      { name: 'models/gemini-2.5-flash', displayName: 'Duplikátum', supportedGenerationMethods: ['generateContent'] },
    ],
  };
  const list = parseGoogleModels(raw);
  expect(list.map(([id]) => id)).toEqual([
    'gemini-2.5-flash',
    'gemini-2.5-flash-image',
    'imagen-4.0-generate-001',
    'gemini-robotics-er-2-preview',
  ]);
  expect(list[1][2]).toBe('image');
  expect(list[2][2]).toBe('image');
  expect(parseGoogleModels(null)).toEqual([]);
  expect(parseGoogleModels({})).toEqual([]);
});

test('Google útvonal: csak imagen-* megy predict-re, banana generateContent', () => {
  expect(googleImageRoute('imagen-4.0-generate-001')).toBe('predict');
  expect(googleImageRoute('models/imagen-3.0-generate-002')).toBe('predict');
  expect(googleImageRoute('gemini-2.5-flash-image')).toBe('generateContent');
  expect(googleImageRoute('gemini-3-pro-image-preview')).toBe('generateContent');
});

test('Puter txt2img csupasz modellnév', () => {
  expect(puterBareModel('google/gemini-2.5-flash-image')).toBe('gemini-2.5-flash-image');
  expect(puterBareModel('gpt-image-1')).toBe('gpt-image-1');
  expect(puterBareModel('black-forest-labs/FLUX.1-schnell')).toBe('FLUX.1-schnell');
});

test('Pollinations képparaméter az élő azonosítóból', () => {
  expect(pollinationsImageModelParam('black-forest-labs/flux.1-schnell')).toBe('flux');
  expect(pollinationsImageModelParam('turbo')).toBe('turbo');
});

test('OpenAI-kompatibilis élő lista kategóriával, embedding/hang kiszűrve', () => {
  const raw = {
    data: [
      { id: 'openai/gpt-4o', name: 'GPT-4o', architecture: { modality: 'text+image->text' } },
      { id: 'qwen/qwen2.5-coder-32b-instruct', name: 'Qwen Coder' },
      { id: 'black-forest-labs/FLUX.1-schnell', type: 'image' },
      { id: 'text-embedding-3-small' },
      { id: 'whisper-1' },
      { id: 'mistral-small-latest', capabilities: { vision: true } },
    ],
  };
  const list = parseOpenAiCompatModels(raw);
  expect(list.map(([id, , c]) => [id, c])).toEqual([
    ['openai/gpt-4o', 'vision'],
    ['qwen/qwen2.5-coder-32b-instruct', 'code'],
    ['black-forest-labs/FLUX.1-schnell', 'image'],
    ['mistral-small-latest', 'vision'],
  ]);
  expect(parseOpenAiCompatModels('rossz')).toEqual([]);
});

test('Pollinations klasszikus tartalék címkézve jön', () => {
  const list = parsePollinationsClassicModels([{ name: 'openai', description: 'GPT' }, { name: 'openai' }]);
  expect(list.length).toBe(1);
  expect(list[0][1]).toContain('klasszikus tartalék');
});

test('statikus tartalék + élő lista + kézi modell egyesítése', () => {
  const merged = mergeModelLists(
    [['a-modell', 'A', 'text'], ['b-kep', 'B', 'image']],
    [['a-modell', 'A élő', 'vision'], ['c-kod', 'C']],
    'kezi-modell-x'
  );
  expect(merged.map(([id]) => id)).toEqual(['kezi-modell-x', 'a-modell', 'b-kep', 'c-kod']);
  // a beépített kategória az elsődleges (tartalék), élő nem írja felül
  expect(merged[1][2]).toBe('text');
  expect(merged[2][2]).toBe('image');
  // kategória nélküli régi élő mentés azonosítóból sorolódik be
  expect(mergeModelLists([], [['qwen-coder-32b', 'Q']])[0][2]).toBe('code');
});

test('modellkereső + kategóriaszűrő, kiválasztott mindig látszik', () => {
  const models = mergeModelLists(
    [['gpt-4o', 'GPT-4o', 'vision'], ['flux', 'FLUX', 'image'], ['deepseek-chat', 'DeepSeek', 'text']],
    []
  );
  expect(filterModels(models, 'gpt', 'all').map(([id]) => id)).toEqual(['gpt-4o']);
  expect(filterModels(models, '', 'image').map(([id]) => id)).toEqual(['flux']);
  expect(filterModels(models, 'nincsilyen', 'all', 'deepseek-chat').map(([id]) => id)).toEqual(['deepseek-chat']);
});

test('tesztpromptok: kép angolul, címkék magyarul', () => {
  expect(TEST_PROMPTS.image).toContain('red cube');
  expect(TEST_PROMPTS.image).not.toMatch(/[áéíóöőúüű]/i);
  expect(CATEGORY_TEST_LABELS_HU.image).toBe('Képteszt');
  expect(CATEGORY_LABELS_HU).toEqual({ text: 'szöveg', code: 'kód', image: 'kép', vision: 'látás' });
});

test('őszinte kép-ellenőrzés: szöveg sosem kép-siker', () => {
  const bigPng = 'data:image/png;base64,' + 'A'.repeat(4000);
  expect(assertImageDataUrl(bigPng)).toBeGreaterThan(1000);
  expect(() => assertImageDataUrl('Sikerült a képgenerálás!')).toThrow('nem képet');
  expect(() => assertImageDataUrl('data:image/png;base64,AAAA')).toThrow('kicsi');
  expect(() => assertImageDataUrl('')).toThrow();
});

test('Google/Imagen/OpenAI képkinyerés, szöveges válasz hibát dob', () => {
  const b64 = 'A'.repeat(4000);
  expect(
    extractGoogleImageDataUrl({
      candidates: [{ content: { parts: [{ text: 'kész' }, { inlineData: { mimeType: 'image/png', data: b64 } }] } }],
    })
  ).toBe('data:image/png;base64,' + b64);
  expect(() =>
    extractGoogleImageDataUrl({ candidates: [{ content: { parts: [{ text: 'nem tudok képet' }] } }] })
  ).toThrow('nem képet');
  expect(extractImagenDataUrl({ predictions: [{ bytesBase64Encoded: b64, mimeType: 'image/png' }] })).toContain(b64);
  expect(() => extractImagenDataUrl({ predictions: [] })).toThrow();
  expect(extractOpenAiImageDataUrl({ data: [{ b64_json: b64 }] })).toContain(b64);
  expect(() => extractOpenAiImageDataUrl({ data: [{ revised_prompt: 'szöveg' }] })).toThrow('nem képet');
});

test('kulcsablak: portal + maximális z-index, maszkolt mező', () => {
  const settings = readFileSync('src/components/studio/SettingsDialog.tsx', 'utf8');
  expect(settings).toContain('zIndex: 2147483647');
  expect(settings).toContain("type={show[pid] ? 'text' : 'password'}");
  const dialog = readFileSync('src/components/ui/dialog.tsx', 'utf8');
  expect(dialog).toContain('DialogPrimitive.Portal');
});

test('nincs beágyazott kulcs a szolgáltató-definíciókban', () => {
  const src = readFileSync('src/lib/studio/constants.ts', 'utf8');
  expect(src).not.toMatch(/sk-[A-Za-z0-9]{20,}/);
  expect(src).not.toMatch(/AIza[A-Za-z0-9]{20,}/);
});
