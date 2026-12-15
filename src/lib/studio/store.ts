/* Kódstúdió — központi állapot (Zustand)
 * A teljes alkalmazás-állapot és minden művelet: projektek, többfájlos
 * szerkesztés, AI-chat (tartalékmóddal), Workflow Manager, Studio fülek,
 * beállítások, munkamenet-mentés. A perzisztencia localStorage + szerver. */

import { create } from 'zustand';
import {
  COMP_TEMPLATES,
  GENRES,
  PIPELINES,
  LANG_RULES,
  LANGS,
  PROVIDERS,
  SCENE_TEMPLATES,
  TEMPLATES,
} from './constants';
import type { PipelineStep } from './constants';
import {
  ghCfg,
  ghPullDir,
  ghPushFiles,
  ghToken,
} from './github';
import { PLATFORMS } from './integrations';
import type { GameTemplate } from './game-templates';
import { upgradeProjectCode } from './template-upgrade';
import {
  loadActiveId,
  loadDynModels,
  loadProjects,
  loadSettings,
  saveActiveId,
  saveDynModels,
  saveProjects,
  saveSettings,
  saveJSON,
  LS,
  uid,
} from './storage';
import { callProvider, callProviderDetailed, fallbackOrder, fetchModels, TRUNCATION_NOTICE } from './ai';
import { mergeModelLists, type ModelEntry } from './model-select';
import { executeStep, projectWithStepCode, stepMeta } from './workflow-run';
import { BENCHMARKS, type BenchmarkId } from './benchmarks';
import { projectContext } from './workflow-structured';
import { assetDbAvailable, deleteAssetData, deleteProjectAssetData, hydrateAssetData, persistAssetData, splitProjectsForStorage, withAssetDefaults } from './asset-db';
import type { ChatMessage } from './ai';
import { LANG_MAP } from './preview';
import {
  assetDataBytes,
  assetLimitError,
  loadSessionFromServer,
  saveSessionToServer,
  importZipData,
} from './exporters';
import type { SettingsLike } from './exporters';
import type {
  Asset,
  ChatMsg,
  LangKey,
  Project,
  ProjectFile,
  ProjectSnapshot,
  SceneItem,
  Settings,
  View,
  WfKind,
  WfStep,
  Workflow,
} from './types';
import { toast } from 'sonner';

type StudioTab = 'assets' | 'components' | 'scenes' | 'workflow';

export interface ChatAttachmentInput {
  kind: 'text' | 'image' | 'binary';
  name: string;
  text?: string;
  dataUrl?: string;
}

export interface LogEntry {
  t: string;
  a: string;
  id: string;
}

interface StudioState {
  ready: boolean;
  view: View;
  projects: Project[];
  activeId: string;
  settings: Settings;
  dynModels: Record<string, [string, string, string?][]>;
  studioTab: StudioTab;
  logs: LogEntry[];
  busy: boolean; // AI-chat fut
  aiStreaming: boolean; // az AI válasza épp érkezik (streamel) — „írja a választ…” jelzés
  wfBusy: boolean; // workflow fut
  previewNonce: number;

  init: () => Promise<void>;
  persist: () => void;
  setView: (v: View) => void;
  setStudioTab: (t: StudioTab) => void;

  cur: () => Project | undefined;
  curFile: () => ProjectFile | undefined;

  newProject: (name: string, lang: LangKey) => void;
  /** Sablonból (játék/alkalmazás) új projekt — a sablon kódja a fő fájlba kerül. */
  newFromTemplate: (t: GameTemplate) => void;
  deleteProject: (id: string) => void;
  renameProject: (id: string, name: string) => void;
  switchTo: (id: string) => void;
  setLang: (lang: LangKey) => void;
  refreshPreview: () => void;

  /** Pillanatkép készítése projekt-fájljokról (max 10 megőrzve) — aktív vagy
   *  megadott azonosítóval bármelyik projekt (előzmények ablak, nézetváltás nélkül). */
  snapProject: (reason: string, projectId?: string) => void;
  /** Pillanatkép visszaállítása (elöbb a mostani állapot is mentődik). */
  restoreSnapshot: (snapId: string, projectId?: string) => void;
  /** ZIP fájl importálása új projektként (az exportZip párja). */
  importZipFile: (file: File) => Promise<void>;

  updateFileCode: (code: string) => void;
  setActiveFile: (id: string) => void;
  addFile: (name: string, lang?: LangKey) => void;
  deleteFile: (id: string) => void;
  writeFilesToProject: (files: { path: string; code: string }[]) => void;
  applyCode: (code: string, langHint?: string, targetPath?: string) => boolean;

  send: (text: string, atts: ChatAttachmentInput[]) => Promise<void>;
  /** Sikertelen AI-válasz ismétlése: a legutóbbi kérés újrafuttatása. */
  retryChat: () => Promise<void>;
  /** Egy korábbi saját kérés újraküldése (↻ gomb a chatben). */
  resendAt: (i: number) => Promise<void>;
  applyMsgAt: (i: number) => void;
  stopChat: () => void;
  clearChat: () => void;
  improvePrompt: (raw: string) => Promise<string>;
  errorFix: (errorText: string) => Promise<void>;

  // Workflow
  wfEnsure: () => Workflow;
  wfAddStep: () => void;
  wfDelStep: (id: string) => void;
  wfMoveStep: (id: string, dir: number) => void;
  wfUpdStep: (id: string, field: 'prompt' | 'model' | 'kind', v: string) => void;
  wfSetStepProvider: (id: string, pid: string) => void;
  wfPresetGame: () => void;
  /** Gyártósor-sablon betöltése; lépésenként automatikus modellkiosztással. */
  wfApplyPreset: (pipelineId: string) => void;
  wfApplyBenchmark: (id: BenchmarkId) => void;
  wfClearSteps: () => void;
  wfStop: () => void;
  wfRun: () => Promise<void>;
  /** Egyetlen lépés újrafuttatása (↻ gomb): hibajavításhoz, megállítás utáni
   *  folytatáshoz és eredmény újragenerálásához — a többi lépés változatlan. */
  wfRunStep: (id: string) => Promise<void>;

  // Studio elemek
  addAsset: (a: Asset) => void;
  updateAsset: (id: string, patch: Partial<Asset>) => void;
  delAsset: (id: string) => void;
  setLastScreenshot: (dataUrl: string, note?: string) => void;
  addComponent: (type: string) => void;
  delComponent: (id: string) => void;
  updateComponent: (id: string, code: string) => void;
  addScene: (type: 'story' | 'game' | 'ui') => void;
  delScene: (id: string) => void;
  updateScene: (id: string, data: unknown) => void;

  // Integrációk
  githubPush: () => Promise<void>;
  githubPull: () => Promise<void>;

  // Beállítások
  setProvider: (pid: string) => void;
  setModel: (pid: string, model: string) => void;
  setCustomModel: (pid: string, model: string) => void;
  toggleFav: (pid: string, model: string) => void;
  setNote: (pid: string, model: string, note: string) => void;
  setTestResult: (pid: string, model: string, ok: boolean) => void;
  setSetting: <K extends keyof Settings>(k: K, v: Settings[K]) => void;
  setKey: (pid: string, key: string) => void;
  refreshModels: (pid: string) => Promise<void>;

  modelsOf: (pid: string) => ModelEntry[];
  getModel: (pid: string) => string;
  infoOf: (pid: string, model: string) => { fav: boolean; note: string; test?: { ok: boolean } };

  addLog: (t: string, a: string) => void;
  clearLogs: () => void;

  saveSession: () => Promise<void>;
  loadSession: () => Promise<void>;
}

let chatCtl: AbortController | null = null;
let wfCtl: AbortController | null = null;
let lastQuotaWarn = 0; // utolsó „nem sikerült a mentés” figyelmeztetés ideje (throttle)

/* Közös rendszerprompt a Workflow lépésekhez — a teljes futás (wfRun) és az
 * egyedi lépés-újrafuttatás (wfRunStep) UGYANEZT használja, hogy az
 * eredmények konzisztensek legyenek egymással. A célplatform-szabályokat
 * (pl. Roblox → Luau) is ide építjük be. */
function platformHint(platform: string): string {
  const def = PLATFORMS[platform];
  if (!def || def.id === 'web') return '';
  return '\nCélplatform: ' + def.name + '. ' + def.aiRules;
}

/* Feltöltött tartalmak leltára — a chat és a workflow is megkapja, hogy a
 * modellek tudjanak a saját képekről/hangokról/szöveges erőforrásokról. */
function assetInventory(p: Project): string {
  if (!p.assets.length) return '';
  return '\n\nA projekt feltöltött tartalmai (használd őket, ahol releváns): ' +
    p.assets.map((a) => 'assets/' + a.name + ' (' + a.type + (a.size ? ', ~' + Math.max(1, Math.round(a.size / 1024)) + ' KB' : '') + ')').join('; ') +
    '.';
}

function wfSystemPrompt(p: Project, genre: string, platform: string): string {
  const genreHint = genre && GENRES[genre] ? '\nMűfaji irány: ' + GENRES[genre] : '';
  return `Te a Kódstúdió Workflow asszisztense vagy: egy nagyobb feladatot több lépésben valósítasz meg, a korábbi lépések eredményére építve. Magyarul válaszolj. Ha a lépés kódot igényel, a teljes, futtatható fájlt add egyetlen kódblokkban, a nyelv jelölésével (pl. \`\`\`html). Ne ismételd szó szerint a korábbi lépések szövegét; röviden indokold, mit változtattál. Játékoknál és szimulációknál törekedj a játszható alaphurokra (bemenet → frissítés → kirajzolás), az egyértelmű visszajelzésre és az újraindíthatóságra; sötét, felnőtt hangvételt drámai és történeti eszközökkel valósíts meg, a szolgáltató tartalmi szabályait betartva.${genreHint} A projekt nyelve: ${LANGS[p.lang].name}. ${LANG_RULES[p.lang] || ''}${platformHint(platform)}`;
}

/* Generált asszetek felvétele a projektbe: azonos nevű régi asszet
 * cserélődik (újragenerálás), a méretkorlátot ellenőrizzük. */
function addGeneratedAssets(projectId: string, assets: Asset[]): void {
  if (!assets.length) return;
  const st = useStudio.getState();
  const proj = st.projects.find((x) => x.id === projectId);
  if (!proj) return;
  let current = [...proj.assets];
  for (const a of assets) {
    current = current.filter((x) => x.name !== a.name);
    const err = assetLimitError(current, assetDataBytes(a));
    if (err) {
      toast.error(a.name + ': ' + err, { duration: 8000 });
      continue;
    }
    current.push(withAssetDefaults(a));
  }
  useStudio.setState((s) => ({
    projects: s.projects.map((pp) => (pp.id === projectId ? { ...pp, assets: current, updated: Date.now() } : pp)),
  }));
}

function newProjectObj(name: string, lang: LangKey): Project {
  const fid = uid();
  return {
    id: uid(),
    name: name || 'Új projekt',
    created: Date.now(),
    updated: Date.now(),
    lang,
    files: [{ id: fid, name: `fajl.${LANGS[lang].ext}`, lang, code: TEMPLATES[lang] ?? '' }],
    activeFileId: fid,
    chat: [],
    assets: [],
    components: [],
    scenes: [],
    workflow: { steps: [], running: false },
  };
}

function migrate(p: Project): Project {
  // Régi (egyen-kódos) projektek átemelése többfájlos formára
  const anyP = p as Project & { code?: string };
  if (!Array.isArray(p.files) || p.files.length === 0) {
    const fid = uid();
    p.files = [{ id: fid, name: `fajl.${LANGS[p.lang]?.ext || 'txt'}`, lang: p.lang || 'html', code: anyP.code || '' }];
    p.activeFileId = fid;
  }
  if (!p.workflow || !Array.isArray(p.workflow.steps)) p.workflow = { steps: [], running: false };
  if (!Array.isArray(p.chat)) p.chat = [];
  if (!Array.isArray(p.assets)) p.assets = [];
  if (!Array.isArray(p.components)) p.components = [];
  if (!Array.isArray(p.scenes)) p.scenes = [];
  if (!Array.isArray(p.snapshots)) p.snapshots = [];
  if (!p.files.find((f) => f.id === p.activeFileId)) p.activeFileId = p.files[0].id;
  return p;
}

/* Pillanatkép-készítés egy projekt fájljairól — a visszaállítás biztonsági hálója.
 * Csak a fájlokat másolja (a chat/assetek nem), max 10 db őrződik meg projektenként. */
const MAX_SNAPS = 10;
function snapOf(p: Project, reason: string): ProjectSnapshot {
  return {
    id: uid(),
    at: Date.now(),
    reason,
    files: p.files.map((f) => ({ id: f.id, name: f.name, lang: f.lang, code: f.code })),
  };
}

/** Régi sablonverzióból (szerkesztetlenül) készült projektek kódjának frissítése.
 * Csak akkor írja felül, ha a kód PONTOSAN egy régi sablonverzió — a kézzel/AI-val
 * módosított projektekhez nem nyúl. Visszaadja a frissített projektek neveit. */
function autoUpgradeTemplates(projects: Project[]): string[] {
  const names: string[] = [];
  projects.forEach((p) => {
    let hit = false;
    p.files.forEach((f) => {
      const fresh = upgradeProjectCode(f.code);
      if (fresh && fresh !== f.code) {
        f.code = fresh;
        hit = true;
      }
    });
    if (hit) {
      p.updated = Date.now();
      names.push(p.name);
    }
  });
  return names;
}

/* Egy workflow-lépés futtatása (közös a teljes futáshoz és a ↻-hez):
 * executeStep (strukturált kimenet, kép/hang, ellenőrző hurok) +
 * állapotfrissítés. Visszaadja: 'done' | 'error' | 'stopped'. */
async function runWorkflowStep(projectId: string, stepId: string, index: number): Promise<'done' | 'error' | 'stopped'> {
  const st = useStudio.getState();
  const p = st.projects.find((x) => x.id === projectId);
  const step = p?.workflow.steps.find((x) => x.id === stepId);
  if (!p || !step) return 'error';
  const upd = (patch: Partial<WfStep>) => {
    useStudio.setState((s) => ({
      projects: s.projects.map((pp) =>
        pp.id === projectId
          ? { ...pp, workflow: { ...pp.workflow, steps: pp.workflow.steps.map((x) => (x.id === stepId ? { ...x, ...patch } : x)) } }
          : pp
      ),
    }));
  };
  upd({ status: 'run', error: '', meta: '' });
  st.persist();
  const t0 = performance.now();
  try {
    const outcome = await executeStep({
      project: useStudio.getState().projects.find((x) => x.id === projectId) || p,
      step,
      index,
      allSteps: useStudio.getState().wfEnsure().steps,
      systemPrompt: wfSystemPrompt(p, st.settings.genre, st.settings.platform),
      signal: wfCtl!.signal,
      fallbackModel: st.getModel(step.pid),
      onProgress: (note) => upd({ meta: note }),
    });
    addGeneratedAssets(projectId, outcome.assets);
    // Kódlépés eredménye automatikusan a projektbe kerül (pillanatképpel),
    // különben a következő lépések — pl. a benchmark kritikusa — a régi
    // sablonfájlt látnák a generált játék helyett, és az előnézet is üres
    // maradna (2026-12-15 Mario-futás). Csonkolt kódot nem illesztünk be:
    // a fél fájl rosszabb, mint a régi állapot.
    let codeApplied = false;
    if (step.kind === 'code' && !outcome.truncated && !outcome.error) {
      const curProj = useStudio.getState().projects.find((x) => x.id === projectId);
      const withCode = curProj ? projectWithStepCode(curProj, outcome.result) : null;
      if (curProj && withCode && JSON.stringify(withCode.files) !== JSON.stringify(curProj.files)) {
        useStudio.setState((s) => ({
          projects: s.projects.map((pp) =>
            pp.id === projectId
              ? {
                  ...pp,
                  files: withCode.files,
                  updated: Date.now(),
                  snapshots: [...(pp.snapshots || []), snapOf(pp, 'Workflow kódlépés beillesztése előtt')].slice(-MAX_SNAPS),
                }
              : pp
          ),
        }));
        useStudio.getState().refreshPreview();
        codeApplied = true;
      }
    }
    if (outcome.screenshot) {
      useStudio.setState((s) => ({
        projects: s.projects.map((pp) =>
          pp.id === projectId
            ? { ...pp, lastScreenshot: { dataUrl: outcome.screenshot as string, at: Date.now(), note: `${index + 1}. lépés ellenőrzése` } }
            : pp
        ),
      }));
    }
    const meta =
      stepMeta(step, outcome, Math.round(performance.now() - t0)) +
      (codeApplied ? ' · ⤵ kód beillesztve a projektbe' : '');
    const base = {
      result: outcome.result,
      meta,
      structured: outcome.structured,
      tokensIn: outcome.tokensIn,
      tokensOut: outcome.tokensOut,
      check: outcome.check,
      screenshotUsed: outcome.screenshotUsed,
    };
    if (outcome.truncated) toast.warning(`${index + 1}. lépés válasza csonkolt (tokenlimit)`, { duration: 8000 });
    if (outcome.error) {
      upd({ ...base, status: 'error', error: outcome.error });
      return 'error';
    }
    upd({ ...base, status: 'done', error: '' });
    return 'done';
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') {
      upd({ status: 'stopped', meta: 'Megszakítva (a részeredmény megmarad)' });
      return 'stopped';
    }
    upd({ status: 'error', error: e instanceof Error ? e.message : String(e) });
    return 'error';
  }
}

export const useStudio = create<StudioState>((set, get) => ({
  ready: false,
  view: 'code',
  projects: [],
  activeId: '',
  settings: loadSettings(),
  dynModels: {},
  studioTab: 'workflow',
  logs: [],
  busy: false,
  aiStreaming: false,
  wfBusy: false,
  previewNonce: 0,

  async init() {
    let projects = loadProjects().map(migrate);
    let activeId = loadActiveId() || '';
    if (!projects.length) {
      // üres localStorage → próbáljuk a szerver-oldali munkamenetet
      const sess = await loadSessionFromServer();
      if (sess && sess.projects.length) {
        projects = sess.projects.map(migrate);
        activeId = sess.activeId;
        toast.success('Munkamenet visszatöltve a szerverről (' + (sess.savedAt ? new Date(sess.savedAt).toLocaleString('hu-HU') : 'mentés') + ')');
      }
    }
    if (!projects.length) {
      const demo = newProjectObj('Demó: kattintós számláló', 'html');
      projects = [demo];
      activeId = demo.id;
    }
    // régi sablonból (szerkesztetlenül) készült projektek kódjának frissítése
    const fixed = autoUpgradeTemplates(projects);
    if (fixed.length) {
      toast.info('Régi sablonból készült projekt automatikusan frissítve: ' + fixed.join(', '));
      saveProjects(projects);
    }
    // asszet-adatok IndexedDB-ből (régi localStorage-os adat migrálódik)
    projects = await hydrateAssetData(projects);
    projects = projects.map((p) => ({ ...p, assets: p.assets.map(withAssetDefaults) }));
    if (!projects.find((p) => p.id === activeId)) activeId = projects[0].id;
    saveJSON(LS.seeded, true);
    set({ projects, activeId, dynModels: loadDynModels(), ready: true });
  },

  persist() {
    const { projects, activeId } = get();
    // Asszet-adat IndexedDB-be, localStorage-ba csak metaadat (2. kör).
    // Ha az IndexedDB nem elérhető, a régi forma marad (adat a
    // localStorage-ban) — adatvesztés helyett kvótakockázat.
    let ok: boolean;
    if (assetDbAvailable()) {
      void persistAssetData(projects);
      ok = saveProjects(splitProjectsForStorage(projects).stripped);
    } else {
      ok = saveProjects(projects);
    }
    saveActiveId(activeId);
    // A mentés sikertelensége (pl. megtelt localStorage-kvóta) NEM maradhat
    // néma — a felhasználó tudjon róla, mielőtt bezárja a lapot. Throttle:
    // percenként max egy figyelmeztetés, nehogy toast-özön legyen.
    if (!ok) {
      const now = Date.now();
      if (now - lastQuotaWarn > 60000) {
        lastQuotaWarn = now;
        toast.error(
          'A mentés nem sikerült — a böngésző tárhelye megtelt! Exportáld a projektet ZIP-be, vagy törölj régi projekteket/asszeteket.',
          { duration: 12000 }
        );
      }
    }
  },

  setView(v) {
    set({ view: v });
  },

  setStudioTab(t) {
    set({ studioTab: t });
  },

  cur() {
    return get().projects.find((p) => p.id === get().activeId);
  },

  curFile() {
    const p = get().cur();
    if (!p) return undefined;
    return p.files.find((f) => f.id === p.activeFileId) || p.files[0];
  },

  newProject(name, lang) {
    const p = newProjectObj(name, lang);
    set((s) => ({ projects: [...s.projects, p], activeId: p.id, view: 'code' }));
    get().persist();
    toast.success('Új projekt létrehozva');
  },

  newFromTemplate(t) {
    const p = newProjectObj(t.name, t.lang);
    p.files[0].code = t.code;
    set((s) => ({ projects: [...s.projects, p], activeId: p.id, view: 'code' }));
    get().persist();
    get().refreshPreview();
    toast.success('„' + t.name + '” sablonból új projekt — azonnal játszható/kipróbálható');
  },

  deleteProject(id) {
    const { projects } = get();
    const doomed = projects.find((p) => p.id === id);
    if (doomed) void deleteProjectAssetData(doomed);
    const rest = projects.filter((p) => p.id !== id);
    if (!rest.length) {
      // Az utolsó projekt is törölhető — helyette azonnal üres új projekt készül,
      // hogy a stúdió mindig működőképes maradjon.
      const p = newProjectObj('Új projekt', 'html');
      set({ projects: [p], activeId: p.id, view: 'code' });
      get().persist();
      get().refreshPreview();
      toast.success('Projekt törölve — üres új projekt készült helyette');
      return;
    }
    // Ha az aktív projektet töröltük, az első megmaradóra váltunk;
    // a Projektek nézetben maradunk, hogy a többi projekt látszódjon.
    const nextActive = get().activeId === id ? rest[0].id : get().activeId;
    const nextView = get().view === 'projects' ? 'projects' : 'code';
    set({ projects: rest, activeId: nextActive, view: nextView });
    get().persist();
    get().refreshPreview();
    toast.success('Projekt törölve');
  },

  renameProject(id, name) {
    set((s) => ({
      projects: s.projects.map((p) => (p.id === id ? { ...p, name, updated: Date.now() } : p)),
    }));
    get().persist();
  },

  switchTo(id) {
    set({ activeId: id, view: 'code', logs: [] });
    get().persist();
    get().refreshPreview();
  },

  // Pillanatkép egy projektről (kézi és automata is ezt hívja) — alapból az
  // aktív projektről, de az előzmények ablakból másik projektet is megcélozhat.
  snapProject(reason, projectId) {
    const { projects, activeId } = get();
    const p = projects.find((x) => x.id === (projectId || activeId));
    if (!p) return;
    const snaps = [...(p.snapshots || []), snapOf(p, reason)].slice(-MAX_SNAPS);
    set((s) => ({ projects: s.projects.map((pp) => (pp.id === p.id ? { ...pp, snapshots: snaps } : pp)) }));
    get().persist();
    toast.success('Pillanatkép elmentve: ' + reason);
  },

  // Pillanatkép visszaállítása — a MOSTANI állapot is pillanatképként megmarad,
  // így a visszaállítás maga is visszavonható.
  restoreSnapshot(snapId, projectId) {
    const { projects, activeId } = get();
    const p = projects.find((x) => x.id === (projectId || activeId));
    if (!p) return;
    const snap = (p.snapshots || []).find((s) => s.id === snapId);
    if (!snap) {
      toast.warning('Nincs ilyen pillanatkép');
      return;
    }
    const before = snapOf(p, 'Visszaállítás előtt (automata)');
    const files = snap.files.map((f) => ({ ...f }));
    const activeFileId = files.find((f) => f.id === p.activeFileId)?.id || files[0].id;
    set((s) => ({
      projects: s.projects.map((pp) =>
        pp.id === p.id ? { ...pp, files, activeFileId, snapshots: [...(pp.snapshots || []), before].slice(-MAX_SNAPS), updated: Date.now() } : pp
      ),
    }));
    get().persist();
    get().refreshPreview();
    toast.success('Visszaállítva: ' + new Date(snap.at).toLocaleString('hu-HU') + ' — „' + snap.reason + '”');
  },

  // ZIP-import: az exportZip párja — új projektet hoz létre a ZIP tartalmából
  async importZipFile(file) {
    try {
      const res = await importZipData(file);
      if (!res) {
        toast.error('A ZIP-ben nincs importálható szöveges fájl (html/js/css/ts/pyx/txt…)');
        return;
      }
      const p = newProjectObj(res.name, res.lang);
      p.files = res.files.map((f) => ({ id: uid(), name: f.name, lang: f.lang, code: f.code }));
      p.activeFileId = p.files[0].id;
      if (res.components.length) p.components = res.components;
      if (res.assets.length) p.assets = res.assets;
      if (res.scenes.length) {
        // jelenet-típus validálás: csak ismert típus (story/game/ui) fogadható el
        p.scenes = res.scenes.map((s) => ({
          ...s,
          template: (s.template === 'story' || s.template === 'game' || s.template === 'ui' ? s.template : 'ui') as SceneItem['template'],
        }));
      }
      set((s) => ({ projects: [...s.projects, p], activeId: p.id, view: 'code' }));
      get().persist();
      get().refreshPreview();
      toast.success('„' + p.name + '” importálva — ' + p.files.length + ' fájl' + (p.assets.length ? ', ' + p.assets.length + ' asszet' : ''));
    } catch (e) {
      toast.error('ZIP-import hiba: ' + (e instanceof Error ? e.message : String(e)));
    }
  },

  setLang(lang) {
    const p = get().cur();
    if (!p) return;
    set((s) => ({
      projects: s.projects.map((pp) =>
        pp.id === p.id
          ? {
              ...pp,
              lang,
              updated: Date.now(),
              files: pp.files.map((f, i) =>
                i === 0 && LANGS[f.lang].runner !== 'html'
                  ? f
                  : f.id === pp.activeFileId
                    ? { ...f, lang, name: f.name.includes('.') ? f.name : `fajl.${LANGS[lang].ext}` }
                    : f
              ),
            }
          : pp
      ),
    }));
    get().persist();
  },

  refreshPreview() {
    set((s) => ({ previewNonce: s.previewNonce + 1, logs: [] }));
  },

  updateFileCode(code) {
    const p = get().cur();
    if (!p) return;
    set((s) => ({
      projects: s.projects.map((pp) =>
        pp.id === p.id
          ? {
              ...pp,
              updated: Date.now(),
              files: pp.files.map((f) => (f.id === pp.activeFileId ? { ...f, code } : f)),
            }
          : pp
      ),
    }));
    // a gépelést nem mentjük minden leütésre — a timer végzi (lásd CodeEditor)
  },

  setActiveFile(id) {
    const p = get().cur();
    if (!p) return;
    set((s) => ({ projects: s.projects.map((pp) => (pp.id === p.id ? { ...pp, activeFileId: id } : pp)) }));
    get().persist();
  },

  addFile(name, lang) {
    const p = get().cur();
    if (!p) return;
    const ext = (name.split('.').pop() || 'txt').toLowerCase();
    const l = (LANG_MAP[ext] || 'text') as LangKey;
    const f: ProjectFile = { id: uid(), name, lang: lang || l, code: TEMPLATES[lang || l] ?? '' };
    set((s) => ({
      projects: s.projects.map((pp) =>
        pp.id === p.id ? { ...pp, files: [...pp.files, f], activeFileId: f.id, updated: Date.now() } : pp
      ),
    }));
    get().persist();
    toast.success('Fájl hozzáadva: ' + name);
  },

  deleteFile(id) {
    const p = get().cur();
    if (!p) return;
    if (p.files.length < 2) {
      toast.warning('Legalább egy fájlnak maradnia kell');
      return;
    }
    const files = p.files.filter((f) => f.id !== id);
    const activeFileId = p.activeFileId === id ? files[0].id : p.activeFileId;
    set((s) => ({ projects: s.projects.map((pp) => (pp.id === p.id ? { ...pp, files, activeFileId, updated: Date.now() } : pp)) }));
    get().persist();
  },

  // AI többfájlos válaszának beírása a projektbe (új fájlok létrehozása / felülírás)
  writeFilesToProject(files) {
    const p = get().cur();
    if (!p || !files.length) return;
    const before = snapOf(p, 'Többfájlos AI-beillesztés előtt (automata)');
    const next = { ...p, files: [...p.files.map((f) => ({ ...f }))], updated: Date.now() };
    for (const { path, code } of files) {
      // útvonal-normalizálás: nincs ../, nem abszolút, nincs meghajtó-betű / backslash
      const clean = path
        .replace(/\\/g, '/')
        .replace(/^[a-zA-Z]:\//, '')
        .split('/')
        .filter((seg) => seg && seg !== '.' && seg !== '..')
        .join('/');
      if (!clean) continue;
      const idx = next.files.findIndex((f) => f.name === clean);
      const ext = (clean.split('.').pop() || 'txt').toLowerCase();
      const lang = (LANG_MAP[ext] || 'text') as LangKey;
      if (idx >= 0) {
        next.files[idx] = { ...next.files[idx], code, lang };
      } else {
        next.files.push({ id: uid(), name: clean, lang, code });
      }
    }
    next.snapshots = [...(p.snapshots || []), before].slice(-MAX_SNAPS);
    // a fő fájl maradjon aktív
    set((s) => ({ projects: s.projects.map((pp) => (pp.id === p.id ? next : pp)) }));
    get().persist();
  },

  // Kód beillesztése a szerkesztőbe (AI-válaszból vagy workflow-lépésből)
  applyCode(code, langHint, targetPath) {
    const p = get().cur();
    if (!p) return false;
    // Útvonalas kódblokk: a célfájlba kerül (létre is jön, ha még nincs) —
    // korábban egyetlen útvonalas blokk is a fő fájlt írta felül rossz névvel.
    if (targetPath) {
      get().writeFilesToProject([{ path: targetPath, code }]);
      get().refreshPreview();
      return true;
    }
    const lang = langHint && LANG_MAP[langHint] ? (LANG_MAP[langHint] as LangKey) : undefined;
    // VÉDELEM: ha a szöveg nem tartalmaz kód-jeleket (pl. tervező/magyarázó szöveg),
    // NE írja felül a futtatható kódot — az előnézetben így sosem jelenik meg AI-próza.
    if (!lang) {
      const head = code.slice(0, 600);
      const looksLikeCode = /<[a-z!\/]|function|=>|def |class |import |const |let |var |console\.|[{};]\s*$/m.test(head);
      if (!looksLikeCode) {
        toast.info('A válasz nem kód, hanem magyarázó szöveg — a fájl érintetlen maradt', { duration: 6000 });
        return false;
      }
    }
    // Útvonal nélküli kód az AKTÍV fájlba kerül (nem mindig a fő fájlba)
    const mainId = (p.files.find((f) => f.id === p.activeFileId) || p.files[0])?.id;
    if (!mainId) return false;
    const before = snapOf(p, 'AI kód beillesztése előtt (automata)');
    set((s) => ({
      projects: s.projects.map((pp) =>
        pp.id === p.id
          ? {
              ...pp,
              lang: lang || pp.lang,
              updated: Date.now(),
              activeFileId: mainId,
              snapshots: [...(pp.snapshots || []), before].slice(-MAX_SNAPS),
              files: pp.files.map((f) =>
                f.id === mainId
                  ? {
                      ...f,
                      code: code.replace(/\n$/, ''),
                      lang: lang && (f.id === mainId) ? lang : f.lang,
                      name: f.name.includes('.') ? f.name : `fajl.${LANGS[lang || f.lang].ext}`,
                    }
                  : f
              ),
            }
          : pp
      ),
    }));
    get().persist();
    get().refreshPreview();
    return true;
  },

  stopChat() {
    if (chatCtl) {
      chatCtl.abort();
      toast.info('Megszakítás…');
    }
  },

  clearChat() {
    const p = get().cur();
    if (!p) return;
    set((s) => ({ projects: s.projects.map((pp) => (pp.id === p.id ? { ...pp, chat: [] } : pp)) }));
    get().persist();
  },

  async send(text, atts) {
    const p = get().cur();
    if (!p || !text.trim() || get().busy) return;
    const st = get();
    const chatMsg: ChatMsg = {
      role: 'user',
      content: text,
      atts: atts.map((a) => ({ kind: a.kind === 'image' ? 'asset' : 'file', name: a.name })),
      ts: Date.now(),
    };
    set((s) => ({
      busy: true,
      projects: s.projects.map((pp) => (pp.id === p.id ? { ...pp, chat: [...pp.chat, chatMsg] } : pp)),
    }));
    st.persist();

    const genreHint = st.settings.genre && GENRES[st.settings.genre] ? '\nMűfaji irány: ' + GENRES[st.settings.genre] : '';
    const sys = `Te egy programozó-asszisztens vagy egy böngészőben futó fejlesztőkörnyezetben (Kódstúdió). Magyarul válaszolj. Ha kódot kell adnod, MINDIG a teljes fájlt add egyetlen kódblokkban, a nyelv megjelölésével (pl. \`\`\`html). Ha több fájl kell, minden kódblokk nyelve után álljon a fájl útvonala (pl. \`\`\`tsx app/page.tsx). Röviden magyarázd el a változtatást. A projekt nyelve: ${LANGS[p.lang].name}. ${LANG_RULES[p.lang] || ''}
Játékoknál és szimulációknál törekedj a játszható alaphurokra (bemenet → frissítés → kirajzolás), az egyértelmű visszajelzésre és az újraindíthatóságra; sötét, felnőtt hangvételt drámai és történeti eszközökkel valósíts meg, a szolgáltató tartalmi szabályait betartva.${genreHint}${platformHint(st.settings.platform)}
${projectContext(p)}${assetInventory(p)}`;

    const past = p.chat
      .filter((m) => (m.role === 'user' || m.role === 'assistant') && m.meta !== 'notice')
      .slice(-21, -1)
      .map(({ role, content }) => ({ role, content: content as string }));

    // csatolmányok beépítése
    let userContent: string | { type: string; text?: string; image_url?: { url: string } }[] = text;
    if (atts.length) {
      let t = text;
      for (const a of atts) {
        if (a.kind === 'text' && a.text) t += `\n\n--- FÁJL: ${a.name} ---\n${a.text}\n--- VÉGE ---`;
        if (a.kind === 'binary') t += `\n\n[Csatolt fájl: ${a.name} — ez a típus nem küldhető a modellnek, csak a neve látszik]`;
      }
      const parts: { type: string; text?: string; image_url?: { url: string } }[] = [{ type: 'text', text: t }];
      for (const a of atts) if (a.kind === 'image' && a.dataUrl) parts.push({ type: 'image_url', image_url: { url: a.dataUrl } });
      userContent = parts;
    }

    const pid = st.settings.provider;
    const selected = st.getModel(pid);
    const order = st.settings.fallback
      ? fallbackOrder(pid, selected).filter((id) => id === selected || st.infoOf(pid, id).fav)
      : [selected];

    const history = [
      { role: 'system' as const, content: sys },
      ...past,
      { role: 'user' as const, content: userContent },
    ];

    chatCtl = new AbortController();
    let done = false;
    try {
      for (const model of order) {
        // Streaming: az első érkező darabnál létrejön az assistant-üzenet,
        // a további darabok frissítik a tartalmát (meta: 'stream' jelzi,
        // hogy még folyamatban van). Nem streamelő szolgáltatónál (Google,
        // Puter) a teljes válasz egyszerre érkezik — ott a régi út.
        let streaming = false;
        let got = '';
        try {
          const detailed = await callProviderDetailed(
            pid,
            model,
            history as ChatMessage[],
            chatCtl.signal,
            (full) => {
              got = full;
              if (!streaming) {
                streaming = true;
                set({ aiStreaming: true });
                set((s) => ({
                  projects: s.projects.map((pp) =>
                    pp.id === p.id ? { ...pp, chat: [...pp.chat, { role: 'assistant' as const, content: full, ts: Date.now(), meta: 'stream' }] } : pp
                  ),
                }));
              } else {
                set((s) => ({
                  projects: s.projects.map((pp) =>
                    pp.id === p.id
                      ? {
                          ...pp,
                          chat: pp.chat.map((m, i) =>
                            i === pp.chat.length - 1 && m.role === 'assistant' && m.meta === 'stream' ? { ...m, content: full } : m
                          ),
                        }
                      : pp
                  ),
                }));
              }
            }
          );
          const reply = detailed.truncated ? detailed.text + TRUNCATION_NOTICE : detailed.text;
          if (detailed.truncated) toast.warning('A válasz csonkolt (tokenlimit) — a kód vége hiányozhat', { duration: 8000 });
          const meta = `${PROVIDERS[pid].name} · ${model}${detailed.truncated ? ' · ⚠️ csonkolt' : ''}`;
          if (streaming) {
            // streamed üzenet véglegesítése (meta csere)
            set((s) => ({
              projects: s.projects.map((pp) =>
                pp.id === p.id
                  ? {
                      ...pp,
                      chat: pp.chat.map((m, i) =>
                        i === pp.chat.length - 1 && m.role === 'assistant' && m.meta === 'stream' ? { ...m, content: reply, meta } : m
                      ),
                    }
                  : pp
              ),
            }));
          } else {
            set((s) => ({
              projects: s.projects.map((pp) =>
                pp.id === p.id ? { ...pp, chat: [...pp.chat, { role: 'assistant' as const, content: reply, ts: Date.now(), meta }] } : pp
              ),
            }));
          }
          done = true;
          break;
        } catch (e) {
          const aborted = e instanceof Error && e.name === 'AbortError';
          if (streaming) {
            if (aborted && got.trim()) {
              // megszakítva, de a részleges válasz maradjon látható
              set((s) => ({
                projects: s.projects.map((pp) =>
                  pp.id === p.id
                    ? {
                        ...pp,
                        chat: pp.chat.map((m, i) =>
                          i === pp.chat.length - 1 && m.role === 'assistant' && m.meta === 'stream'
                            ? { ...m, content: got, meta: '(részleges válasz — megszakítva)' }
                            : m
                        ),
                      }
                    : pp
                ),
              }));
            } else {
              // hiba: a félig érkezett üzenet eltávolítása, tiszta újrapróbálás
              set((s) => ({
                projects: s.projects.map((pp) =>
                  pp.id === p.id
                    ? { ...pp, chat: pp.chat.filter((m, i) => !(i === pp.chat.length - 1 && m.role === 'assistant' && m.meta === 'stream')) }
                    : pp
                ),
              }));
            }
          }
          if (aborted) break;
          const msg = `${PROVIDERS[pid]?.name || pid} · ${model} hiba: ${e instanceof Error ? e.message : e}`;
          set((s) => ({
            projects: s.projects.map((pp) =>
              pp.id === p.id ? { ...pp, chat: [...pp.chat, { role: 'user' as const, content: '⚠️ ' + msg, ts: Date.now(), meta: 'notice' }] } : pp
            ),
          }));
        }
      }
      if (chatCtl.signal.aborted) {
        set((s) => ({
          projects: s.projects.map((pp) =>
            pp.id === p.id ? { ...pp, chat: [...pp.chat, { role: 'user' as const, content: '⚠️ Megszakítva.', ts: Date.now(), meta: 'notice' }] } : pp
          ),
        }));
      } else if (!done) {
        set((s) => ({
          projects: s.projects.map((pp) =>
            pp.id === p.id
              ? { ...pp, chat: [...pp.chat, { role: 'user' as const, content: '⚠️ Nem sikerült választ kapni.', ts: Date.now(), meta: 'notice' }] }
              : pp
          ),
        }));
      }
    } finally {
      chatCtl = null;
      set({ busy: false, aiStreaming: false });
      get().persist();
    }

    if (done && get().settings.autoApply) {
      const pp = get().cur();
      if (pp && pp.chat.length) get().applyMsgAt(pp.chat.length - 1);
    }
  },

  async resendAt(i: number) {
    const p = get().cur();
    if (!p || get().busy) return;
    const m = p.chat[i];
    if (!m || m.role !== 'user' || m.meta === 'notice') return;
    await get().send(m.content, []);
  },

  // Sikertelen AI-válasz ismétlése: a legutóbbi kérést újrafuttatjuk.
  // A hibaüzenetek (⚠️) és a hibát megelőző kérés törlésre kerülnek, majd
  // a kérés újra megy a választott (esetleg cserélt) modellhez.
  async retryChat() {
    const p = get().cur();
    if (!p || get().busy) return;
    let lastIdx = -1;
    for (let i = p.chat.length - 1; i >= 0; i--) {
      if (p.chat[i].role === 'user' && p.chat[i].meta !== 'notice') {
        lastIdx = i;
        break;
      }
    }
    if (lastIdx === -1) {
      toast.warning('Nincs korábbi kérés, amit meg lehetne ismételni');
      return;
    }
    const text = p.chat[lastIdx].content;
    // a kérés utáni hibaüzenetek és maga a kérés eltávolítása, majd újraküldés
    const chat = p.chat.filter((m, i) => !(i === lastIdx || (i > lastIdx && m.meta === 'notice')));
    set((s) => ({ projects: s.projects.map((pp) => (pp.id === p.id ? { ...pp, chat } : pp)) }));
    get().persist();
    await get().send(text, []);
  },

  applyMsgAt(i: number) {
    const p = get().cur();
    if (!p) return;
    const m = p.chat[i];
    if (!m || m.meta === 'notice') {
      toast.warning('Ebben az üzenetben nincs kódblokk');
      return;
    }
    const re = /```([\w+\-.\/ ]*)\n([\s\S]*?)```/g;
    let mt: RegExpExecArray | null;
    let last: { lang: string; code: string } | null = null;
    while ((mt = re.exec(m.content))) last = { lang: mt[1].toLowerCase(), code: mt[2] };
    if (!last) {
      toast.warning('Ebben a válaszban nincs kódblokk');
      return;
    }
    // többfájlos válasz (pl. „tsx app/page.tsx”): minden fájlt a projektbe írunk
    const fre = /```([^\n`]*)\n([\s\S]*?)```/g;
    let fm: RegExpExecArray | null;
    const multi: { path: string; code: string }[] = [];
    while ((fm = fre.exec(m.content))) {
      const path = fm[1].trim().split(/\s+/).find((t) => /^[\w.\-\/\[\]]+\.\w+$/.test(t));
      if (path) multi.push({ path, code: fm[2] });
    }
    if (multi.length >= 1) {
      // egyetlen útvonalas blokk is a célfájlba megy, nem a fő fájlba
      get().writeFilesToProject(multi);
      get().refreshPreview();
      toast.success(multi.length + ' fájl beírva a projektbe');
      return;
    }
    if (get().applyCode(last.code, last.lang)) toast.success('Kód beillesztve a szerkesztőbe');
  },

  async improvePrompt(raw) {
    const p = get().cur();
    if (!p) return raw;
    const st = get();
    const g = st.settings.genre;
    const meta = `Te egy prompt-optimalizáló vagy. A felhasználó laza, esetleg érthetetlen kérését írd át egyértelmű, részletes, végrehajtható fejlesztési utasítássá MAGYARUL. A kész promptban szerepeljen: a cél; a nyelv és a keretrendszer (jelenleg: ${LANGS[p.lang].name}); a fő funkciók listája; a fontos megszorítások; és a kimenet formátuma (egyetlen kódblokk, vagy fájlok útvonallal).${g && GENRES[g] ? '\nMűfaji irány, amit építs be a promptba (mechanikák, HUD, hangnem): ' + GENRES[g] : ''} Ha hiányzik valami, adj ésszerű alapértelmezést, és jelöld 'Feltételezés:' sorral. Csak a kész promptot add, semmi mást.`;
    const pid = st.settings.provider;
    const model = st.getModel(pid);
    const out = await callProvider(pid, model, [
      { role: 'system', content: meta },
      { role: 'user', content: raw },
    ]);
    return out.trim();
  },

  // ÚJ: iteratív hibajavítás — a futtatási hibát beillesztve az AI javít
  async errorFix(errorText) {
    const p = get().cur();
    if (!p || get().busy) return;
    const main = p.files.find((f) => f.id === p.activeFileId) || p.files[0];
    const text = `Az előnézetben ez a hiba jelentkezett:\n\n${errorText}\n\nJavítsd meg! Add meg a TELJES, javított fájlt egyetlen kódblokkban, és röviden magyarázd el, mi volt a hiba.`;
    await get().send(text, []);
  },

  // ---------- Workflow ----------

  wfEnsure() {
    const p = get().cur();
    if (!p) return { steps: [], running: false };
    return p.workflow && Array.isArray(p.workflow.steps) ? p.workflow : { steps: [], running: false };
  },

  wfAddStep() {
    const p = get().cur();
    if (!p) return;
    const st = get();
    const step: WfStep = {
      id: uid(),
      prompt: '',
      pid: st.settings.provider,
      model: st.getModel(st.settings.provider),
      status: 'pending',
      result: '',
      error: '',
      meta: '',
      kind: 'text',
    };
    const wf = st.wfEnsure();
    set((s) => ({
      projects: s.projects.map((pp) => (pp.id === p.id ? { ...pp, workflow: { ...wf, steps: [...wf.steps, step] } } : pp)),
    }));
    get().persist();
  },

  wfDelStep(id) {
    const p = get().cur();
    if (!p) return;
    const wf = get().wfEnsure();
    if (wf.running) {
      toast.warning('Futás közben a lépés nem törölhető');
      return;
    }
    set((s) => ({
      projects: s.projects.map((pp) => (pp.id === p.id ? { ...pp, workflow: { ...wf, steps: wf.steps.filter((x) => x.id !== id) } } : pp)),
    }));
    get().persist();
  },

  wfMoveStep(id, dir) {
    const p = get().cur();
    if (!p) return;
    const wf = get().wfEnsure();
    const i = wf.steps.findIndex((x) => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= wf.steps.length) return;
    const steps = [...wf.steps];
    const t = steps[i];
    steps[i] = steps[j];
    steps[j] = t;
    set((s) => ({ projects: s.projects.map((pp) => (pp.id === p.id ? { ...pp, workflow: { ...wf, steps } } : pp)) }));
    get().persist();
  },

  wfUpdStep(id, field, v) {
    const p = get().cur();
    if (!p) return;
    const wf = get().wfEnsure();
    const steps = wf.steps.map((x) => {
      if (x.id !== id) return x;
      const nx = { ...x, [field]: v };
      if (field === 'prompt' || field === 'model' || field === 'kind') {
        if (nx.status === 'done' || nx.status === 'error' || nx.status === 'stopped') {
          nx.status = 'pending';
          nx.result = '';
          nx.error = '';
          nx.meta = '';
          nx.structured = undefined;
          nx.check = undefined;
        }
      }
      return nx;
    });
    set((s) => ({ projects: s.projects.map((pp) => (pp.id === p.id ? { ...pp, workflow: { ...wf, steps } } : pp)) }));
    get().persist();
  },

  wfSetStepProvider(id, pid) {
    const p = get().cur();
    if (!p) return;
    const st = get();
    const wf = st.wfEnsure();
    const steps = wf.steps.map((x) => {
      if (x.id !== id) return x;
      const reset = x.status === 'done' || x.status === 'error' || x.status === 'stopped';
      return {
        ...x,
        pid,
        model: st.getModel(pid),
        status: reset ? ('pending' as const) : x.status,
        result: reset ? '' : x.result,
        error: reset ? '' : x.error,
        meta: reset ? '' : x.meta,
      };
    });
    set((s) => ({ projects: s.projects.map((pp) => (pp.id === p.id ? { ...pp, workflow: { ...wf, steps } } : pp)) }));
    get().persist();
  },

  wfPresetGame() {
    get().wfApplyPreset('gyors');
  },

  // Gyártósor betöltése: a lépésekhez automatikusan modellt osztunk ki —
  // a lépés `task` típusához (text/code/vision) illő modellt választunk a
  // jelenlegi szolgáltató listájából, ha van ilyen. Ez a „kiosztás” mechanizmusa.
  wfApplyPreset(pipelineId) {
    const p = get().cur();
    if (!p) return;
    const pl = PIPELINES[pipelineId];
    if (!pl) return;
    const wf = get().wfEnsure();
    if (wf.running) {
      toast.warning('Futás közben a sablon nem tölthető be');
      return;
    }
    const st = get();
    const pid = st.settings.provider;
    const assignModel = (task?: PipelineStep['task']): string => {
      const base = st.getModel(pid);
      if (!task || task === 'image' || task === 'sound') return base;
      const hit = st.modelsOf(pid).find((m) => m[2] === task);
      return hit ? hit[0] : base;
    };
    const kindOf = (task?: PipelineStep['task']): WfKind =>
      task === 'image' ? 'image' : task === 'sound' ? 'sound' : task === 'code' ? 'code' : 'text';
    const steps: WfStep[] = pl.steps.map((s) => ({
      id: uid(),
      prompt: s.prompt,
      pid,
      model: assignModel(s.task),
      status: 'pending',
      result: '',
      error: '',
      kind: kindOf(s.task),
      meta: s.task
        ? '🎯 ' +
          (s.task === 'code'
            ? 'kódmodell'
            : s.task === 'vision'
              ? 'látó modell'
              : s.task === 'image'
                ? 'képgenerátor lépés'
                : s.task === 'sound'
                  ? 'hangszintézis lépés'
                  : 'szöveges modell')
        : '',
    }));
    set((s) => ({
      projects: s.projects.map((pp) => (pp.id === p.id ? { ...pp, workflow: { steps, running: false } } : pp)),
      studioTab: 'workflow',
    }));
    get().persist();
    toast.success(pl.emoji + ' ' + pl.name + ' betöltve: ' + steps.length + ' lépés (modellkiosztással)');
  },

  // Minőségi benchmark betöltése (3. kör): DOOM-szintű FPS vagy
  // Mario-szintű platformer mérce-lépéssora. Nem kész játék — az AI
  // építi a vázat az ötletből, az elfogadási lista a Workflow fülön látszik.
  wfApplyBenchmark(id) {
    const p = get().cur();
    if (!p) return;
    const def = BENCHMARKS.find((b) => b.id === id);
    if (!def) return;
    const wf = get().wfEnsure();
    if (wf.running) {
      toast.warning('Futás közben a benchmark nem tölthető be');
      return;
    }
    const st = get();
    const pid = st.settings.provider;
    const steps: WfStep[] = def.workflowSteps.map((s) => ({
      id: uid(),
      prompt: s.title + ': ' + s.prompt,
      pid,
      model: st.getModel(pid),
      status: 'pending',
      result: '',
      error: '',
      kind: s.kind,
      meta: def.emoji + ' ' + def.name + ' benchmark',
    }));
    set((s) => ({
      projects: s.projects.map((pp) => (pp.id === p.id ? { ...pp, workflow: { steps, running: false } } : pp)),
      studioTab: 'workflow',
    }));
    get().persist();
    toast.success(def.emoji + ' ' + def.name + ' benchmark betöltve: ' + steps.length + ' lépés');
  },

  wfClearSteps() {
    const p = get().cur();
    if (!p) return;
    const wf = get().wfEnsure();
    if (wf.running) {
      toast.warning('Futás közben nem törölhető');
      return;
    }
    if (!wf.steps.length) return;
    set((s) => ({ projects: s.projects.map((pp) => (pp.id === p.id ? { ...pp, workflow: { steps: [], running: false } } : pp)) }));
    get().persist();
    toast.success('Lépéssor törölve');
  },

  wfStop() {
    if (wfCtl) {
      wfCtl.abort();
      toast.info('Megszakítás…');
    }
  },

  // Egyetlen lépés újrafuttatása (↻): a korábbi ✅ kész lépések eredményét
  // kontextusként adva CSAK ezt a lépést futtatja újra. Hiba után, Stop után
  // és kész lépés újragenerálására is használható; a többi lépés nem változik.
  async wfRunStep(id) {
    const p = get().cur();
    if (!p || get().wfBusy) return;
    const wf = get().wfEnsure();
    const idx = wf.steps.findIndex((x) => x.id === id);
    if (idx === -1) return;
    if (!wf.steps[idx].prompt.trim()) {
      toast.warning('A lépéshez előbb írj feladatot');
      return;
    }
    set(() => ({ wfBusy: true }));
    wfCtl = new AbortController();
    try {
      const r = await runWorkflowStep(p.id, id, idx);
      if (r === 'done') toast.success(`${idx + 1}. lépés kész — folytathatod az Indítással vagy a ↻ gombbal javíthatsz`);
      else if (r === 'error') toast.error(`${idx + 1}. lépés nem sikerült teljesen — részletek a lépés alatt; cserélj modellt, majd ↻`, { duration: 8000 });
    } finally {
      wfCtl = null;
      set(() => ({ wfBusy: false }));
      get().persist();
    }
  },

  async wfRun() {
    const p = get().cur();
    if (!p || get().wfBusy) return;
    const wf = get().wfEnsure();
    if (!wf.steps.length) {
      toast.warning('Adj hozzá legalább egy lépést');
      return;
    }
    if (!wf.steps.some((s) => s.prompt.trim())) {
      toast.warning('Minden futtatandó lépéshez írj feladatot');
      return;
    }
    set((s) => ({
      wfBusy: true,
      projects: s.projects.map((pp) =>
        pp.id === p.id
          ? { ...pp, workflow: { running: true, steps: pp.workflow.steps.map((x) => (x.status === 'run' ? { ...x, status: 'pending' as const } : x)) } }
          : pp
      ),
    }));
    get().persist();
    wfCtl = new AbortController();
    try {
      for (let i = 0; i < get().wfEnsure().steps.length; i++) {
        const cur = get().wfEnsure().steps[i];
        if (cur.status === 'done' && cur.result) continue;
        if (!cur.prompt.trim()) continue;
        const r = await runWorkflowStep(p.id, cur.id, i);
        get().persist();
        if (r !== 'done') break;
      }
    } finally {
      wfCtl = null;
      set((s) => ({
        wfBusy: false,
        projects: s.projects.map((pp) => (pp.id === p.id ? { ...pp, workflow: { ...pp.workflow, running: false } } : pp)),
      }));
      get().persist();
    }
    const wfNow = get().wfEnsure();
    const doneN = wfNow.steps.filter((s) => s.status === 'done').length;
    if (doneN) toast.success(`Workflow leállt: ${doneN}/${wfNow.steps.length} lépés kész`);
    else toast.warning('A workflow nem adott kész lépést');
  },
  // ---------- Studio elemek ----------

  addAsset(a) {
    const p = get().cur();
    if (!p) return;
    // méretkorlát: a localStorage kvótát nem szabad asszetekkel megtölteni
    const err = assetLimitError(p.assets, assetDataBytes(a));
    if (err) {
      toast.error(err, { duration: 8000 });
      return;
    }
    set((s) => ({ projects: s.projects.map((pp) => (pp.id === p.id ? { ...pp, assets: [...pp.assets.filter((x) => x.name !== a.name), withAssetDefaults(a)], updated: Date.now() } : pp)) }));
    get().persist();
  },

  updateAsset(id, patch) {
    const p = get().cur();
    if (!p) return;
    const old = p.assets.find((x) => x.id === id);
    if (!old) return;
    const next = { ...old, ...patch, id: old.id };
    // méretkorlát a többi asszethez képest (szerkesztés nem fújhatja fel a projektet)
    const err = assetLimitError(p.assets.filter((x) => x.id !== id), assetDataBytes(next));
    if (err) {
      toast.error(err, { duration: 8000 });
      return;
    }
    set((s) => ({
      projects: s.projects.map((pp) =>
        pp.id === p.id ? { ...pp, assets: pp.assets.map((x) => (x.id === id ? withAssetDefaults(next) : x)), updated: Date.now() } : pp
      ),
    }));
    get().persist();
  },

  setLastScreenshot(dataUrl, note) {
    const p = get().cur();
    if (!p || !dataUrl.startsWith('data:image/')) return;
    set((s) => ({
      projects: s.projects.map((pp) =>
        pp.id === p.id ? { ...pp, lastScreenshot: { dataUrl, at: Date.now(), note }, updated: Date.now() } : pp
      ),
    }));
    get().persist();
  },

  delAsset(id) {
    const p = get().cur();
    if (!p) return;
    void deleteAssetData(p.id, id);
    set((s) => ({ projects: s.projects.map((pp) => (pp.id === p.id ? { ...pp, assets: pp.assets.filter((x) => x.id !== id) } : pp)) }));
    get().persist();
    toast.success('Asszet törölve');
  },

  addComponent(type) {
    const p = get().cur();
    if (!p) return;
    const t = COMP_TEMPLATES[type];
    if (!t) return;
    set((s) => ({
      projects: s.projects.map((pp) =>
        pp.id === p.id
          ? { ...pp, components: [...pp.components, { id: uid(), name: t.name, code: t.code }], updated: Date.now() }
          : pp
      ),
      studioTab: 'components',
    }));
    get().persist();
    toast.success('Komponens hozzáadva: ' + t.name);
  },

  delComponent(id) {
    const p = get().cur();
    if (!p) return;
    set((s) => ({ projects: s.projects.map((pp) => (pp.id === p.id ? { ...pp, components: pp.components.filter((c) => c.id !== id) } : pp)) }));
    get().persist();
    toast.success('Komponens törölve');
  },

  updateComponent(id, code) {
    const p = get().cur();
    if (!p) return;
    set((s) => ({
      projects: s.projects.map((pp) =>
        pp.id === p.id
          ? { ...pp, components: pp.components.map((c) => (c.id === id ? { ...c, code } : c)), updated: Date.now() }
          : pp
      ),
    }));
    get().persist();
  },

  addScene(type) {
    const p = get().cur();
    if (!p) return;
    const t = SCENE_TEMPLATES[type];
    const scene: SceneItem = { id: uid(), name: t.name, template: type, data: JSON.parse(JSON.stringify(t.data)) };
    set((s) => ({
      projects: s.projects.map((pp) => (pp.id === p.id ? { ...pp, scenes: [...pp.scenes, scene], updated: Date.now() } : pp)),
      studioTab: 'scenes',
    }));
    get().persist();
    toast.success('Jelenet hozzáadva: ' + t.name);
  },

  delScene(id) {
    const p = get().cur();
    if (!p) return;
    set((s) => ({ projects: s.projects.map((pp) => (pp.id === p.id ? { ...pp, scenes: pp.scenes.filter((x) => x.id !== id) } : pp)) }));
    get().persist();
    toast.success('Jelenet törölve');
  },

  updateScene(id, data) {
    const p = get().cur();
    if (!p) return;
    set((s) => ({
      projects: s.projects.map((pp) =>
        pp.id === p.id ? { ...pp, scenes: pp.scenes.map((x) => (x.id === id ? { ...x, data } : x)), updated: Date.now() } : pp
      ),
    }));
    get().persist();
  },

  // ---------- Integrációk (GitHub) ----------

  // A projekt fájljainak feltöltése a megadott GitHub repóba.
  // A token kizárólag a böngésző kulcstárából jön; a kérés közvetlen a
  // api.github.com-hoz megy, nem érinti a szervert.
  async githubPush() {
    const p = get().cur();
    if (!p) return;
    const token = ghToken();
    if (!token) {
      toast.error('Nincs GitHub token — add meg az Integrációk ablakban');
      return;
    }
    const cfg = ghCfg();
    if (!cfg.owner || !cfg.repo) {
      toast.error('Add meg az owner és repo mezőket az Integrációkban');
      return;
    }
    toast.info('Feltöltés GitHubra… (' + cfg.owner + '/' + cfg.repo + (cfg.dir ? '/' + cfg.dir : '') + ')');
    try {
      const files = p.files.map((f) => ({ path: f.name, content: f.code }));
      const r = await ghPushFiles(token, cfg, files, 'Kódstúdió: ' + p.name);
      if (r.ok === 0) toast.error('Egy fájl sem ment fel: ' + (r.fail[0] || 'ismeretlen hiba'));
      else if (r.fail.length) toast.warning(r.ok + ' fájl feltöltve, ' + r.fail.length + ' hibás — ' + r.fail[0]);
      else toast.success(r.ok + ' fájl feltöltve a ' + cfg.owner + '/' + cfg.repo + ' repóba ✅');
    } catch (e) {
      toast.error('GitHub hiba: ' + (e instanceof Error ? e.message : e));
    }
  },

  // Fájlok letöltése a GitHub repóból az aktuális projektbe.
  async githubPull() {
    const p = get().cur();
    if (!p) return;
    const token = ghToken();
    if (!token) {
      toast.error('Nincs GitHub token — add meg az Integrációk ablakban');
      return;
    }
    const cfg = ghCfg();
    if (!cfg.owner || !cfg.repo) {
      toast.error('Add meg az owner és repo mezőket az Integrációkban');
      return;
    }
    toast.info('Letöltés GitHubról…');
    try {
      const files = await ghPullDir(token, cfg);
      get().writeFilesToProject(files.map((f) => ({ path: f.path, code: f.content })));
      get().refreshPreview();
      toast.success(files.length + ' fájl átmásolva a projektbe (' + cfg.owner + '/' + cfg.repo + ')');
    } catch (e) {
      toast.error('GitHub hiba: ' + (e instanceof Error ? e.message : e));
    }
  },

  // ---------- Beállítások ----------

  setProvider(pid) {
    const s = { ...get().settings, provider: pid };
    set({ settings: s });
    saveSettings(s);
  },

  setModel(pid, model) {
    const s = { ...get().settings, selected: { ...get().settings.selected, [pid]: model } };
    set({ settings: s });
    saveSettings(s);
  },

  setCustomModel(pid, model) {
    const s = { ...get().settings, custom: { ...get().settings.custom, [pid]: model } };
    set({ settings: s });
    saveSettings(s);
  },

  toggleFav(pid, model) {
    const k = `${pid}::${model}`;
    const info = { ...get().settings.info };
    info[k] = { ...info[k], fav: !info[k]?.fav };
    const s = { ...get().settings, info };
    set({ settings: s });
    saveSettings(s);
    toast.success('Kedvenc állapot megváltoztatva');
  },

  setNote(pid, model, note) {
    const k = `${pid}::${model}`;
    const info = { ...get().settings.info };
    info[k] = { ...info[k], note };
    const s = { ...get().settings, info };
    set({ settings: s });
    saveSettings(s);
  },

  setTestResult(pid, model, ok) {
    const k = `${pid}::${model}`;
    const info = { ...get().settings.info };
    info[k] = { ...info[k], test: { ok } };
    const s = { ...get().settings, info };
    set({ settings: s });
    saveSettings(s);
  },

  setSetting(k, v) {
    const s = { ...get().settings, [k]: v };
    set({ settings: s });
    saveSettings(s);
  },

  setKey(pid, key) {
    // a kulcsok külön, kulcs-tárba kerülnek (soha a kódba vagy a projektbe)
    import('./storage').then(({ loadKeys, saveKeys }) => {
      const keys = loadKeys();
      if (key) keys[pid] = key;
      else delete keys[pid];
      saveKeys(keys);
    });
  },

  async refreshModels(pid) {
    try {
      const list = await fetchModels(pid);
      set((s) => ({ dynModels: { ...s.dynModels, [pid]: list } }));
      saveDynModels(get().dynModels);
      toast.success(`${PROVIDERS[pid]?.name || pid}: ${list.length} modell lekérve (élő lista)`);
    } catch (e) {
      // Őszinte hiba + statikus tartalék: a beépített lista marad érvényben
      toast.error(
        'Modelllista-hiba: ' +
          (e instanceof Error ? e.message : e) +
          ' — a beépített (statikus) lista marad érvényben.'
      );
    }
  },

  modelsOf(pid): ModelEntry[] {
    const st = get();
    // Statikus tartalék + élő lista kategóriával + kézi modellnév
    return mergeModelLists(
      PROVIDERS[pid]?.models || [],
      st.dynModels[pid] || [],
      st.settings.custom[pid] || undefined
    );
  },

  getModel(pid) {
    const st = get();
    const sel = st.settings.selected[pid];
    const custom = st.settings.custom[pid];
    if (sel) return sel;
    if (custom) return custom;
    const models = st.modelsOf(pid);
    return models.length ? models[0][0] : '';
  },

  infoOf(pid, model) {
    const info = get().settings.info[`${pid}::${model}`] || {};
    return { fav: !!info.fav, note: info.note || '', test: info.test };
  },

  // ---------- Napló ----------

  addLog(t, a) {
    set((s) => ({ logs: [...s.logs.slice(-200), { t, a, id: uid() }] }));
  },

  clearLogs() {
    set({ logs: [] });
  },

  // ---------- Munkamenet (szerver) ----------

  async saveSession() {
    const { projects, activeId, settings } = get();
    const r = await saveSessionToServer({ projects, activeId, settings: settings as unknown as SettingsLike });
    if (r.ok) toast.success('Munkamenet elmentve a szerverre');
    else toast.error('Mentés nem sikerült: ' + (r.error || 'ismeretlen hiba'));
  },

  async loadSession() {
    const sess = await loadSessionFromServer();
    if (!sess) {
      toast.warning('Nincs szerver-oldali mentés');
      return;
    }
    set({ projects: sess.projects.map(migrate), activeId: sess.activeId });
    get().persist();
    get().refreshPreview();
    toast.success('Munkamenet visszatöltve');
  },
}));
