'use client';

/* Kódstúdió — élő előnézet
 * iframe-ben futtatja az aktuális projektet (HTML / JS / TS / React / CSS / Python),
 * konzol-naplót vezet, és itt indítható az iteratív hibajavítás (ÚJ).
 * A nem-Python futtatók render közben, levezetéssel készülnek (nincs effect-setState);
 * a Python sandboxolt iframe-ben fut (Pyodide, allow-same-origin nélkül),
 * postMessage-protokollal — a generált kód nem éri el a kulcsokat. */

import { useCallback, useEffect, useRef, useState } from 'react';
import { useStudio } from '@/lib/studio/store';
import { LANGS } from '@/lib/studio/constants';
import { previewDoc, pre, pyRunnerDoc } from '@/lib/studio/preview';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import { useDesktopLayout } from '@/hooks/use-desktop-layout';
import { Button } from '@/components/ui/button';
import { ExternalLink, RefreshCw, Bug, ZoomIn, ZoomOut, Camera } from 'lucide-react';
import { requestScreenshot } from '@/lib/studio/screenshot';
import { toast } from 'sonner';

const ZOOMS = [50, 75, 100, 125, 150];

export default function PreviewPanel({ onReportError }: { onReportError?: (err: string) => void }) {
  const project = useStudio((s) => s.projects.find((p) => p.id === s.activeId));
  const previewNonce = useStudio((s) => s.previewNonce);
  const logs = useStudio((s) => s.logs);
  const addLog = useStudio((s) => s.addLog);
  const clearLogs = useStudio((s) => s.clearLogs);
  const [pyBusy, setPyBusy] = useState(false);
  const [pyFrameKey, setPyFrameKey] = useState(0);
  const pyReadyRef = useRef(false);
  const pyBusyRef = useRef(false);
  const pyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [zoom, setZoom] = useState<number>(() => {
    // mentett nagyítás betöltése render közben (nincs effect-setState)
    if (typeof window === 'undefined') return 100;
    const saved = Number(localStorage.getItem('ks-zoom') || '100');
    return ZOOMS.includes(saved) ? saved : 100;
  });
  // Függőleges kijelzőn a konzol az előnézet ALATT sorakozik, nem mellette
  const desktopLayout = useDesktopLayout();

  const stepZoom = (dir: 1 | -1) => {
    const i = ZOOMS.indexOf(zoom);
    const next = ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, (i === -1 ? 2 : i) + dir))];
    setZoom(next);
    localStorage.setItem('ks-zoom', String(next));
  };

  const main = project ? project.files.find((f) => f.id === project.activeFileId) || project.files[0] : undefined;
  const runner = main ? LANGS[main.lang].runner : null;

  // Python futtatás küldése a sandboxolt iframe-nek, időkorláttal:
  // végtelen ciklusnál az iframe újratöltődik, a stúdió nem fagy le.
  const sendPy = useCallback(() => {
    const st = useStudio.getState();
    const p = st.projects.find((x) => x.id === st.activeId);
    const m = p ? p.files.find((f) => f.id === p.activeFileId) || p.files[0] : undefined;
    if (!m || LANGS[m.lang].runner !== 'py') return;
    const win = frameRef.current?.contentWindow;
    if (!win) return;
    pyBusyRef.current = true;
    setPyBusy(true);
    if (pyTimerRef.current) clearTimeout(pyTimerRef.current);
    pyTimerRef.current = setTimeout(() => {
      pyBusyRef.current = false;
      pyReadyRef.current = false;
      setPyBusy(false);
      addLog('error', 'Python időkorlát (45 mp) — a futás megszakítva, a futtató újraindul. Valószínűleg végtelen ciklus.');
      setPyFrameKey((k) => k + 1);
    }, 45000);
    win.postMessage({ ks: 'py-run', code: m.code }, '*');
  }, [addLog]);

  // napló és Python-protokoll fogadása az iframe-ből — FORRÁS-ELLENŐRZÉSSEL:
  // csak a saját előnézeti iframe-ünktől fogadunk üzenetet, így idegen/korábbi
  // ablak (pl. „Megnyitás új ablakban” példány) nem szennyezheti a konzolt.
  useEffect(() => {
    const h = (e: MessageEvent) => {
      if (e.source !== frameRef.current?.contentWindow) return;
      const d = e.data as { ks?: string; t?: string; a?: string[] };
      if (!d) return;
      if (d.ks === 'log') {
        addLog(d.t || 'log', (d.a || []).join(' '));
      } else if (d.ks === 'py-ready') {
        pyReadyRef.current = true;
        sendPy();
      } else if (d.ks === 'py-done') {
        pyBusyRef.current = false;
        setPyBusy(false);
        if (pyTimerRef.current) clearTimeout(pyTimerRef.current);
      }
    };
    window.addEventListener('message', h);
    return () => window.removeEventListener('message', h);
  }, [addLog, sendPy]);

  // nem-Python dokumentum levezetése render közben (gépelésre élő frissülés)
  const doc = project && main && runner !== 'py' ? previewDoc(project) || pre(main.code, 'Ez a nyelv böngészőben nem futtatható. A szerkesztés és a mentés működik.') : null;

  // Python: frissítéskor (nonce) futtatás; ha az előző futás még tart
  // (valószínűleg beragadt), az iframe újratöltése szakítja meg.
  useEffect(() => {
    const st = useStudio.getState();
    const p = st.projects.find((x) => x.id === st.activeId);
    const m = p ? p.files.find((f) => f.id === p.activeFileId) || p.files[0] : undefined;
    if (!p || !m || LANGS[m.lang].runner !== 'py') return;
    if (pyBusyRef.current) {
      pyBusyRef.current = false;
      pyReadyRef.current = false;
      // Az iframe (külső rendszer) szinkronizálása a nonce-hoz: beragadt
      // futás megszakítása újratöltéssel — szándékos effect-állapotváltás.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPyBusy(false);
      if (pyTimerRef.current) clearTimeout(pyTimerRef.current);
      setPyFrameKey((k) => k + 1); // újratöltés után py-ready → automatikus futtatás
    } else if (pyReadyRef.current) {
      sendPy();
    }
    // ha még nem ready, a py-ready üzenet indítja a futtatást
  }, [previewNonce, sendPy]);

  const captureShot = async () => {
    const shot = await requestScreenshot(frameRef.current?.contentWindow, { timeoutMs: 2000 });
    if (shot.ok) {
      useStudio.getState().setLastScreenshot(shot.dataUrl, 'kézi képernyőkép');
      toast.success('Képernyőkép mentve — a kritikus/tesztelő lépés látó modellje megkapja');
    } else {
      toast.error('Képernyőkép nem sikerült: ' + shot.error + ' (canvas-alapú játéknál működik)', { duration: 8000 });
    }
  };

  const openNewWindow = () => {
    if (!doc) {
      if (main) alert('Ez a nyelv nem nyitható új ablakban (Python: csak a sandboxolt előnézetben fut)');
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
        {/* Előnézet nagyítás */}
        <div className="flex items-center rounded border border-zinc-700 bg-zinc-950" title="Előnézet méretezése">
          <button
            className="px-1 py-1 text-zinc-400 hover:text-emerald-300 disabled:opacity-30"
            title="Kicsinyítés"
            aria-label="Előnézet kicsinyítése"
            disabled={zoom <= ZOOMS[0]}
            onClick={() => stepZoom(-1)}
          >
            <ZoomOut className="size-3.5" />
          </button>
          <button
            className="w-9 text-center text-[10px] text-zinc-300 hover:text-emerald-300"
            title="Visszaállítás 100%-ra"
            onClick={() => {
              setZoom(100);
              localStorage.setItem('ks-zoom', '100');
            }}
          >
            {zoom}%
          </button>
          <button
            className="px-1 py-1 text-zinc-400 hover:text-emerald-300 disabled:opacity-30"
            title="Nagyítás"
            aria-label="Előnézet nagyítása"
            disabled={zoom >= ZOOMS[ZOOMS.length - 1]}
            onClick={() => stepZoom(1)}
          >
            <ZoomIn className="size-3.5" />
          </button>
        </div>
        <Button variant="ghost" size="icon" className="size-6 text-zinc-400" title="Előnézet frissítése" onClick={() => useStudio.getState().refreshPreview()}>
          <RefreshCw className="size-3.5" />
        </Button>
        {project?.lastScreenshot && (
          <img src={project.lastScreenshot.dataUrl} alt="Utolsó képernyőkép" title={'Utolsó képernyőkép: ' + new Date(project.lastScreenshot.at).toLocaleTimeString('hu-HU')} className="h-6 w-10 object-cover rounded border border-zinc-700" />
        )}
        <Button variant="ghost" size="icon" className="size-6 text-zinc-400" title="Képernyőkép az előnézetből (canvas) — kritikus lépéshez csatolódik" onClick={captureShot}>
          <Camera className="size-3.5" />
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

      <ResizablePanelGroup
        key={desktopLayout ? 'h' : 'v'}
        direction={desktopLayout ? 'horizontal' : 'vertical'}
        autoSaveId={desktopLayout ? 'ks-console-h' : 'ks-console-v'}
        className="flex-1 min-h-0"
      >
        <ResizablePanel id="ks-frame" order={1} defaultSize={desktopLayout ? 78 : 60} minSize={30}>
          <div className="h-full min-w-0 relative bg-zinc-800 overflow-hidden">
            {/* nagyítás: a skálázott belső doboz pontosan kitölti a látható területet */}
            <div className="absolute inset-0 overflow-hidden bg-white">
              <div
                className="absolute top-0 left-1/2 bg-white"
                style={{
                  width: `${10000 / zoom}%`,
                  height: `${10000 / zoom}%`,
                  transform: `translateX(-50%) scale(${zoom / 100})`,
                  transformOrigin: 'top center',
                }}
              >
                <iframe
                  key={runner === 'py' ? 'py-' + pyFrameKey : 'doc'}
                  ref={frameRef}
                  title="Előnézet"
                  srcDoc={runner === 'py' ? pyRunnerDoc() : doc || ''}
                  sandbox="allow-scripts allow-modals allow-forms allow-popups"
                  className="w-full h-full bg-white border-0"
                />
              </div>
            </div>
            {runner === 'py' && pyBusy && (
              <div className="absolute top-2 right-2 rounded bg-zinc-950/90 px-2 py-1 text-[11px] text-amber-300 animate-pulse pointer-events-none">
                Python fut…
              </div>
            )}
          </div>
        </ResizablePanel>
        <ResizableHandle
          className={
            desktopLayout
              ? 'w-1 bg-zinc-800 hover:bg-emerald-500/70 active:bg-emerald-400/80 transition-colors'
              : '!h-1 bg-zinc-800 hover:bg-emerald-500/70 active:bg-emerald-400/80 transition-colors'
          }
        />
        <ResizablePanel
          id="ks-console"
          order={2}
          defaultSize={desktopLayout ? 22 : 40}
          minSize={12}
          maxSize={70}
          className={`${desktopLayout ? 'border-l' : 'border-t'} border-zinc-800 bg-zinc-950`}
        >
          <div className="h-full flex flex-col min-h-0">
            <div className="flex items-center justify-between px-2 h-7 border-b border-zinc-800 shrink-0">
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
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
