import { test, expect } from 'bun:test';
import { redactSecrets, redactSecretValue, REDACTED_SECRET } from '../../src/lib/studio/key-redaction';
import { buildProjectZip } from '../../src/lib/studio/exporters';
import type { Project } from '../../src/lib/studio/types';

const fakeGoogle = 'AIza' + 'A'.repeat(32);
const fakeOpenRouter = 'sk-or-v1-' + 'b'.repeat(32);
const fakeGithub = 'ghp_' + 'c'.repeat(36);

test('redactSecrets: ismert kulcsminták és pontos tárolt értékek eltűnnek', () => {
  const out = redactSecrets(`a ${fakeGoogle} b ${fakeOpenRouter} c ${fakeGithub} d sajat-titok-123456`, ['sajat-titok-123456']);
  expect(out).not.toContain(fakeGoogle);
  expect(out).not.toContain(fakeOpenRouter);
  expect(out).not.toContain(fakeGithub);
  expect(out).not.toContain('sajat-titok-123456');
  expect(out).toContain(REDACTED_SECRET);
});

test('redactSecretValue: kulcsmezők és beágyazott szöveg is redaktált', () => {
  const out = redactSecretValue({ apiKey: fakeGoogle, nested: [{ code: `const k="${fakeOpenRouter}"` }] });
  expect(JSON.stringify(out)).not.toContain(fakeGoogle);
  expect(JSON.stringify(out)).not.toContain(fakeOpenRouter);
});

test('ZIP-export nem viszi tovább a projektkódba került kulcsot', async () => {
  const p = {
    id: 'p1', name: 'Teszt', created: 0, updated: 0, lang: 'html',
    files: [{ id: 'f1', name: 'index.html', lang: 'html', code: `<script>const k="${fakeGoogle}"</script>` }],
    activeFileId: 'f1', chat: [], components: [], scenes: [], workflow: { steps: [], running: false }, assets: [],
  } as unknown as Project;
  const zip = await buildProjectZip(p);
  const html = await zip.file('index.html')!.async('string');
  expect(html).not.toContain(fakeGoogle);
  expect(html).toContain(REDACTED_SECRET);
});
