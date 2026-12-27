import { describe, expect, test } from 'bun:test';
import {
  buildWfContext,
  estimateTokens,
  parseStructured,
  projectContext,
  structuredSummary,
} from '../../src/lib/studio/workflow-structured';
import {
  generateSoundAsset,
  parseImageSpecs,
  parseSoundSpecs,
  pollinationsImageUrl,
  samplesToWavDataUrl,
  synthSamples,
} from '../../src/lib/studio/media';
import { assetManifest, licenceListText, STARTER_ASSETS } from '../../src/lib/studio/asset-library';
import { mergeAssetData, splitProjectsForStorage } from '../../src/lib/studio/asset-db';
import { embedAssets, previewDoc } from '../../src/lib/studio/preview';
import { extractInlineScripts, staticCheck, syntaxErrorOf } from '../../src/lib/studio/preview-check';
import { extractPathBlocks, findStyleBible, projectWithStepCode } from '../../src/lib/studio/workflow-run';
import { buildProjectZip, importZipData } from '../../src/lib/studio/exporters';
import type { Project, WfStep } from '../../src/lib/studio/types';

function proj(partial: Partial<Project> = {}): Project {
  return {
    id: 'p1',
    name: 'Teszt játék',
    created: 0,
    updated: 0,
    lang: 'html',
    files: [
      { id: 'f1', name: 'index.html', lang: 'html', code: '<html><body><img src="assets/hos.svg"><script>console.log(1)</script></body></html>' },
      { id: 'f2', name: 'stilus.css', lang: 'css', code: 'body{margin:0}' },
    ],
    activeFileId: 'f1',
    chat: [],
    assets: [
      { id: 'a1', name: 'hos.svg', type: 'image', data: 'data:image/svg+xml;utf8,%3Csvg%3E', size: 100, role: 'főhős sprite', source: 'teszt', licence: 'CC0' },
    ],
    components: [],
    scenes: [],
    workflow: { steps: [], running: false },
    ...partial,
  };
}

function step(partial: Partial<WfStep>): WfStep {
  return { id: 's1', prompt: '', pid: 'pollinations', model: 'openai', status: 'done', result: '', error: '', meta: '', ...partial };
}

describe('strukturált kimenetek', () => {
  test('terv JSON validálása style bible-lel', () => {
    const d = parseStructured('Szöveg\n```json\n{"tipus":"terv","cel":"Ugrálós játék","fo_funkciok":["ugrás"],"kepernyok":["menü"],"stilus":"pixel art, oldalnézet"}\n```');
    expect(d?.tipus).toBe('terv');
    expect(structuredSummary(d)).toContain('Style bible: pixel art');
  });
  test('terv játszhatósági mezői a kontextusban is megjelennek', () => {
    const d = parseStructured(
      '```json\n{"tipus":"terv","cel":"Platformer","mechanika":"ugrás és ütközés","palyak":["első"],"ellensegek":["goomba"],"gyozes":"cél","vereseg":"élet nulla","eszkozlista":["hős.png"],"hanglista":["ugras.wav"],"jatekos_terv":{"billentyuzet":"nyilak","erintes":"gombok","ugras_magassag":"változó"}}\n```',
    );
    expect(d?.tipus).toBe('terv');
    const summary = structuredSummary(d);
    expect(summary).toContain('Mechanika: ugrás és ütközés');
    expect(summary).toContain('billentyűzet — nyilak');
    expect(summary).toContain('Ugrás: változó');
  });
  test('paletta hex-validálás: hibás hex elutasítva', () => {
    expect(parseStructured('{"tipus":"paletta","szinek":[{"nev":"x","hex":"piros"}]}')).toBe(null);
    const ok = parseStructured('{"tipus":"paletta","szinek":[{"nev":"háttér","hex":"#101828"}],"stilus_bible":"sötét neon"}');
    expect(ok?.tipus).toBe('paletta');
    expect(structuredSummary(ok)).toContain('sötét neon');
  });
  test('feladatlista és kontextus-tömörítés', () => {
    const tasks = parseStructured('{"tipus":"feladatok","feladatok":[{"cim":"Sprite-ok","tipus":"grafika","nagysag":"nagy"}]}');
    const ctx = buildWfContext(
      [step({ result: 'hosszú próza '.repeat(500), structured: tasks }), step({ id: 's2', result: '```html\n<html>kód</html>\n``` magyarázat' })],
      2
    );
    expect(ctx).toContain('[grafika/nagy] Sprite-ok');
    expect(ctx).not.toContain('hosszú próza hosszú próza');
    expect(ctx).toContain('[kódblokk a projektben]');
  });
  test('tokenbecslés', () => {
    expect(estimateTokens('')).toBe(0);
    expect(estimateTokens('x'.repeat(350))).toBe(100);
  });
});

describe('többfájlos kontextus', () => {
  test('fájllista + aktív + társfájl a promptban', () => {
    const ctx = projectContext(proj());
    expect(ctx).toContain('index.html');
    expect(ctx).toContain('stilus.css');
    expect(ctx).toContain('AKTÍV');
    expect(ctx).toContain('body{margin:0}');
  });
  test('útvonalas blokk a célfájlba kerül, nem a fő fájlba', () => {
    const p = proj();
    const blocks = extractPathBlocks('```css stilus.css\nbody{color:red}\n```');
    expect(blocks[0].path).toBe('stilus.css');
    const temp = projectWithStepCode(p, '```css stilus.css\nbody{color:red}\n```');
    expect(temp?.files.find((f) => f.name === 'stilus.css')?.code).toContain('color:red');
    expect(temp?.files.find((f) => f.name === 'index.html')?.code).toContain('hos.svg');
  });
});

describe('kép- és hanglépés magja', () => {
  test('IMAGE sorok szereppel', () => {
    const specs = parseImageSpecs('IMAGE: hos.jpg | főhős sprite | a brave knight, side view\nIMAGE: hatter.jpg | dark forest background');
    expect(specs.length).toBe(2);
    expect(specs[0].role).toBe('főhős sprite');
    expect(specs[0].prompt).toContain('knight');
    expect(specs[1].role).toBeUndefined();
  });
  test('Pollinations URL prompt-kódolással', () => {
    const url = pollinationsImageUrl('a cat & dog');
    expect(url).toContain('image.pollinations.ai/prompt/a%20cat%20%26%20dog');
    expect(url).toContain('model=flux');
  });
  test('SOUND sorok és WAV szintézis', () => {
    const specs = parseSoundSpecs('SOUND: ugras.wav | ugrás\nHANG: pont.wav | pont | 880');
    expect(specs.map((s) => s.kind)).toEqual(['ugras', 'pont']);
    const asset = generateSoundAsset(specs[0]);
    expect(asset.type).toBe('audio');
    expect(asset.data.startsWith('data:audio/wav;base64,')).toBe(true);
    expect(asset.licence).toContain('CC0');
    const wav = samplesToWavDataUrl(synthSamples('gyozelem'));
    const head = Buffer.from(wav.split(',')[1], 'base64').subarray(0, 4).toString();
    expect(head).toBe('RIFF');
  });
  test('style bible megtalálása korábbi lépésből', () => {
    const steps = [step({ structured: { tipus: 'paletta', szinek: [{ nev: 'x', hex: '#fff' }], stilus_bible: 'pixel art, vastag körvonal' } })];
    expect(findStyleBible(steps)).toContain('pixel art');
  });
});

describe('asszet-könyvtár, manifest, IndexedDB-mag', () => {
  test('beépített készlet CC0 licenccel', () => {
    expect(STARTER_ASSETS.length).toBeGreaterThanOrEqual(10);
    for (const d of STARTER_ASSETS) {
      const a = d.make();
      expect(a.data.length).toBeGreaterThan(50);
      expect(a.licence).toContain('CC0');
      expect(a.source).toBeTruthy();
    }
  });
  test('manifest és licenclista', () => {
    const p = proj();
    const man = assetManifest(p.assets);
    expect(man[0].hivatkozas).toBe('assets/hos.svg');
    expect(man[0].szerep).toBe('főhős sprite');
    expect(licenceListText(p.assets, p.name)).toContain('CC0');
  });
  test('split/merge: adat külön, metaadat marad', () => {
    const p = proj();
    const { stripped, assetData } = splitProjectsForStorage([p]);
    expect(stripped[0].assets[0].data).toBe('');
    expect(stripped[0].assets[0].role).toBe('főhős sprite');
    expect(assetData.length).toBe(1);
    const merged = mergeAssetData(stripped, new Map(assetData.map((x) => [x.key, x.data])));
    expect(merged[0].assets[0].data).toContain('data:image/svg');
  });
});

describe('előnézet-beágyazás és ellenőrző hurok magja', () => {
  test('assets/ hivatkozás dataURL-re cserélődik előnézetben', () => {
    const p = proj();
    expect(embedAssets('<img src="assets/hos.svg">', p)).toContain('data:image/svg');
    const doc = previewDoc(p) || '';
    expect(doc).toContain('data:image/svg');
    expect(doc).toContain('KS_ASSETS');
  });
  test('statikus ellenőrzés: szintaxishiba és hiányzó asszet hiba', () => {
    const bad = proj({
      files: [{ id: 'f1', name: 'index.html', lang: 'html', code: '<html><body><img src="assets/nincs.png"><script>function( {</script></body></html>' }],
      assets: [],
    });
    const chk = staticCheck(bad);
    expect(chk.errors.some((e) => e.includes('Hiányzó asszet'))).toBe(true);
    expect(chk.errors.some((e) => e.includes('szintaxishiba'))).toBe(true);
    expect(staticCheck(proj()).errors).toEqual([]);
    expect(syntaxErrorOf('const a = 1;')).toBe(null);
    expect(extractInlineScripts('<script src="x.js"></script><script>var a=1</script>').length).toBe(1);
  });
});

describe('ZIP manifest + licenc körút', () => {
  test('ASSET-MANIFEST.json és LICENCEK.txt a ZIP-ben, import visszaadja a szerepet', async () => {
    const p = proj();
    const zip = await buildProjectZip(p);
    expect(zip.file('ASSET-MANIFEST.json')).toBeTruthy();
    expect(zip.file('LICENCEK.txt')).toBeTruthy();
    const man = JSON.parse(await zip.file('ASSET-MANIFEST.json')!.async('string'));
    expect(man[0].szerep).toBe('főhős sprite');
    const blob = await zip.generateAsync({ type: 'blob' });
    const back = await importZipData(blob);
    expect(back?.assets[0].role).toBe('főhős sprite');
    expect(back?.assets[0].licence).toBe('CC0');
    expect(back?.files.some((f) => f.name === 'ASSET-MANIFEST.json')).toBe(false);
  });
});
