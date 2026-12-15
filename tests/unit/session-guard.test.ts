/* Kódstúdió egységteszt — /api/session védelem (1. kör, 5. tétel)
 * Futás: bun test */

import { test, expect } from 'bun:test';
import {
  crossSiteFetch,
  hostnameOfHost,
  isLoopbackHost,
  legacySessionFilePath,
  originAllowed,
  sessionFilePath,
} from '../../src/lib/studio/session-guard';

test('originAllowed: saját origin és loopback álnevek átmennek', () => {
  expect(originAllowed('http://localhost:3000', 'localhost:3000')).toBe(true);
  expect(originAllowed('http://127.0.0.1:3000', 'localhost:3000')).toBe(true);
  expect(originAllowed('http://localhost:3000', '127.0.0.1:3000')).toBe(true);
  expect(originAllowed(null, 'localhost:3000')).toBe(true); // nem böngésző kliens
});

test('originAllowed: idegen origin és sandboxolt iframe (null) tiltott', () => {
  expect(originAllowed('https://evil.example', 'localhost:3000')).toBe(false);
  expect(originAllowed('null', 'localhost:3000')).toBe(false);
  expect(originAllowed('http://localhost:9999', 'localhost:3000')).toBe(false);
  expect(originAllowed('nem-url', 'localhost:3000')).toBe(false);
});

test('crossSiteFetch és loopback felismerés', () => {
  expect(crossSiteFetch('cross-site')).toBe(true);
  expect(crossSiteFetch('same-origin')).toBe(false);
  expect(crossSiteFetch(null)).toBe(false);
  expect(isLoopbackHost('localhost')).toBe(true);
  expect(isLoopbackHost('127.0.0.1')).toBe(true);
  expect(isLoopbackHost('::1')).toBe(true);
  expect(isLoopbackHost('192.168.1.10')).toBe(false);
  expect(hostnameOfHost('localhost:3000')).toBe('localhost');
  expect(hostnameOfHost('[::1]:3000')).toBe('::1');
});

test('sessionFilePath: rögzített hely, env felülírja, nem cwd-függő', () => {
  expect(sessionFilePath({}, '/home/teszt')).toBe('/home/teszt/.kodstudio/studio-session.json');
  expect(sessionFilePath({ SESSION_FILE: '/var/data/s.json' }, '/home/teszt')).toBe('/var/data/s.json');
  expect(sessionFilePath({ SESSION_FILE: 'relativ/s.json' }, '/home/teszt')).toBe('/home/teszt/relativ/s.json');
  expect(legacySessionFilePath('/app')).toBe('/app/db/studio-session.json');
});
