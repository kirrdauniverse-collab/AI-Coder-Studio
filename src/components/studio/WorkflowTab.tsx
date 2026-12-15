'use client';

/* Kódstúdió — Workflow Manager (a Studio 4. füle)
 * Lépésekre bontott, több modell közötti munkavégzés:
 * - A lépések sorban, automatikusan futnak (vegyes mód); Stop gomb bármikor.
 * - Minden lépés kimenete kontextusként továbbadódik a következőnek.
 * - A ✅ kész lépések nem futnak újra (folytatás Stop után); a lépés
 *   szövegének/modelljének módosítása visszaállítja „vár” állapotra.
 * - Eredmény megjelenítése lépésenként; „⤵ Kód a szerkesztőbe” gombbal
 *   az utolsó kódblokk a szerkesztőbe illeszthető. */

import { useState } from 'react';
import { useStudio } from '@/lib/studio/store';
import { PIPELINES, PROVIDERS } from '@/lib/studio/constants';
import { extractCode } from '@/lib/studio/preview';
import { BENCHMARKS, validateBenchmarkOutput, type BenchmarkId } from '@/lib/studio/benchmarks';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Square, Play, Trash2, Factory, Eye, ChevronUp, ChevronDown, X, RotateCw } from 'lucide-react';
import { toast } from 'sonner';
import InfoTip from './InfoTip';

const WF_STATUS: Record<string, [string, string]> = {
  pending: ['− vár', ''],
  run: ['⏳ fut…', 'text-amber-300'],
  done: ['✅ kész', 'text-emerald-300'],
  error: ['❌ hiba', 'text-rose-300'],
  stopped: ['■ megállítva', 'text-zinc-400'],
};

// A gyártósor teljes működését magyarázó szöveg — buborékban jelenik meg,
// hogy ne foglalja el állandóan a helyet (rámutatás / nyomva tartás / koppintás az ⓘ-n)
function gyartosorTip(name: string, desc: string): string {
  return `${name} — ${desc}\n\nA lépések sorban, automatikusan futnak; minden lépés kimenete kontextusként továbbadódik a következőnek. A futás a ■ Stop gombbal bármikor megszakítható — a kész részeredmények megmaradnak.\n\nHiba esetén a futás megáll, de a hibás lépés a ↻ gombjával ÚJRAFUTTATHATÓ (előbb nyugodtan cserélj modellt vagy szolgáltatót) — vagy indítsd újra az Indítással, ami a kész lépéseket átugorva onnan folytat. A ✅ kész lépések sem vesznek el: a ↻ gombjukkal ÚJRAGENERÁLHATÓK.\n\nAz eredmény a lépés alatt jelenik meg, onnan illeszthető a szerkesztőbe. A feltöltött saját tartalmak (asszetek) minden lépésben megjelennek az AI felé.`;
}

export default function WorkflowTab() {
  const project = useStudio((s) => s.projects.find((p) => p.id === s.activeId));
  const wfBusy = useStudio((s) => s.wfBusy);
  const st = useStudio();
  const [presetId, setPresetId] = useState('teljes');
  const [benchId, setBenchId] = useState<BenchmarkId | ''>('');
  const [benchResult, setBenchResult] = useState<string[]>([]);
  const preset = PIPELINES[presetId];

  if (!project) return null;
  const wf = project.workflow;
  const steps = wf.steps;
  const done = steps.filter((s) => s.status === 'done' && s.result);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5 flex-wrap">
        <Button size="sm" variant="outline" className="h-7 text-[11px] border-zinc-700 text-zinc-300" onClick={() => st.wfAddStep()}>
          <Plus className="size-3.5 mr-1" /> Lépés
        </Button>
        {/* Gyártósor-sablonok: a teljes 9-lépéses folyamat és fókuszált változatok */}
        <Select value={presetId} onValueChange={setPresetId} aria-label="Gyártósor sablon">
          <SelectTrigger className="h-7 text-[11px] w-[220px] bg-zinc-900 border-zinc-700" title="Kész lépéssor betöltése — a kiosztás lépésenként modellt választ">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.values(PIPELINES).map((p) => (
              <SelectItem key={p.id} value={p.id} className="text-[11px]">
                {p.emoji} {p.name} ({p.steps.length} lépés)
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          size="sm"
          variant="outline"
          className="h-7 text-[11px] border-zinc-700 text-zinc-300"
          onClick={() => {
            if (steps.length && !confirm('A „' + preset.name + '” ' + preset.steps.length + ' lépést tölt be, a meglévő lépések cserélődnek. Folytatod?')) return;
            st.wfApplyPreset(presetId);
          }}
          title={preset.desc}
        >
          <Factory className="size-3.5 mr-1" /> Betöltés
        </Button>
        <div className="flex-1" />
        <Button size="sm" className="h-7 text-[11px] bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-semibold" disabled={wfBusy} onClick={() => st.wfRun()}>
          <Play className="size-3.5 mr-1" /> Indítás
        </Button>
        <Button size="sm" variant="outline" className="h-7 text-[11px] border-rose-800 text-rose-300" disabled={!wfBusy} onClick={() => st.wfStop()}>
          <Square className="size-3.5 mr-1" /> Stop
        </Button>
        <Button size="sm" variant="ghost" className="h-7 text-[11px] text-zinc-400 hover:text-rose-300" onClick={() => { if (steps.length && confirm('Törlöd a teljes lépéssort az eredményekkel együtt?')) st.wfClearSteps(); }} title="A teljes lépéssor törlése">
          <Trash2 className="size-3.5 mr-1" /> Törlés
        </Button>
      </div>

      {/* Minőségi benchmarkok (3. kör): DOOM / Mario mérce, nem kész játék */}
      <div className="border border-zinc-800 rounded-lg p-2 bg-zinc-900/50 space-y-1.5">
        <div className="text-[11px] text-zinc-300 font-semibold">🎯 Minőségi mérce (benchmark)</div>
        <div className="flex flex-wrap gap-1.5">
          {BENCHMARKS.map((b) => (
            <Button
              key={b.id}
              size="sm"
              variant="outline"
              className="h-7 text-[11px] border-zinc-700 text-zinc-300"
              title={b.ideaPrompt}
              onClick={() => {
                if (steps.length && !confirm('A „' + b.name + '” benchmark ' + b.workflowSteps.length + ' lépést tölt be, a meglévő lépések cserélődnek. Folytatod?')) return;
                setBenchId(b.id);
                setBenchResult([]);
                st.wfApplyBenchmark(b.id);
              }}
            >
              {b.emoji} {b.name}
            </Button>
          ))}
          {benchId && (
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-[11px] border-emerald-800 text-emerald-300"
              title="Automatikus füstellenőrzés a jelenlegi kódon (nem bizonyíték, jelzés)"
              onClick={() => {
                const def = BENCHMARKS.find((b) => b.id === benchId);
                if (!def) return;
                const code = project.files.map((f) => f.code).join('\n');
                const planText = steps.map((x) => x.result).join('\n');
                const v = validateBenchmarkOutput(def, {
                  planText,
                  code,
                  assetNames: project.assets.map((a) => a.name),
                  manifestRoles: project.assets.map((a) => a.role || ''),
                });
                setBenchResult([
                  ...v.passed.map((x) => '✅ ' + x),
                  ...v.failed.map((x) => '❌ ' + x),
                  ...v.warnings.map((x) => '⚠️ ' + x),
                ]);
              }}
            >
              Füstellenőrzés
            </Button>
          )}
        </div>
        {benchId && (
          <div className="text-[10.5px] text-zinc-400 space-y-0.5">
            <div className="text-zinc-500">Elfogadási lista — a kézi tételeket te ítéled meg játék közben:</div>
            {BENCHMARKS.find((b) => b.id === benchId)?.acceptance.map((a) => (
              <div key={a.id}>{a.check === 'auto' ? '🤖' : '👁️'} {a.label}</div>
            ))}
          </div>
        )}
        {benchResult.length > 0 && (
          <div className="text-[10.5px] space-y-0.5 border-t border-zinc-800 pt-1.5">
            {benchResult.map((line, i) => (
              <div key={i} className={line.startsWith('❌') ? 'text-rose-300' : line.startsWith('⚠️') ? 'text-amber-300' : 'text-emerald-300'}>{line}</div>
            ))}
          </div>
        )}
        {project.lastScreenshot && (
          <div className="flex items-center gap-2 text-[10.5px] text-zinc-500">
            <img src={project.lastScreenshot.dataUrl} alt="Utolsó előnézet-képernyőkép" className="h-10 w-16 object-cover rounded border border-zinc-700" />
            <span>Utolsó képernyőkép: {new Date(project.lastScreenshot.at).toLocaleString('hu-HU')} — kritikus lépésnél látó modell megkapja.</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
        <b className="text-zinc-400">Gyártósor:</b>
        <span className="truncate">{preset.emoji} {preset.name} ({preset.steps.length} lépés)</span>
        <InfoTip side="bottom" text={gyartosorTip(preset.name, preset.desc)} />
      </div>

      {steps.length === 0 && (
        <div className="text-[11.5px] text-zinc-500 border border-dashed border-zinc-800 rounded-lg p-4 text-center">
          Még nincs lépés. Adj hozzá egyet a „+ Lépés” gombbal, vagy válassz gyártósort és nyomd a Betöltés gombot
          (a 🏭 Teljes játékgyártósor a teljes 9-lépéses folyamatot tartalmazza).
        </div>
      )}

      {steps.map((s, i) => {
        const [label, cls] = WF_STATUS[s.status] || WF_STATUS.pending;
        const models = st.modelsOf(s.pid).slice();
        const sel = s.model || st.getModel(s.pid);
        if (sel && !models.some((m) => m[0] === sel)) models.unshift([sel, sel, 'text']);
        const block = s.result ? extractCode(s.result) : null;
        return (
          <div key={s.id} className={`rounded-lg border p-2.5 ${s.status === 'run' ? 'border-amber-500/50 bg-amber-500/5' : s.status === 'done' ? 'border-emerald-600/40 bg-emerald-500/5' : s.status === 'error' ? 'border-rose-700/50 bg-rose-500/5' : 'border-zinc-800 bg-zinc-900/50'}`}>
            <div className="flex items-center gap-1.5 mb-2 flex-wrap">
              <strong className="flex-1 text-[12px] text-zinc-200">{i + 1}. lépés</strong>
              <span className={`text-[10.5px] ${cls}`}>{label}</span>
              <Button
                variant="ghost"
                size="icon"
                className={`size-6 ${s.status === 'error' ? 'text-amber-300 hover:text-amber-200' : 'text-zinc-400 hover:text-emerald-300'}`}
                title={
                  s.status === 'done'
                    ? 'Újragenerálás — csak ez a lépés fut újra, a mostani eredmény cserélődik'
                    : s.status === 'error'
                      ? 'Újrafuttatás hiba után — előbb nyugodtan cserélj modellt vagy szolgáltatót'
                      : 'Csak ez a lépés futtatása egyedileg'
                }
                disabled={wfBusy}
                onClick={() => {
                  if (s.status === 'done' && s.result && !confirm('Újragenerálom ezt a lépést? A mostani eredmény elvész.')) return;
                  st.wfRunStep(s.id);
                }}
              >
                <RotateCw className="size-3.5" />
              </Button>
              <Button variant="ghost" size="icon" className="size-6 text-zinc-400" title="Lépés feljebb" onClick={() => st.wfMoveStep(s.id, -1)}>
                <ChevronUp className="size-3.5" />
              </Button>
              <Button variant="ghost" size="icon" className="size-6 text-zinc-400" title="Lépés lejjebb" onClick={() => st.wfMoveStep(s.id, 1)}>
                <ChevronDown className="size-3.5" />
              </Button>
              <Button variant="ghost" size="icon" className="size-6 text-zinc-400 hover:text-rose-300" title="Lépés törlése" onClick={() => st.wfDelStep(s.id)}>
                <X className="size-3.5" />
              </Button>
            </div>
            <Textarea
              defaultValue={s.prompt}
              onBlur={(e) => st.wfUpdStep(s.id, 'prompt', e.target.value)}
              className="min-h-[56px] text-[11.5px] bg-zinc-950 border-zinc-700"
              placeholder="Mit csináljon a modell ebben a lépésben? (pl. Tervezd meg a játék menetét, még kód nélkül)"
            />
            <div className="flex gap-1.5 mt-1.5">
              <Select value={s.kind || 'text'} onValueChange={(v) => st.wfUpdStep(s.id, 'kind', v)}>
                <SelectTrigger className="h-7 text-[11px] w-[118px] bg-zinc-950 border-zinc-700" title="Lépéstípus: szöveg, kód, képgenerálás vagy hangszintézis">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="text" className="text-[11px]">📝 Szöveg</SelectItem>
                  <SelectItem value="code" className="text-[11px]">💻 Kód</SelectItem>
                  <SelectItem value="image" className="text-[11px]">🖼️ Kép</SelectItem>
                  <SelectItem value="sound" className="text-[11px]">🔊 Hang</SelectItem>
                </SelectContent>
              </Select>
              <Select value={s.pid} onValueChange={(v) => st.wfSetStepProvider(s.id, v)}>
                <SelectTrigger className="h-7 text-[11px] w-[38%] bg-zinc-950 border-zinc-700" title="A lépés szolgáltatója">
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
              <Select value={sel} onValueChange={(v) => st.wfUpdStep(s.id, 'model', v)}>
                <SelectTrigger className="h-7 text-[11px] flex-1 min-w-0 bg-zinc-950 border-zinc-700" title="A lépés modellje">
                  <SelectValue placeholder="(modell)" />
                </SelectTrigger>
                <SelectContent>
                  {models.map(([id, name, task]) => (
                    <SelectItem key={id} value={id} className="text-[11px]">
                      {name}
                      {task ? ` [${task}]` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {s.meta && <div className="text-[10px] text-zinc-500 mt-1">{s.meta}</div>}
            {s.check && s.check.errors.length > 0 && (
              <div className="text-[10.5px] text-amber-300 mt-1">⚠️ Ellenőrzés: {s.check.errors.length} hiba maradt ({s.check.rounds} javítókör után)</div>
            )}
            {s.structured != null && (
              <details className="mt-1">
                <summary className="text-[10.5px] text-emerald-300 cursor-pointer">🧩 Strukturált kimenet (validált JSON)</summary>
                <pre className="p-2 mt-1 bg-zinc-950 border border-zinc-800 rounded text-[10px] font-mono text-zinc-300 max-h-36 overflow-auto whitespace-pre-wrap">{JSON.stringify(s.structured, null, 2)}</pre>
              </details>
            )}
            {s.result && (
              <div className="mt-2">
                <pre className="p-2 bg-zinc-950 border border-zinc-800 rounded text-[10.5px] font-mono text-zinc-300 max-h-44 overflow-auto whitespace-pre-wrap break-words">
                  {s.result.slice(0, 600) + (s.result.length > 600 ? '\n…' : '')}
                </pre>
                <div className="flex gap-2 mt-1.5">
                  <Button
                    size="sm"
                    className="h-6 text-[10.5px] px-2 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-semibold"
                    onClick={() => {
                      // KÓDBLOKK NÉLKÜL nem illesztünk be semmit: a tervező/magyarázó
                      // szöveg NE kerüljön a kódfájlba, hogy az előnézet mindig játék/app maradjon
                      if (!block) {
                        toast.info('Ez a válasz nem tartalmaz kódblokkot (tervező szöveg) — a kód érintetlen maradt', { duration: 6000 });
                        return;
                      }
                      if (st.applyCode(block.code, block.lang)) {
                        toast.success('Kód beillesztve a szerkesztőbe');
                        st.setView('code');
                      }
                    }}
                    title="A válasz utolsó kódblokkjának beillesztése a szerkesztőbe"
                  >
                    ⤵ Kód a szerkesztőbe
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-6 text-[10.5px] px-2 border-zinc-700 text-zinc-300"
                    onClick={() => {
                      const w = window.open('', '_blank');
                      w?.document.write('<pre style="white-space:pre-wrap;font:12px monospace;padding:12px">' + s.result.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c] || c) + '</pre>');
                      w?.document.close();
                    }}
                    title="Teljes eredmény megnyitása új ablakban"
                  >
                    <Eye className="size-3 mr-1" /> Teljes szöveg
                  </Button>
                </div>
              </div>
            )}
            {s.error && (
              <div className="text-[10.5px] text-rose-300 mt-1.5">
                {s.error}
                <span className="block text-zinc-400 mt-0.5">Tipp: cserélj modellt vagy szolgáltatót fent, majd nyomd meg a ↻ gombot — csak ez a lépés fut újra.</span>
              </div>
            )}
          </div>
        );
      })}

      {done.length > 0 && (
        <div className="border-t border-zinc-800 pt-3">
          <strong className="text-[12px] text-zinc-200">Összefűzött eredmény ({done.length}/{steps.length} lépés kész)</strong>
          <div className="flex gap-2 mt-2">
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-[11px] border-zinc-700 text-zinc-300"
              onClick={() => {
                const combined = done.map((s) => `— ${steps.indexOf(s) + 1}. lépés (${s.meta || 'kész'}) —\n\n` + s.result).join('\n\n');
                const w = window.open('', '_blank');
                w?.document.write('<pre style="white-space:pre-wrap;font:12px monospace;padding:12px">' + combined.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c] || c) + '</pre>');
                w?.document.close();
              }}
            >
              <Eye className="size-3.5 mr-1" /> Megtekintés
            </Button>
            <Button
              size="sm"
              className="h-7 text-[11px] bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-semibold"
              onClick={() => {
                const last = done[done.length - 1];
                const b = extractCode(last.result);
                // ha az utolsó lépés nem kódblokkal zárult, az előző kódblokkos lépésből illesztünk be
                const fallback = b ? null : [...done].reverse().find((x) => extractCode(x.result)) || null;
                const cb = b || (fallback ? extractCode(fallback.result) : null);
                if (!cb) {
                  toast.info('Egyik kész lépés sem tartalmaz kódblokkot — a kód érintetlen maradt', { duration: 6000 });
                  return;
                }
                if (st.applyCode(cb.code, cb.lang)) {
                  toast.success('Kód beillesztve a szerkesztőbe');
                  st.setView('code');
                }
              }}
            >
              ⤵ Utolsó kód a szerkesztőbe
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
