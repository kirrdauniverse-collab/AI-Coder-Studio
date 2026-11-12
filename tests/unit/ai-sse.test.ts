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
