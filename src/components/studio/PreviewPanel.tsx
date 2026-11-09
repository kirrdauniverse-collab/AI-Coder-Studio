'use client';

/* Kódstúdió — élő előnézet
 * iframe-ben futtatja az aktuális projektet (HTML / JS / TS / React / CSS / Python),
 * konzol-naplót vezet, és itt indítható az iteratív hibajavítás (ÚJ).
 * A nem-Python futtatók render közben, levezetéssel készülnek (nincs effect-setState);
 * a Python Pyodide-ban fut, az eredmény Promise-visszahívásból érkezik. */

import { useEffect, useRef, useState } from 'react';
import { useStudio } from '@/lib/studio/store';
import { LANGS } from '@/lib/studio/constants';
import { previewDoc, pre, runPy } from '@/lib/studio/preview';
import { Button } from '@/components/ui/button';
import { ExternalLink, RefreshCw, Bug } from 'lucide-react';

export default function PreviewPanel({ onReportError }: { onReportError?: (err: string) => void }) {
  const project = useStudio((s) => s.projects.find((p) => p.id === s.activeId));
  const previewNonce = useStudio((s) => s.previewNonce);
  const logs = useStudio((s) => s.logs);
  const addLog = useStudio((s) => s.addLog);
  const clearLogs = useStudio((s) => s.clearLogs);
  const [pyResult, setPyResult] = useState<{ nonce: number; text: string } | null>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);

  const main = project ? project.files.find((f) => f.id === project.activeFileId) || project.files[0] : undefined;
  const runner = main ? LANGS[main.lang].runner : null;

  // napló fogadása az iframe-ből
  useEffect(() => {
    const h = (e: MessageEvent) => {
      const d = e.data as { ks?: string; t?: string; a?: string[] };
      if (!d || d.ks !== 'log') return;
      addLog(d.t || 'log', (d.a || []).join(' '));
    };
    window.addEventListener('message', h);
    return () => window.removeEventListener('message', h);
  }, [addLog]);

  // nem-Python dokumentum levezetése render közben (gépelésre élő frissülés)
  const doc = project && main && runner !== 'py' ? previewDoc(project) || pre(main.code, 'Ez a nyelv böngészőben nem futtatható. A szerkesztés és a mentés működik.') : null;

  // Python futtatás: az állapotváltások a Promise-visszahívásokban történnek
  useEffect(() => {
    const st = useStudio.getState();
    const p = st.projects.find((x) => x.id === st.activeId);
    const m = p ? p.files.find((f) => f.id === p.activeFileId) || p.files[0] : undefined;
    if (!p || !m || LANGS[m.lang].runner !== 'py') return;
    const nonce = st.previewNonce;
    let cancelled = false;
    runPy(m.code)
      .then((out) => {
        if (!cancelled) setPyResult({ nonce, text: out || '(nincs kimenet)' });
      })
      .catch((e: unknown) => {
        const msg = e instanceof Error ? e.message : String(e);
        if (!cancelled) setPyResult({ nonce, text: 'Hiba: ' + msg });
        addLog('error', 'Python futtatási hiba: ' + msg);
      });
    return () => {
      cancelled = true;
    };
  }, [previewNonce, addLog]);

  const pyBusy = runner === 'py' && (!pyResult || pyResult.nonce !== previewNonce);
  const pyText = pyResult && pyResult.nonce === previewNonce ? pyResult.text : null;

  const openNewWindow = () => {
    if (!doc) {
      if (main) alert('Ez a nyelv nem nyitható új ablakban (Python: csak az előnézetben fut)');
      return;
    }
    const blob = new Blob([doc], { type: 'text/html' });
    window.open(URL.createObjectURL(blob), '_blank');
  };

  // hiba kigyűjtése a naplóból a hibajavításhoz
  const lastError = [...logs].reverse().find((l) => l.t === 'error');

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex items-center gap-2 px-3 h-9 border-b border-zinc-800 bg-zinc-900/80">
        <span className="text-xs font-semibold text-zinc-300">Előnézet</span>
        <span className="text-[10px] text-zinc-500">{main ? LANGS[main.lang].name : ''}</span>
        <div className="flex-1" />
        {pyBusy && <span className="text-[10px] text-amber-400 animate-pulse">Python fut…</span>}
        <Button variant="ghost" size="icon" className="size-6 text-zinc-400" title="Előnézet frissítése" onClick={() => useStudio.getState().refreshPreview()}>
          <RefreshCw className="size-3.5" />
        </Button>
        <Button variant="ghost" size="icon" className="size-6 text-zinc-400" title="Megnyitás új ablakban" onClick={openNewWindow}>
          <ExternalLink className="size-3.5" />
        </Button>
        {onReportError && (
          <Button
            size="sm"
            variant="outline"
            className="h-6 text-[11px] px-2 border-amber-600/60 text-amber-300 hover:bg-amber-500/10"
            disabled={!lastError}
            title="Iteratív hibajavítás: a hibát elküldi az AI-nak, ami megjavítja a kódot"
            onClick={() => lastError && onReportError(lastError.a)}
          >
            <Bug className="size-3 mr-1" /> Hiba javítása
          </Button>
        )}
      </div>

      <div className="flex-1 min-h-0 flex">
        <div className="flex-1 min-w-0 relative bg-white">
          <iframe
            ref={frameRef}
            title="Előnézet"
            srcDoc={runner === 'py' ? pyText ? pre(pyText) : '' : doc || ''}
            sandbox="allow-scripts allow-modals allow-forms allow-popups"
            className="absolute inset-0 w-full h-full bg-white border-0"
          />
          {pyBusy && (
            <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/90 text-[12px] text-zinc-400 animate-pulse">
              Python betöltése és futtatása…
            </div>
          )}
        </div>
        <div className="w-56 lg:w-64 border-l border-zinc-800 bg-zinc-950 flex flex-col shrink-0">
          <div className="flex items-center justify-between px-2 h-7 border-b border-zinc-800">
            <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wide">Konzol</span>
            <button className="text-[10px] text-zinc-500 hover:text-zinc-300" onClick={clearLogs}>
              törlés
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-1.5 font-mono text-[10.5px] leading-relaxed">
            {logs.length === 0 && <div className="text-zinc-600">(nincs kimenet)</div>}
            {logs.map((l) => (
              <div
                key={l.id}
                className={
                  l.t === 'error'
                    ? 'text-rose-300 whitespace-pre-wrap break-words'
                    : l.t === 'warn'
                      ? 'text-amber-300 whitespace-pre-wrap break-words'
                      : 'text-zinc-300 whitespace-pre-wrap break-words'
                }
              >
                {l.t === 'error' ? '✖ ' : l.t === 'warn' ? '▲ ' : '› '}
                {l.a}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
