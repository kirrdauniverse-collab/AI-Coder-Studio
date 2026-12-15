/* Kódstúdió egységteszt — 4. kör: Pollinations modellista/útvonal
 * Futás: bun test
 * 2026-12-15 élő ellenőrzés: a régi text.pollinations.ai névtelen listán
 * csak a hibás openai-fast volt, a beépített modellek 404-et adtak.
 * A valós lista a gen.pollinations.ai/v1/models (198 tétel), chat kulccsal. */

import { test, expect } from 'bun:test';
import { parsePollinationsModels, pollinationsHelp } from '../../src/lib/studio/ai';
import { PROVIDERS } from '../../src/lib/studio/constants';

test('Pollinations útvonal a gen.pollinations.ai/v1', () => {
  expect(PROVIDERS.pollinations.base).toBe('https://gen.pollinations.ai/v1');
});

test('beépített lista: nincs elavult modellnév, minden id szolgáltató/modell alakú', () => {
  const ids = PROVIDERS.pollinations.models.map(([id]) => id);
  for (const stale of ['openai-fast', 'openai', 'openai-large', 'openai-reasoning', 'qwen-coder', 'llama', 'mistral', 'deepseek-reasoning', 'phi']) {
    expect(ids).not.toContain(stale);
  }
  expect(ids.length).toBeGreaterThanOrEqual(8);
  for (const id of ids) expect(id).toContain('/');
  // alapértelmezett (első) modell az olcsó, egészséges nano
  expect(ids[0]).toBe('openai/gpt-5.4-nano');
});

test('parsePollinationsModels: nem-közösségi, élő szöveg- és képi modell marad kategóriával', () => {
  const raw = {
    data: [
      { id: 'openai/gpt-5.4-nano', title: 'GPT-5.4 Nano', category: 'text', community: false, health: { status: 'healthy' } },
      { id: 'black-forest-labs/flux.1-schnell', title: 'FLUX.1 Schnell', category: 'image', community: false, health: { status: 'healthy' } },
      { id: 'openai/tts-1', title: 'TTS-1', category: 'audio', community: false, health: { status: 'healthy' } },
      { id: 'openai/text-embedding-3-small', category: 'embedding', community: false, health: { status: 'healthy' } },
      { id: 'community/valaki/modell', title: 'Közösségi', category: 'text', community: true, health: { status: 'healthy' } },
      { id: 'openai/gpt-audio-mini', title: 'GPT Audio Mini', category: 'text', community: false, health: { status: 'healthy' } },
      { id: 'pollinations/midijourney', title: 'MIDIjourney', category: 'text', community: false, health: { status: 'down' } },
      { id: 'qwen/qwen3guard-gen-8b', title: 'Qwen3Guard 8B', category: 'text', community: false, health: { status: 'healthy' } },
      { id: 'meta/llama-3.3-70b-instruct', category: 'text', community: false, health: { status: 'healthy' } },
      { id: 'openai/gpt-5.4-nano', title: 'Duplikátum', category: 'text', community: false, health: { status: 'healthy' } },
    ],
  };
  expect(parsePollinationsModels(raw)).toEqual([
    ['openai/gpt-5.4-nano', 'GPT-5.4 Nano (Pollinations)', 'vision'],
    ['black-forest-labs/flux.1-schnell', 'FLUX.1 Schnell (Pollinations)', 'image'],
    ['meta/llama-3.3-70b-instruct', 'meta/llama-3.3-70b-instruct', 'text'],
  ]);
});

test('parsePollinationsModels: hibás bemenet → üres lista, nem dob', () => {
  expect(parsePollinationsModels(null)).toEqual([]);
  expect(parsePollinationsModels({})).toEqual([]);
  expect(parsePollinationsModels([{ name: 'openai-fast' }])).toEqual([]);
});

test('pollinationsHelp: 401 kulcsra, 400/404 elavult listára mutat magyarul', () => {
  expect(pollinationsHelp(401, '')).toContain('auth.pollinations.ai');
  expect(pollinationsHelp(401, '')).toContain('401');
  expect(pollinationsHelp(404, 'not found')).toContain('elavult');
  expect(pollinationsHelp(400, 'bad alias')).toContain('⟳');
  expect(pollinationsHelp(402, '')).toContain('kvótája');
});
