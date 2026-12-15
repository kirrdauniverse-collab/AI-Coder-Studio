'use client';

/* Kódstúdió — AI panel
 * Chat a modellel: szolgáltató- és modellválasztás, kedvencek, tartalék mód,
 * auto-beillesztés, ✨ prompt-segéd műfajvezérléssel, csatolások, súgóblokk,
 * modellteszt (✅/❌ jelzésekkel), kód-beillesztés gomb az üzeneteken. */

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useStudio } from '@/lib/studio/store';
import type { ChatAttachmentInput } from '@/lib/studio/store';
import { GENRES, GENRE_LABELS, PROVIDERS } from '@/lib/studio/constants';
import { testModelDetailed, puterSignIn, puterSignOut, puterUser } from '@/lib/studio/ai';
import { CATEGORY_LABELS_HU, CATEGORY_TEST_LABELS_HU, classifyModel, filterModels, type ModelCategory } from '@/lib/studio/model-select';
import { loadKeys } from '@/lib/studio/storage';
import { extractCode } from '@/lib/studio/preview';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import {
  CircleHelp,
  KeyRound,
  LogIn,
  LogOut,
  Package,
  Paperclip,
  RefreshCw,
  RotateCw,
  Send,
  Sparkles,
  Square,
  Star,
  Code2,
  FlaskConical,
  Quote,
  Trash2,
} from 'lucide-react';

const HELP = [
  { k: 'Szolgáltató + Modell', v: 'Itt választod ki, melyik AI írja a kódot. A ⟳ gomb lekéri a szolgáltató élő modelllistáját.' },
  { k: 'Pollinations', v: 'A szöveg/kódgeneráláshoz ingyenes API-kulcs kell (auth.pollinations.ai → Beállítások); kulcs nélkül a szolgáltató 401-et ad, a lista csak előnézet. Kulcs után a ⟳ a valós élő modelllistát hozza le. A képgenerálás kulcs nélkül is megy.' },
  { k: 'Puter (fiók)', v: 'API-kulcs nélküli AI közvetlen bejelentkezéssel: GPT, Claude, Gemini, DeepSeek és más modellek. A „Bejelentkezés Puterrel” gomb (itt vagy a Beállításokban) Puter felugró ablakban kér be — a felhasználás a Puter fiókodhoz kötődik.' },
  { k: '☆ Kedvenc', v: 'A megjelölt modellek ⭐ jellel előre sorolódnak, és a „Tartalék (kedvencek)” módban ezek lesznek a tartalékok sorban.' },
  { k: 'Modellteszt', v: 'Kategória szerinti próbahívás: szöveg/kód modellnél rövid chat, látó modellnél valódi képbemenet, képi modellnél angol képprompttal valódi képgenerálás (csak valódi kép számít sikernek). Az eredmény (✅/❌) a modell-listában látszik.' },
  { k: 'Modellkategóriák', v: 'A lista minden modellnél jelzi a kategóriát: [szöveg], [kód], [kép] vagy [látás]. A ⟳ élő listát kér le; ha az elbukik, a beépített statikus lista marad érvényben, és a hiba megjelenik.' },
  { k: 'Egyéni modell-azonosító', v: 'Olyan modell azonosító, ami nem szerepel a listában. A mellette lévő Megjegyzés mező jegyzetet fűz a modellhez (📝).' },
  { k: 'Tartalék (kedvencek)', v: 'Ha az elsődleges modell hibát dob, a kedvencekkel (⭐) próbálkozik sorban.' },
  { k: 'Auto-beillesztés', v: 'A válasz utolsó kódblokkja automatikusan a szerkesztőbe kerül (különben a „Kód beillesztése” gombbal teheted meg).' },
  { k: '✨ Prompt-segéd', v: 'A laza kérésedet részletes, végrehajtható prompttá írja át. A mellette lévő Műfaj választóval játékfejlesztésre hangolható — a műfaj az AI-válaszokat és a Workflow-t is befolyásolja.' },
  { k: '📎 Csatolás', v: 'Szöveges fájl (kód, JSON stb.) tartalma bekerül az üzenetbe; kép a látó modelleknek küldhető; más típusnál csak a név látszik.' },
  { k: '⚡ Workflow', v: 'Lépésekre bontott, több modell közötti munkavégzés a Studio panel negyedik fülén.' },
];

export default function AiPanel() {
  const project = useStudio((s) => s.projects.find((p) => p.id === s.activeId));
  const settings = useStudio((s) => s.settings);
  const busy = useStudio((s) => s.busy);
  const aiStreaming = useStudio((s) => s.aiStreaming);
  const send = useStudio((s) => s.send);
  const retryChat = useStudio((s) => s.retryChat);
  const resendAt = useStudio((s) => s.resendAt);
  const stopChat = useStudio((s) => s.stopChat);
  const clearChat = useStudio((s) => s.clearChat);
  const applyMsgAt = useStudio((s) => s.applyMsgAt);
  const improvePrompt = useStudio((s) => s.improvePrompt);
  const setProvider = useStudio((s) => s.setProvider);
  const setModel = useStudio((s) => s.setModel);
  const setCustomModel = useStudio((s) => s.setCustomModel);
  const toggleFav = useStudio((s) => s.toggleFav);
  const setNote = useStudio((s) => s.setNote);
  const setTestResult = useStudio((s) => s.setTestResult);
  const setSetting = useStudio((s) => s.setSetting);
  const refreshModels = useStudio((s) => s.refreshModels);
  const modelsOf = useStudio((s) => s.modelsOf);
  const getModel = useStudio((s) => s.getModel);
  const infoOf = useStudio((s) => s.infoOf);

  const [prompt, setPrompt] = useState('');
  const [helpOpen, setHelpOpen] = useState(false);
  const [phOpen, setPhOpen] = useState(false);
  const [phText, setPhText] = useState('');
  const [phBusy, setPhBusy] = useState(false);
  const [atts, setAtts] = useState<ChatAttachmentInput[]>([]);
  const [testing, setTesting] = useState(false);
  const [assetPick, setAssetPick] = useState(false);
  const [puterName, setPuterName] = useState('');
  const [puterBusy, setPuterBusy] = useState(false);
  const [modelQuery, setModelQuery] = useState('');
  const [modelCatFilter, setModelCatFilter] = useState<ModelCategory | 'all'>('all');
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInRef = useRef<HTMLInputElement>(null);

  const pid = settings.provider;
  const model = getModel(pid);

  // Puter fiók-állapot — szolgáltatóváltásnál újraellenőriz
  useEffect(() => {
    if (pid === 'puter') puterUser().then(setPuterName);
    else setPuterName('');
  }, [pid]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [project?.chat.length, busy]);

  if (!project) return null;

  const doSend = async () => {
    const t = prompt.trim();
    if (!t) return;
    setPrompt('');
    await send(t, atts);
    setAtts([]);
  };

  const doImprove = async () => {
    const raw = prompt.trim();
    if (!raw) {
      toast.warning('Írd be a kérésed a mezőbe, és azt javítom');
      return;
    }
    setPhBusy(true);
    setPhOpen(true);
    setPhText('…');
    try {
      const better = await improvePrompt(raw);
      setPhText(better);
    } catch (e) {
      setPhText('');
      toast.error('Prompt-segéd hiba: ' + (e instanceof Error ? e.message : e));
    } finally {
      setPhBusy(false);
    }
  };

  const onFiles = async (files: FileList | null) => {
    if (!files) return;
    const n = files.length;
    const next: ChatAttachmentInput[] = [...atts];
    for (const f of Array.from(files)) {
      if (f.type.startsWith('image/')) {
        const dataUrl = await new Promise<string>((res) => {
          const r = new FileReader();
          r.onload = () => res(String(r.result));
          r.readAsDataURL(f);
        });
        next.push({ kind: 'image', name: f.name, dataUrl });
      } else if (/\.(txt|json|js|ts|jsx|tsx|html|css|md|csv|xml|yml|yaml|py)$/i.test(f.name)) {
        const text = await f.text();
        next.push({ kind: 'text', name: f.name, text });
      } else {
        next.push({ kind: 'binary', name: f.name });
      }
    }
    setAtts(next);
    toast.info(`${n} fájl csatolva`);
  };

  const doTest = async (category: ModelCategory) => {
    if (testing) return;
    setTesting(true);
    const label = `${PROVIDERS[pid]?.name || pid} · ${model}`;
    try {
      const r = await testModelDetailed(pid, model, category);
      setTestResult(pid, model, true);
      toast.success(
        `${label}: ${CATEGORY_TEST_LABELS_HU[category]} sikeres — „${(r.summary || '').slice(0, 80)}${r.summary && r.summary.length > 80 ? '…' : ''}”`
      );
    } catch (e) {
      setTestResult(pid, model, false);
      toast.error(`${label}: ${e instanceof Error ? e.message : e}`);
    } finally {
      setTesting(false);
    }
  };

  const doPuter = async (inOut: 'in' | 'out') => {
    setPuterBusy(true);
    try {
      if (inOut === 'in') {
        const user = await puterSignIn();
        setPuterName(user);
        toast.success('Puter: bejelentkezve mint ' + user);
      } else {
        await puterSignOut();
        setPuterName('');
        toast.info('Puter: kijelentkezve');
      }
    } catch (e) {
      toast.error('Puter ' + (inOut === 'in' ? 'bejelentkezési' : 'kijelentkezési') + ' hiba: ' + (e instanceof Error ? e.message : e));
    } finally {
      setPuterBusy(false);
    }
  };

  const modelList = modelsOf(pid).slice();
  modelList.sort((a, b) => (infoOf(pid, b[0]).fav ? 1 : 0) - (infoOf(pid, a[0]).fav ? 1 : 0));
  const modelCategory: ModelCategory =
    modelList.find(([id]) => id === model)?.[2] || classifyModel(model);
  // Modellkereső + kategóriaszűrő (a kiválasztott modell mindig látszik)
  const visibleModels = filterModels(modelList, modelQuery, modelCatFilter, model);

  // Sikertelen válasz jelzése: ha az utolsó üzenet hibaüzenet (⚠️), ajánljuk
  // az Ismétlés gombot — így egy meghiúsult AI-válasz nem kell kihagyni.
  const lastMsg = project.chat[project.chat.length - 1];
  const lastFailed = !busy && lastMsg && lastMsg.meta === 'notice';

  // Asszet csatolása a következő üzenethez a projekt feltöltött tartalmaiból
  const attachAsset = (name: string) => {
    const a = project.assets.find((x) => x.name === name);
    if (!a) return;
    if (a.type === 'image') setAtts((prev) => [...prev, { kind: 'image', name: a.name, dataUrl: a.data }]);
    else if (a.type === 'json' || a.type === 'text') setAtts((prev) => [...prev, { kind: 'text', name: a.name, text: String(a.data).slice(0, 20000) }]);
    else setAtts((prev) => [...prev, { kind: 'binary', name: a.name }]);
    toast.info('Csatolva: ' + a.name);
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-zinc-950">
      {/* Vezérlősáv 1: szolgáltató + modell + frissítés + kedvenc */}
      <div className="flex items-center gap-1.5 px-2 py-1.5 border-b border-zinc-800">
        <Select value={pid} onValueChange={(v) => setProvider(v)} aria-label="AI szolgáltató">
          <SelectTrigger className="h-7 text-[11px] flex-1 min-w-0 bg-zinc-900 border-zinc-700" title="Az AI szolgáltató (kulcs a Beállításokban adható meg)">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(PROVIDERS).map(([k, p]) => (
              <SelectItem key={k} value={k} className="text-[11px]">
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={model}
          onValueChange={(v) => setModel(pid, v)}
          aria-label="Modell"
        >
          <SelectTrigger className="h-7 text-[11px] flex-1 min-w-0 bg-zinc-900 border-zinc-700" title="A modell — a ⭐ kedvencek előre sorolódnak; ✅/❌ a teszteredmény, 📝 a megjegyzés">
            <SelectValue placeholder="(nincs modell)" />
          </SelectTrigger>
          <SelectContent>
            {visibleModels.length === 0 && <div className="px-3 py-2 text-[11px] text-zinc-500">Nincs találat — töröld a keresést/szűrőt, frissítsd a listát, vagy adj meg egyéni azonosítót.</div>}
            {visibleModels.map(([id, name, task]) => {
              const info = infoOf(pid, id);
              const marks = (info.test ? (info.test.ok ? ' ✅' : ' ❌') : '') + (info.note ? ' 📝' : '');
              return (
                <SelectItem key={id} value={id} className="text-[11px]">
                  {info.fav ? '⭐ ' : ''}
                  {name}
                  {task ? ` [${CATEGORY_LABELS_HU[task as ModelCategory] || task}]` : ''}
                  {marks}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
        <Button
          variant="ghost"
          size="icon"
          className="size-7 text-zinc-400 hover:text-emerald-300"
          title="Modelllista frissítése (élő lekérdezés)"
          onClick={() => refreshModels(pid)}
        >
          <RefreshCw className="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-7 text-zinc-400 hover:text-amber-300"
          title="Kedvenc be/ki: a kedvencek előre sorolódnak, és a Tartalék mód ezekkel próbálkozik, ha a fő modell hibázik"
          onClick={() => toggleFav(pid, model)}
        >
          {infoOf(pid, model).fav ? <Star className="size-4 fill-amber-400 text-amber-400" /> : <Star className="size-4" />}
        </Button>
      </div>

      {/* Modellkereső + kategóriaszűrő */}
      <div className="flex items-center gap-1.5 px-2 py-1.5 border-b border-zinc-800">
        <input
          value={modelQuery}
          onChange={(e) => setModelQuery(e.target.value)}
          placeholder="Modell keresése név vagy azonosító alapján…"
          title="Szűri a fenti modelllistát; a kiválasztott modell keresés közben is látszik"
          className="h-7 flex-1 min-w-0 text-[11px] bg-zinc-900 border border-zinc-700 rounded px-2 text-zinc-200"
          aria-label="Modell keresése"
        />
        <Select value={modelCatFilter} onValueChange={(v) => setModelCatFilter(v as ModelCategory | 'all')} aria-label="Kategóriaszűrő">
          <SelectTrigger className="h-7 text-[11px] w-[130px] bg-zinc-900 border-zinc-700" title="Csak egy kategória modelljei látszódjanak">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-[11px]">Minden kategória</SelectItem>
            {(Object.keys(CATEGORY_LABELS_HU) as ModelCategory[]).map((c) => (
              <SelectItem key={c} value={c} className="text-[11px]">
                {CATEGORY_LABELS_HU[c]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-[10px] text-zinc-500 whitespace-nowrap" title="Látható / összes modell ennél a szolgáltatónál">
          {visibleModels.length}/{modelList.length}
        </span>
      </div>

      {/* Szolgáltató-függő státuszsor: Puter bejelentkezés / Pollinations kulcs-tipp */}
      {pid === 'puter' && (
        <div className="flex items-center gap-1.5 px-2 py-1.5 border-b border-zinc-800 text-[11px] flex-wrap">
          {puterName ? (
            <span className="text-emerald-400">● Puter fiók: {puterName}</span>
          ) : (
            <span className="text-zinc-400">A Puter használatához jelentkezz be a fiókoddal — API-kulcs nem kell:</span>
          )}
          <div className="flex-1" />
          {puterName ? (
            <Button variant="outline" size="sm" className="h-6 text-[10.5px] px-2 border-zinc-700 text-zinc-300" disabled={puterBusy} onClick={() => doPuter('out')} title="Kijelentkezés a Puter fiókból">
              <LogOut className="size-3 mr-1" /> Kijelentkezés
            </Button>
          ) : (
            <Button size="sm" className="h-6 text-[10.5px] px-2 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-semibold" disabled={puterBusy} onClick={() => doPuter('in')} title="Puter felugró ablakban jelentkezz be">
              <LogIn className="size-3 mr-1" /> Bejelentkezés Puterrel
            </Button>
          )}
        </div>
      )}
      {pid === 'pollinations' && !loadKeys()['pollinations'] && (
        <div className="flex items-center gap-1.5 px-2 py-1.5 border-b border-zinc-800 text-[10.5px] text-zinc-400 flex-wrap">
          <KeyRound className="size-3 text-amber-400" />
          <span>
            Kulcs nélkül a Pollinations szöveg/kódgenerálás nem működik (401) — a modellista ilyenkor csak előnézet. Ingyenes kulcs: auth.pollinations.ai → Beállítások, utána ⟳ frissítés. A képgenerálás kulcs nélkül is megy.
          </span>
        </div>
      )}

      {/* Vezérlősáv 2: egyéni modell + megjegyzés */}
      <div className="flex items-center gap-1.5 px-2 py-1.5 border-b border-zinc-800">
        <input
          value={settings.custom[pid] || ''}
          onChange={(e) => setCustomModel(pid, e.target.value.trim())}
          placeholder="Egyéni modell-azonosító (ha nem listás)"
          title="Egyéni modell-azonosító: itt írhatod be kézzel a modell nevét, ha még nem szerepel a listában"
          className="h-7 flex-1 min-w-0 text-[11px] bg-zinc-900 border border-zinc-700 rounded px-2 text-zinc-200"
          aria-label="Egyéni modell-azonosító"
        />
        <input
          value={infoOf(pid, model).note}
          onChange={(e) => setNote(pid, model, e.target.value)}
          placeholder="Megjegyzés a modellhez (📝)"
          title="Megjegyzés: saját jegyzet a modellhez — a listában 📝 jellel látszik"
          className="h-7 flex-1 min-w-0 text-[11px] bg-zinc-900 border border-zinc-700 rounded px-2 text-zinc-200"
          aria-label="Megjegyzés a modellhez"
        />
      </div>

      {/* Vezérlősáv 3: kapcsolók + tesztek */}
      <div className="flex items-center gap-3 px-2 py-1.5 border-b border-zinc-800 flex-wrap">
        <label className="flex items-center gap-1.5 text-[11px] text-zinc-300" title="Ha az elsődleges modell hibát dob, a kedvencekkel (⭐) próbálkozik sorban">
          <Checkbox checked={settings.fallback} onCheckedChange={(v) => setSetting('fallback', !!v)} className="size-3.5" />
          Tartalék (kedvencek)
        </label>
        <label className="flex items-center gap-1.5 text-[11px] text-zinc-300" title="Sikeres válasz után az első kódblokk automatikusan a szerkesztőbe kerül">
          <Checkbox checked={settings.autoApply} onCheckedChange={(v) => setSetting('autoApply', !!v)} className="size-3.5" />
          Auto-beillesztés
        </label>
        <div className="flex-1" />
        <Button
          variant="outline"
          size="sm"
          className="h-6 text-[11px] px-2 border-zinc-700 text-zinc-300"
          disabled={testing}
          onClick={() => doTest(modelCategory)}
          title={
            modelCategory === 'image'
              ? 'Valódi képgenerálás angol prompttal — csak valódi kép számít sikernek'
              : modelCategory === 'vision'
                ? 'Valódi képbemenettel teszteli a látó modellt'
                : 'Rövid próbahívás a kiválasztott modellel'
          }
        >
          <FlaskConical className="size-3 mr-1" /> {testing ? 'Fut…' : CATEGORY_TEST_LABELS_HU[modelCategory]}
        </Button>
        {(modelCategory === 'text' || modelCategory === 'vision') && (
          <Button variant="outline" size="sm" className="h-6 text-[11px] px-2 border-zinc-700 text-zinc-300" disabled={testing} onClick={() => doTest('code')} title="Rövid kódírási próba a modellel">
            <Code2 className="size-3 mr-1" /> Kódteszt
          </Button>
        )}
      </div>

      {/* Súgó blokk */}
      <div className="px-2 py-1.5 border-b border-zinc-800 flex items-center">
        <button
          className="flex items-center gap-1.5 text-[11px] text-zinc-400 hover:text-zinc-200"
          onClick={() => setHelpOpen((v) => !v)}
          title="Mit csinálnak az AI-vezérlők?"
        >
          <CircleHelp className="size-3.5" /> AI súgó — mit csinálnak a vezérlők?
        </button>
      </div>
      {helpOpen && (
        <div className="px-3 py-2 border-b border-zinc-800 bg-zinc-900/60 space-y-1.5 max-h-56 overflow-y-auto">
          {HELP.map((h) => (
            <div key={h.k} className="text-[11px] leading-snug">
              <b className="text-zinc-200">{h.k}</b>: <span className="text-zinc-400">{h.v}</span>
            </div>
          ))}
        </div>
      )}

      {/* Chat */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 py-2 space-y-2">
        {project.chat.length === 0 && (
          <div className="text-[12px] text-zinc-500 leading-relaxed pt-4">
            Írd le, mit szeretnél — pl. „Készíts egy kígyójátékot, mobilra is működjön”. Az AI megírja a teljes fájlt,
            és az előnézetben azonnal látod. A válasz utolsó kódblokkja a „Kód beillesztése” gombbal kerül a szerkesztőbe.
          </div>
        )}
        {project.chat.map((m, i) => {
          const isNotice = m.meta === 'notice';
          const hasCode = m.role === 'assistant' && /```/.test(m.content);
          return (
            <div
              key={i}
              className={
                isNotice
                  ? 'text-[11px] text-amber-400/90 bg-amber-500/5 border border-amber-500/20 rounded px-2 py-1'
                  : m.role === 'user'
                    ? 'self-end ml-8 bg-zinc-800/80 rounded-lg px-3 py-2 text-[12px] text-zinc-100 whitespace-pre-wrap break-words'
                    : 'mr-4 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-[12px] text-zinc-200 whitespace-pre-wrap break-words'
              }
            >
              {isNotice ? (
                m.content
              ) : (
                <>
                  {m.content.split(/(```[\s\S]*?```)/g).map((part, j) =>
                    part.startsWith('```') ? (
                      <pre key={j} className="mt-1 mb-1 p-2 bg-zinc-950 border border-zinc-800 rounded overflow-x-auto text-[10.5px] font-mono text-emerald-200/90 max-h-48 overflow-y-auto">
                        {part.slice(0, 400) + (part.length > 400 ? '\n… (a teljes kód a „Kód beillesztése” gombbal jön)' : '')}
                      </pre>
                    ) : (
                      <span key={j}>{part}</span>
                    )
                  )}
                  {m.atts && m.atts.length > 0 && (
                    <div className="mt-1 text-[10px] text-zinc-500">📎 {m.atts.map((a) => a.name).join(', ')}</div>
                  )}
                  <div className="flex items-center gap-2 mt-1.5">
                    {hasCode && (
                      <Button size="sm" className="h-6 text-[10.5px] px-2 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-semibold" onClick={() => applyMsgAt(i)}>
                        ⤵ Kód beillesztése
                      </Button>
                    )}
                    {/* Kérés újraküldése: egy korábbi saját kérés ↻-vel újra indítható */}
                    {m.role === 'user' && (
                      <button
                        className="text-[10px] text-zinc-500 hover:text-emerald-300 inline-flex items-center gap-1 disabled:opacity-40"
                        title="Ez a kérés újra elküldve az aktuális modellhez"
                        disabled={busy}
                        onClick={() => resendAt(i)}
                      >
                        <RotateCw className="size-3" /> Újra
                      </button>
                    )}
                    {m.meta && m.meta !== 'notice' && <span className="text-[10px] text-zinc-600">{m.meta}</span>}
                  </div>
                </>
              )}
            </div>
          );
        })}
        {/* AI-munka ismétlése, ha a válasz meghiúsult — a hibát nem kell kihagyni */}
        {lastFailed && (
          <div className="border border-amber-500/40 bg-amber-500/10 rounded-lg px-3 py-2 flex items-center gap-2">
            <span className="text-[11px] text-amber-200 flex-1">A legutóbbi AI-válasz nem érkezett meg. Próbáld újra — modellt/szolgáltatót cserélhetsz előbb fent.</span>
            <Button size="sm" className="h-7 text-[11px] bg-amber-500 hover:bg-amber-400 text-amber-950 font-semibold" onClick={() => retryChat()}>
              <RotateCw className="size-3 mr-1" /> Ismétlés
            </Button>
          </div>
        )}
        {busy && (
          <div className="text-[11px] text-emerald-400 animate-pulse">
            {aiStreaming ? '✍ Az AI írja a választ…' : 'Az AI gondolkodik…'}
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Prompt-segéd eredmény */}
      {phOpen && (
        <div className="mx-2 mb-1.5 p-2 bg-zinc-900 border border-zinc-700 rounded">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10.5px] text-zinc-400">✨ Javított prompt — szerkeszthető. Elküldheted így, vagy visszaírhatod a mezőbe.</span>
            <button className="text-zinc-500 hover:text-zinc-300 text-xs" onClick={() => setPhOpen(false)}>×</button>
          </div>
          <Textarea value={phText} onChange={(e) => setPhText(e.target.value)} className="min-h-20 text-[11px] bg-zinc-950 border-zinc-700" />
          <div className="flex gap-2 mt-1.5">
            <Button size="sm" className="h-6 text-[10.5px] px-2 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-semibold" disabled={phBusy || !phText.trim()} onClick={() => { setPrompt(phText); setPhOpen(false); }}>
              ↩ Vissza a mezőbe
            </Button>
            <Button size="sm" className="h-6 text-[10.5px] px-2 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-semibold" disabled={phBusy || !phText.trim()} onClick={() => { setPhOpen(false); setPrompt(''); send(phText, atts); setAtts([]); }}>
              ➤ Elküldés így
            </Button>
          </div>
        </div>
      )}

      {/* Csatolmány lista */}
      {atts.length > 0 && (
        <div className="flex flex-wrap gap-1 mx-2 mb-1">
          {atts.map((a, i) => (
            <span key={i} className="inline-flex items-center gap-1 text-[10px] bg-zinc-900 border border-zinc-700 rounded px-1.5 py-0.5 text-zinc-300">
              {a.kind === 'image' ? '🖼' : a.kind === 'text' ? '📄' : '📦'} {a.name}
              <button className="text-zinc-500 hover:text-rose-300" onClick={() => setAtts(atts.filter((_, j) => j !== i))}>×</button>
            </span>
          ))}
        </div>
      )}

      {/* Saját tartalom (asszet) választó */}
      {assetPick && project.assets.length > 0 && (
        <div className="mx-2 mb-1.5 p-2 bg-zinc-900 border border-zinc-700 rounded">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10.5px] text-zinc-400">Saját tartalmak — kattints a csatoláshoz (kép a látó modelleknek küldhető):</span>
            <button className="text-zinc-500 hover:text-zinc-300 text-xs" onClick={() => setAssetPick(false)}>×</button>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
            {project.assets.map((a) => (
              <button
                key={a.id}
                className="inline-flex items-center gap-1 text-[10.5px] bg-zinc-950 border border-zinc-700 hover:border-emerald-500/60 rounded px-1.5 py-1 text-zinc-300"
                onClick={() => attachAsset(a.name)}
              >
                {a.type === 'image' ? '🖼' : a.type === 'audio' ? '🎵' : '📄'} {a.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Bemenet */}
      <div className="p-2 border-t border-zinc-800">
        <div className="flex items-end gap-1.5">
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                doSend();
              }
            }}
            placeholder="Mit építsünk? (Ctrl+Enter = küldés)"
            className="min-h-[64px] max-h-40 text-[12px] bg-zinc-900 border-zinc-700"
            aria-label="AI kérés"
          />
          <div className="flex flex-col gap-1">
            <input ref={fileInRef} type="file" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
            <Button variant="ghost" size="icon" className="size-7 text-zinc-400 hover:text-zinc-200" title="Fájl csatolása (szöveg/kép)" onClick={() => fileInRef.current?.click()}>
              <Paperclip className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={`size-7 ${assetPick ? 'text-emerald-300' : 'text-zinc-400 hover:text-zinc-200'}`}
              title="Saját tartalom csatolása a projekt feltöltött asszetei közül"
              onClick={() => {
                if (!project.assets.length) {
                  toast.info('Még nincs feltöltött tartalom — a 🎨 Studio → 📦 Asszetek fülön tudsz képet, hangot, JSON-t feltölteni');
                  return;
                }
                setAssetPick((v) => !v);
              }}
            >
              <Package className="size-4" />
            </Button>
            <Button variant="ghost" size="icon" className="size-7 text-zinc-400 hover:text-amber-300" title="Prompt-segéd: javítja a kérésedet — a Műfaj választóhoz igazodva" onClick={doImprove} disabled={phBusy}>
              <Sparkles className="size-4" />
            </Button>
          </div>
        </div>
        <div className="flex items-center gap-2 mt-1.5">
          {/* a Radix Select nem fogad üres stringet — az „Általános” a 'altalanos' sentinel */}
          <Select
            value={settings.genre || 'altalanos'}
            onValueChange={(v) => setSetting('genre', v === 'altalanos' ? '' : v)}
          >
            <SelectTrigger className="h-6 text-[10.5px] w-[170px] bg-zinc-900 border-zinc-700" title="Műfaji irány: a ✨ prompt-segéd, az AI válaszok és a Workflow rendszerüzenete ehhez a műfajhoz hangolódik">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="altalanos" className="text-[11px]">
                {GENRE_LABELS['']}
              </SelectItem>
              {Object.keys(GENRES).map((k) => (
                <SelectItem key={k} value={k} className="text-[11px]">
                  {GENRE_LABELS[k] || k}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex-1" />
          {busy ? (
            <Button size="sm" variant="outline" className="h-7 border-rose-700 text-rose-300" onClick={stopChat}>
              <Square className="size-3 mr-1" /> Stop
            </Button>
          ) : (
            <Button size="sm" className="h-7 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-semibold" onClick={doSend} disabled={!prompt.trim()}>
              <Send className="size-3.5 mr-1" /> Küldés
            </Button>
          )}
          {project.chat.length > 0 && (
            <Button
              variant="ghost"
              size="icon"
              className="size-7 text-zinc-500 hover:text-rose-300"
              title="Chat előzmények törlése"
              onClick={() => {
                if (confirm('Törlöd a chat előzményeit ennél a projektnél?')) clearChat();
              }}
            >
              <Trash2 className="size-3.5" />
            </Button>
          )}
        </div>
        <div className="text-[9.5px] text-zinc-600 mt-1 flex items-center gap-1">
          <Quote className="size-2.5" /> A válaszok magyarul jönnek; a teljes fájl egy kódblokkban — ahogy a Kódstúdió megkívánja.
        </div>
      </div>
    </div>
  );
}

// az utolsó kódblokk kinyerése — a Workflow és az auto-beillesztés is ezt használja
export { extractCode };
