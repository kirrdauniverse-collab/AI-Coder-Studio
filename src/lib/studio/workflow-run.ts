/* Kódstúdió — workflow-lépés végrehajtása (2. kör)
 * Egy lépés teljes futása egy helyen: prompt-építés tömörített kontextussal
 * és többfájlos projekt-kontextussal, modellhívás, strukturált kimenet
 * validálása, kép-/hanggenerálás asszetként, kódlépésnél automatikus
 * ellenőrző hurok hibakereső visszacsatolással (max 2 kör).
 * A store csak az állapotot frissíti a visszaadott eredmény alapján. */

import { callProviderDetailed, TRUNCATION_NOTICE } from './ai';
import { PROVIDERS } from './constants';
import {
  DEFAULT_SOUND_SPECS,
  generateImageAsset,
  generateSoundAsset,
  parseImageSpecs,
  parseSoundSpecs,
} from './media';
import { extractCode, LANG_MAP } from './preview';
import { checkProject, MAX_CHECK_ROUNDS, type CheckResult } from './preview-check';
import {
  buildWfContext,
  estimateTokens,
  findPlan,
  parseStructured,
  playabilityImplementationInstruction,
  projectContext,
  structuredInstruction,
  validatePlayabilityCompliance,
} from './workflow-structured';
import type { Asset, LangKey, Project, WfCheckInfo, WfStep } from './types';
import { uid } from './storage';
import { assetManifestText } from './asset-library';
import { biblePaletteFromStructured, processGeneratedImage, validateAssets } from './asset-edit';
import { isVisionCapableModel, screenshotMessageParts } from './screenshot';

export interface StepOutcome {
  result: string;
  structured?: unknown;
  tokensIn: number;
  tokensOut: number;
  check?: WfCheckInfo;
  assets: Asset[]; // a projektbe felveendő új asszetek
  error?: string; // részleges hiba (pl. képgenerálás elhasalt) — az eredmény megmarad
  truncated: boolean;
  screenshot?: string; // ellenőrző hurok előnézet-képe (3. kör)
  screenshotUsed?: boolean;
}

function assetInventory(p: Project): string {
  return assetManifestText(p.assets || []);
}

/** Style bible kinyerése a korábbi lépések strukturált kimenetéből vagy
 *  az aktuális lépés palettájából — minden generált kép ezt követi. */
export function findStyleBible(steps: WfStep[], currentResult?: string): string {
  const fromText = (t?: string) => {
    if (!t) return '';
    const d = parseStructured(t) as { stilus_bible?: string; stilus?: string } | null;
    return d?.stilus_bible || d?.stilus || '';
  };
  const cur = fromText(currentResult);
  if (cur) return cur;
  for (let i = steps.length - 1; i >= 0; i--) {
    const d = steps[i].structured as { stilus_bible?: string; stilus?: string } | undefined;
    if (d?.stilus_bible || d?.stilus) return d.stilus_bible || d.stilus || '';
    const t = fromText(steps[i].result);
    if (t) return t;
  }
  return '';
}

/** Egy lépésben legfeljebb ennyi kép/hang készül. A Mario-benchmark
 *  legalább 7 képet kér (hős, 2+ ellenfél, csempe, érme, 2 parallax),
 *  a DOOM 7 hangot — a korábbi 4/6-os korlát ezeket némán levágta
 *  (2026-12-15 élő futás). A korlát fölötti tételek most jelzést kapnak. */
export const MAX_IMAGE_SPECS = 8;
export const MAX_SOUND_SPECS = 8;

function kindInstruction(step: WfStep): string {
  if (step.kind === 'image') {
    return `\n\nFONTOS: sprite/objektum-készletet tervezz egységes stílusban (style bible). A válasz végén soronként adj legfeljebb ${MAX_IMAGE_SPECS} képpromptot pontosan ebben a formában: IMAGE: fajlnev.png | szerep (pl. főhős sprite, ellenfél sprite-sheet 4x2 8fps) | angol képprompt. A képprompt legyen RÉSZLETES jelenetleírás, ne pár szavas címke: legalább 25-40 angol szóban írd le a témát, a kompozíciót, a fényt, a színeket és a hangulatot — a rövid, általános prompt gyenge, üres képet ad. Háttér/parallax szerepnél írd le külön az előteret, a középtávot és a távoli hátteret (hegyek, égbolt, felhők), szereplő és szöveg nélkül; a háttér széles 16:9 képként készül. Sprite-nál írd le a szereplő kinézetét, ruháját, pózát és nézetét (pl. side view), és egyszínű (magenta) hátteret kérj a promptban, hogy átlátszóvá tehető legyen; animált szereplőnél sprite-sheet rácsot adj meg (pl. 4x2). Textúra szerepnél varrat nélküli, teljes képet kitöltő mintát kérj. Ezekből valódi képek készülnek asszetként, mindegyik ugyanazzal a style bible-lel. Ebben a lépésben NE írj kódot vagy HTML-t — csak rövid bevezető és az IMAGE: sorok kellenek.`;
  }
  if (step.kind === 'sound') {
    return `\n\nFONTOS: a válasz végén soronként sorold fel a hangokat (legfeljebb ${MAX_SOUND_SPECS}) pontosan ebben a formában: SOUND: fajlnev.wav | tipus — tipus: ugras, pont, talalat, vesztes, gyozelem, katt, dallam. Ezekből valódi WAV hangfájlok készülnek asszetként. Ebben a lépésben NE írj kódot vagy HTML-t — csak rövid bevezető és a SOUND: sorok kellenek (a játékkód külön lépésben készül).`;
  }
  if (step.kind === 'code') {
    // A csonkolt kódlépés a Mario-futás legdrágább hibája volt: a modell
    // 20k+ karakteres játékot kezdett, a tokenlimit félbevágta, és nem
    // maradt futtatható fájl. Tömör, lezárt kódblokk kell.
    return '\n\nFONTOS: a kód legyen tömör és TELJES: egyetlen lezárt kódblokk, legfeljebb kb. 14000 karakter. Inkább rövidebb, de végigjátszható játék, mint félbevágott nagy. Ne írj hosszú magyarázatot a kód elé/után. Ha egy asszet hiányzik, procedurális (canvas-rajzolt) tartalékkal helyettesítsd, hogy a játék asszet nélkül is fusson.';
  }
  return '';
}

/** Kódblokkok útvonallal együtt egy AI-válaszból. */
export function extractPathBlocks(text: string): { path: string; code: string; lang: string }[] {
  const re = /```([^\n`]*)\n([\s\S]*?)```/g;
  const out: { path: string; code: string; lang: string }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const tokens = m[1].trim().split(/\s+/).filter(Boolean);
    const path = tokens.find((t) => /^[\w.\-\/\[\]]+\.\w+$/.test(t));
    if (path) out.push({ path, code: m[2], lang: (tokens[0] || '').toLowerCase() });
  }
  return out;
}

/** Ideiglenes projekt a lépés kódjával az ellenőrzéshez: útvonalas blokkok
 *  a célfájlokba, útvonal nélküli kód az aktív fájlba kerül. */
export function projectWithStepCode(p: Project, result: string): Project | null {
  const pathBlocks = extractPathBlocks(result);
  const files = p.files.map((f) => ({ ...f }));
  if (pathBlocks.length) {
    for (const b of pathBlocks) {
      const clean = b.path.replace(/\\/g, '/').split('/').filter((s) => s && s !== '.' && s !== '..').join('/');
      const idx = files.findIndex((f) => f.name === clean);
      const ext = (clean.split('.').pop() || 'txt').toLowerCase();
      const lang = (LANG_MAP[ext] || 'text') as LangKey;
      if (idx >= 0) files[idx] = { ...files[idx], code: b.code, lang };
      else files.push({ id: uid(), name: clean, lang, code: b.code });
    }
    return { ...p, files };
  }
  const block = extractCode(result);
  if (!block) return null;
  const activeId = p.activeFileId;
  const lang = (LANG_MAP[block.lang] || undefined) as LangKey | undefined;
  return {
    ...p,
    files: files.map((f) => (f.id === activeId ? { ...f, code: block.code, lang: lang || f.lang } : f)),
  };
}

function replaceCodeBlock(result: string, newCode: string): string {
  const re = /```([^\n`]*)\n[\s\S]*?```/g;
  let last: RegExpExecArray | null = null;
  let m: RegExpExecArray | null;
  while ((m = re.exec(result))) last = m;
  if (!last) return result + '\n\n```\n' + newCode + '\n```';
  const head = '```' + last[1] + '\n';
  return result.slice(0, last.index) + head + newCode.replace(/\n$/, '') + '\n```' + result.slice(last.index + last[0].length);
}

export async function executeStep(opts: {
  project: Project;
  step: WfStep;
  index: number;
  allSteps: WfStep[];
  systemPrompt: string;
  signal: AbortSignal;
  fallbackModel: string;
  onProgress?: (note: string) => void;
}): Promise<StepOutcome> {
  const { project: p, step, index, allSteps, systemPrompt, signal } = opts;
  const plan = step.kind === 'code' ? findPlan(allSteps, index) : null;
  const context = buildWfContext(allSteps, index);
  const user =
    (context ? `A korábbi lépések eredménye (tömörített kontextus — építs rá, ne ismételd szó szerint):\n${context}\n\n` : '') +
    projectContext(p) +
    assetInventory(p) +
    `\n\nFeladat ebben a lépésben:\n${step.prompt}` +
    structuredInstruction(step.prompt, step.kind) +
    kindInstruction(step) +
    (plan ? playabilityImplementationInstruction(plan) : '');
  const tokensIn = estimateTokens(systemPrompt + user);
  const model = step.model || opts.fallbackModel;
  // Kritikus/tesztelő lépés: az utolsó előnézet-képernyőkép csatolása
  // látó modellnek, hogy a bírálat a valódi látványról szóljon (3. kör).
  const wantsCritic = /kritikus|b[ií]r[aá]l|tesztel|ellen[oő]rizd a j[aá]t[eé]kot|n[eé]zd meg/i.test(step.prompt);
  const shotForCritic = wantsCritic && p.lastScreenshot?.dataUrl && isVisionCapableModel(model, step.pid)
    ? p.lastScreenshot.dataUrl
    : undefined;
  let detailed = await callProviderDetailed(step.pid, model, [
    { role: 'system', content: systemPrompt },
    {
      role: 'user',
      content: shotForCritic
        ? (screenshotMessageParts(user + '\n\nA csatolt kép az előnézet utolsó képernyőképe — ez alapján bíráld a látványt is.', shotForCritic) as never)
        : user,
    },
  ], signal);
  // Csonkolt kódlépés: egy újrapróbálás kifejezetten tömör kóddal.
  // A félbevágott, lezáratlan kódblokk nem futtatható és nem ellenőrizhető
  // — korábban ilyenkor a lépés némán „kész” lett használhatatlan kóddal,
  // és csak a kritikus mondta ki, hogy 0/10 (2026-12-15 Mario-futás).
  if (step.kind === 'code' && detailed.truncated) {
    opts.onProgress?.('A kódválasz csonkolt, újrapróbálás tömör kóddal…');
    try {
      const retry = await callProviderDetailed(step.pid, model, [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content:
            user +
            '\n\nFIGYELEM: az előző próbálkozásod a tokenlimit miatt félbevágódott, használhatatlan. Most írj LÉNYEGESEN rövidebb, tömör, de teljes és lezárt kódot: legfeljebb kb. 10000 karakter, minimális magyarázat, procedurális rajzolás a díszítő részletek helyett. A játszható mag (bemenet, fizika, ütközés, cél, HUD) kötelező, minden más elhagyható.',
        },
      ], signal);
      if (!retry.truncated && (extractCode(retry.text) || extractPathBlocks(retry.text).length)) {
        detailed = {
          ...retry,
          note: '⚠️ Az első kódválasz csonkolt volt, ezért tömör kóddal újrapróbáltam — ez a második, teljes változat.' + (retry.note ? '\n' + retry.note : ''),
        };
      }
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') throw e;
      // az újrapróbálás hibája nem írja felül az eredeti eredményt
    }
  }
  let result = (detailed.truncated ? detailed.text + TRUNCATION_NOTICE : detailed.text).trim();
  if (detailed.note) result += '\n\n' + detailed.note;
  const structured = parseStructured(result) || undefined;
  const assets: Asset[] = [];
  let error: string | undefined;
  let check: WfCheckInfo | undefined;
  let screenshot: string | undefined;

  if (step.kind === 'image') {
    const allSpecs = parseImageSpecs(result, 99);
    const specs = allSpecs.slice(0, MAX_IMAGE_SPECS);
    const droppedImages = allSpecs.slice(MAX_IMAGE_SPECS);
    if (!specs.length) {
      error = 'A modell nem adott IMAGE: sorokat, így kép nem készült. A terv/paletta az eredményben megmaradt — futtasd újra a lépést (↻), akár másik modellel.';
    } else {
      const notes: string[] = [];
      if (droppedImages.length) {
        notes.push(
          `- ⚠️ A modell ${allSpecs.length} képet kért, ebből legfeljebb ${MAX_IMAGE_SPECS} készül egy lépésben — kimaradt: ${droppedImages.map((s) => s.name).join(', ')}. Futtasd újra a lépést (↻) a hiányzókért, vagy kérj kevesebb asszetet.`
        );
      }
      let imageFailures = 0;
      for (const spec of specs) {
        opts.onProgress?.('Kép generálása: ' + spec.name);
        try {
          const raw = await generateImageAsset(spec, signal, findStyleBible(allSteps, result), opts.onProgress);
          const asset = await processGeneratedImage(raw);
          assets.push(asset);
          notes.push(
            `- ✅ ${asset.name} (${Math.round((asset.size || 0) / 1024)} KB${asset.transparent ? ', átlátszó háttér' : ''}${asset.animation ? `, sprite-sheet ${asset.animation.cols}×${asset.animation.rows} ${asset.animation.fps}fps` : ''}) — hivatkozás: assets/${asset.name}`
          );
          for (const w of asset.styleWarnings || []) notes.push(`  - ⚠️ ${w}`);
        } catch (e) {
          if (e instanceof Error && e.name === 'AbortError') throw e;
          const msg = e instanceof Error ? e.message : String(e);
          notes.push(`- ❌ ${spec.name}: ${msg}`);
          imageFailures++;
          error = 'Képgenerálási hiba: ' + msg;
        }
      }
      // Részleges siker: ha legalább egy kép elkészült, a workflow megy
      // tovább a meglévő asszetekkel (a hiányt a fenti ❌ sorok és a
      // benchmark-validálás őszintén jelzik) — korábban egyetlen 402-es
      // kép az egész futást megállította (2026-12-15 Mario-futás).
      if (assets.length > 0 && imageFailures > 0) {
        notes.push(
          `- ⚠️ ${imageFailures} kép nem készült el, de ${assets.length} igen — a workflow a meglévő asszetekkel folytatódik. A hiányzókért futtasd újra ezt a lépést (↻).`
        );
        error = undefined;
      }
      // stílus-/manifest-validálás a style bible palettája ellen (3. kör)
      const biblePalette = allSteps.flatMap((st) => biblePaletteFromStructured(st.structured));
      const validation = validateAssets(assets, biblePalette);
      for (const a of assets) {
        const warns = validation.get(a.id) || [];
        if (warns.length) {
          a.styleWarnings = [...(a.styleWarnings || []), ...warns];
          for (const w of warns) notes.push(`- ⚠️ ${a.name}: ${w}`);
        }
      }
      result += '\n\n### Generált képek\n' + notes.join('\n');
    }
  } else if (step.kind === 'sound') {
    const allSoundSpecs = parseSoundSpecs(result, 99);
    let specs = allSoundSpecs.slice(0, MAX_SOUND_SPECS);
    const droppedSounds = allSoundSpecs.slice(MAX_SOUND_SPECS);
    let defaulted = false;
    if (!specs.length) {
      specs = DEFAULT_SOUND_SPECS;
      defaulted = true;
    }
    const notes: string[] = [];
    if (droppedSounds.length) {
      notes.push(
        `- ⚠️ A modell ${allSoundSpecs.length} hangot kért, ebből legfeljebb ${MAX_SOUND_SPECS} készül egy lépésben — kimaradt: ${droppedSounds.map((s) => s.name).join(', ')}.`
      );
    }
    for (const spec of specs) {
      const asset = generateSoundAsset(spec);
      assets.push(asset);
      notes.push(`- ✅ ${asset.name} (${spec.kind}, ${Math.round((asset.size || 0) / 1024)} KB) — lejátszás: new Audio('assets/${asset.name}').play()`);
    }
    result +=
      '\n\n### Szintetizált hangok (valódi WAV asszetek)\n' +
      notes.join('\n') +
      (defaulted ? '\n(A modell nem adott SOUND: sorokat, ezért alapkészlet készült: ugrás, pont, találat, győzelem.)' : '');
  } else {
    // Automatikus ellenőrző hurok kódot tartalmazó lépésnél
    let temp = projectWithStepCode(p, result);
    if (temp) {
      const withPlanErrors = (project: Project, base: CheckResult): CheckResult => {
        if (!plan) return base;
        const code = project.files.map((f) => f.code).join('\n');
        const errors = validatePlayabilityCompliance(plan, code);
        return errors.length ? { ...base, errors: [...base.errors, ...errors] } : base;
      };
      let rounds = 0;
      let fixed = false;
      let chk = withPlanErrors(temp, await checkProject(temp));
      if (chk.screenshot) screenshot = chk.screenshot;
      while (chk.errors.length && rounds < MAX_CHECK_ROUNDS) {
        rounds++;
        opts.onProgress?.(`Ellenőrzés hibát talált, automatikus javítás (${rounds}/${MAX_CHECK_ROUNDS})…`);
        const block = extractCode(result);
        const fixPrompt =
          `Az előző kód ellenőrzése ezeket a hibákat találta:\n${chk.errors.map((e) => '- ' + e).join('\n')}\n\n` +
          `Javítsd ki a kódot. Add meg a TELJES javított fájlt egyetlen kódblokkban, a célfájl útvonalával a nyelv után. Rövid magyarázat elég.\n\nA hibás kód:\n\`\`\`${block?.lang || ''}\n${block?.code || ''}\n\`\`\``;
        try {
          const fixShot = screenshot && isVisionCapableModel(model, step.pid) ? screenshot : undefined;
          const fix = await callProviderDetailed(step.pid, model, [
            { role: 'system', content: systemPrompt },
            {
              role: 'user',
              content: fixShot
                ? (screenshotMessageParts(fixPrompt + '\n\nA csatolt kép a hibás előnézet képernyőképe.', fixShot) as never)
                : fixPrompt,
            },
          ], signal);
          const fixBlock = extractCode(fix.text);
          if (!fixBlock) break;
          const candidate = replaceCodeBlock(result, fixBlock.code);
          const candTemp = projectWithStepCode(p, candidate);
          if (!candTemp) break;
          const candChk = withPlanErrors(candTemp, await checkProject(candTemp));
          if (candChk.screenshot) screenshot = candChk.screenshot;
          if (candChk.errors.length < chk.errors.length) {
            result = candidate;
            temp = candTemp;
            chk = candChk;
            fixed = true;
          } else {
            // nem javult: nem cseréljük rosszabbra/ugyanolyanra, őszintén megállunk
            break;
          }
        } catch (e) {
          if (e instanceof Error && e.name === 'AbortError') throw e;
          break;
        }
      }
      check = { rounds, errors: chk.errors, fixed };
      if (chk.errors.length) {
        result +=
          `\n\n⚠️ **Automatikus ellenőrzés: ${chk.errors.length} hiba maradt** (${rounds} javítókör után):\n` +
          chk.errors.map((e) => '- ' + e).join('\n') +
          '\nA kód beillesztés előtt nézd át, vagy futtasd újra a lépést másik modellel.';
      } else if (fixed) {
        result += `\n\n✅ Automatikus ellenőrzés: a talált hibákat a hibakereső kör javította (${rounds} kör), az ellenőrzés most hibátlan.`;
      } else {
        result += '\n\n✅ Automatikus ellenőrzés: hibátlan (szintaxis + asszet-hivatkozások' + (typeof document !== 'undefined' ? ' + futtatási próba' : '') + ').';
      }
    } else if (step.kind === 'code') {
      // Nincs teljes, lezárt kódblokk: ez nem „kész” lépés. Őszinte hiba,
      // a workflow megáll, a felhasználó modellt válthat / újrapróbálhat.
      error =
        'A kódlépés nem adott teljes, lezárt kódblokkot' +
        (detailed.truncated ? ' (a válasz tokenlimit miatt csonkolt, a tömör újrapróbálás sem segített)' : '') +
        ' — futtasd újra a lépést (↻), akár nagyobb limitű modellel.';
      result += '\n\n❌ **' + error + '**';
    }
  }

  return {
    result,
    structured,
    tokensIn,
    tokensOut: estimateTokens(result),
    check,
    assets,
    error,
    truncated: detailed.truncated,
    screenshot,
    screenshotUsed: !!shotForCritic,
  };
}

export function stepMeta(step: WfStep, outcome: StepOutcome, ms: number): string {
  const parts = [
    `${PROVIDERS[step.pid]?.name || step.pid} · ${step.model}`,
    `${ms} ms`,
    `~${outcome.tokensIn}→${outcome.tokensOut} token (becslés)`,
  ];
  if (outcome.structured) parts.push('🧩 strukturált kimenet');
  if (outcome.assets.length) parts.push(`📦 ${outcome.assets.length} új asszet`);
  if (outcome.check) {
    parts.push(
      outcome.check.errors.length
        ? `⚠️ ellenőrzés: ${outcome.check.errors.length} hiba maradt`
        : outcome.check.fixed
          ? '✅ ellenőrzés javított'
          : '✅ ellenőrzés hibátlan'
    );
  }
  if (outcome.truncated) parts.push('⚠️ csonkolt');
  if (outcome.screenshot) parts.push('📸 képernyőkép mentve');
  if (outcome.screenshotUsed) parts.push('👁️ képernyőkép csatolva');
  return parts.join(' · ');
}
