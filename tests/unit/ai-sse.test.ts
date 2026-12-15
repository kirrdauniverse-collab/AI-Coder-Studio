/* Kódstúdió egységteszt — ai.ts SSE (streaming) sorfigyelő
 * Futás: bun test
 * A sseDelta az OpenAI-kompatibilis streaming válaszok (data: {...}) sorait
 * dolgozza fel — itt ennek tükörzését ellenőrizzük. */

import { test, expect } from 'bun:test';
import { sseDelta } from '../../src/lib/studio/ai';

test('normál delta sor kinyerése', () => {
  expect(sseDelta('data: {"choices":[{"delta":{"content":"Hel"}}]}')).toBe('Hel');
  expect(sseDelta('data: {"choices":[{"delta":{"content":"ló világ"}}]}')).toBe('ló világ');
});

test('[DONE] zárósor → üres', () => {
  expect(sseDelta('data: [DONE]')).toBe('');
});

test('nem-data sor, üres sor, sérült JSON → üres', () => {
  expect(sseDelta('event: ping')).toBe('');
  expect(sseDelta('')).toBe('');
  expect(sseDelta('data: {nem json')).toBe('');
});

test('delta nélküli JSON → üres (nem dob hibát)', () => {
  expect(sseDelta('data: {"choices":[{"delta":{}}]}')).toBe('');
  expect(sseDelta('data: {"choices":[]}')).toBe('');
  expect(sseDelta('data: {"error":{"message":"x"}}')).toBe('');
});

test('szóköz-tűrés: "data:" utáni whitespace nem számít', () => {
  expect(sseDelta('data:  {"choices":[{"delta":{"content":"a"}}]}')).toBe('a');
});

/* A teljes streaming-olvasó logika szimulálása: ugyanaz a sorbontás,
 * amit a callProvider végez — ellenőrzés, hogy a darabok összeállnak. */
test('SSE stream szimuláció: darabokból teljes szöveg', () => {
  const chunks = [
    'data: {"choices":[{"delta":{"content":"Sze"}}]}\n\n',
    'data: {"choices":[{"delta":{"content":"retlen "}}]}\n\n',
    'data: {"choices":[{"delta":{"content":"válasz"}}]}\n\ndata: [DONE]\n\n',
  ];
  let buf = '';
  let full = '';
  for (const c of chunks) {
    buf += c;
    const lines = buf.split('\n');
    buf = lines.pop() || '';
    for (const line of lines) {
      const d = sseDelta(line);
      if (d) full += d;
    }
  }
  expect(full).toBe('Szeretlen válasz');
});

import { sseFinishReason, maxTokensFor, boundTextMiddle, toGoogleParts } from '../../src/lib/studio/ai';

test('sseFinishReason: length csonkolás felismerése', () => {
  expect(sseFinishReason('data: {"choices":[{"delta":{},"finish_reason":"length"}]}')).toBe('length');
  expect(sseFinishReason('data: {"choices":[{"delta":{"content":"x"},"finish_reason":null}]}')).toBe('');
  expect(sseFinishReason('data: [DONE]')).toBe('');
});

test('maxTokensFor: szolgáltatónkénti limit, ismeretlennél konzervatív', () => {
  expect(maxTokensFor('openrouter')).toBe(8192);
  expect(maxTokensFor('google')).toBe(8192);
  expect(maxTokensFor('glm')).toBe(4096);
  // Pollinations: 8192 (2026-12-15 Mario-futás: 4096-nál a grafikai lépés csonkolódott)
  expect(maxTokensFor('pollinations')).toBe(8192);
  expect(maxTokensFor('nincs-ilyen')).toBe(4096);
});

test('boundTextMiddle: korlát alatt érintetlen, felette jelölt rövidítés', () => {
  expect(boundTextMiddle('rövid', 100)).toBe('rövid');
  const long = 'A'.repeat(500) + 'B'.repeat(500);
  const out = boundTextMiddle(long, 200, 'teszt');
  expect(out.length).toBeLessThan(300);
  expect(out).toContain('rövidítve');
  expect(out.startsWith('A')).toBe(true);
  expect(out.endsWith('B')).toBe(true);
});

test('toGoogleParts: kép dataURL inlineData formátumban, szöveg text részben', () => {
  expect(toGoogleParts('szia')).toEqual([{ text: 'szia' }]);
  const parts = toGoogleParts([
    { type: 'text', text: 'mi van a képen?' },
    { type: 'image_url', image_url: { url: 'data:image/png;base64,iVBORw0KGgo=' } },
  ]);
  expect(parts).toEqual([
    { text: 'mi van a képen?' },
    { inlineData: { mimeType: 'image/png', data: 'iVBORw0KGgo=' } },
  ]);
});
