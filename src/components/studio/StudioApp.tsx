'use client';

/* Kódstúdió — fő alkalmazás-héj
 * Nézetek: Projektek | Studio | Kód | Előnézet | AI (mint az eredetiben).
 * Asztalon három sáv, mobilon alsó fülváltó. Itt él a ZIP-export, a
 * munkamenet-mentés, a beállítások és az iteratív hibajavítás (ÚJ) is. */

import { useEffect, useState } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { useStudio } from '@/lib/studio/store';
import { useDesktopLayout } from '@/hooks/use-desktop-layout';
import ProjectsView from './ProjectsView';
import CodeEditor from './CodeEditor';
import PreviewPanel from './PreviewPanel';
import AiPanel from './AiPanel';
import StudioPanel from './StudioPanel';
import SettingsDialog from './SettingsDialog';
import IntegrationsDialog from './IntegrationsDialog';
import { exportZip, exportExeKit } from '@/lib/studio/exporters';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Bug, Download, FolderOpen, MessageCircle, PackageOpen, Plug, Settings, X, Zap } from 'lucide-react';
import { toast } from 'sonner';

const VIEWS: { key: 'projects' | 'studio' | 'code' | 'preview' | 'ai'; label: string }[] = [
  { key: 'projects', label: 'Projektek' },
  { key: 'studio', label: '🎨 Studio' },
  { key: 'code', label: 'Kód' },
  { key: 'preview', label: 'Előnézet' },
  { key: 'ai', label: 'AI' },
];

export default function StudioApp() {
  const ready = useStudio((s) => s.ready);
  const view = useStudio((s) => s.view);
  const setView = useStudio((s) => s.setView);
  const init = useStudio((s) => s.init);
  const project = useStudio((s) => s.projects.find((p) => p.id === s.activeId));
  const projects = useStudio((s) => s.projects);
  const renameProject = useStudio((s) => s.renameProject);
  const errorFix = useStudio((s) => s.errorFix);
  const busy = useStudio((s) => s.busy);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [intOpen, setIntOpen] = useState(false);
  const [errOpen, setErrOpen] = useState(false);
  const [errText, setErrText] = useState('');
  // Mobil: lebegő chatgomb + fölé nyíló chatablak, hogy kódolás közben is
  // kéznél legyen az AI — mint asztalon, ahol a jobb sáv mindig látszik.
  const [chatOpen, setChatOpen] = useState(false);

  // Asztali háromsáv csak nagy ÉS fektetett kijelzőn; minden függőleges
  // kijelzőn (telefon, tablet, keskeny ablak) a rendezett mobilnézet él.
  // Fontos: FELTÉTELESEN renderelünk, nem CSS-sel rejtünk — a
  // react-resizable-panels inline display:flex stílust tesz a csoportra,
  // azt CSS-sel nem lehet elrejteni.
  const desktopLayout = useDesktopLayout();

  useEffect(() => {
    init();
  }, [init]);

  if (!ready) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-300 flex items-center justify-center">
        <div className="text-sm text-zinc-500 animate-pulse">Kódstúdió betöltése…</div>
      </div>
    );
  }

  const showLeft = (view === 'code' || view === 'studio');
  const showRight = (view === 'code' || view === 'studio' || view === 'preview' || view === 'ai');
  const centerMode = view; // 'projects' | 'code' | 'preview' | 'ai' | 'studio'

  return (
    <div className="h-screen flex flex-col bg-zinc-950 text-zinc-200 overflow-hidden">
      {/* Fejléc */}
      <header className="h-11 shrink-0 border-b border-zinc-800 bg-zinc-900/70 flex items-center gap-2 px-3">
        <div className="flex items-center gap-1.5 font-bold text-[13px] text-emerald-400 shrink-0">
          <Zap className="size-4" /><span className="hidden sm:inline">KÓDSTÚDIÓ</span>
        </div>
        <input
          value={project?.name || ''}
          onChange={(e) => project && renameProject(project.id, e.target.value)}
          className="w-20 sm:w-40 md:w-56 h-7 text-[12px] bg-zinc-900 border border-zinc-700 rounded px-2 text-zinc-200 min-w-0"
          aria-label="Projekt neve"
          title="Projekt neve"
        />
        <div className="flex-1" />
        {desktopLayout && (
          <div className="flex items-center gap-1">
          {VIEWS.map((v) => (
            <Button
              key={v.key}
              size="sm"
              variant={view === v.key ? 'default' : 'ghost'}
              className={`h-7 text-[11.5px] px-2.5 ${view === v.key ? 'bg-emerald-500 text-emerald-950 hover:bg-emerald-400 font-semibold' : 'text-zinc-400 hover:text-zinc-100'}`}
              onClick={() => setView(v.key)}
            >
              {v.label}
            </Button>
          ))}
          </div>
        )}
        <div className="flex-1" />
        {project && (
          <>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 text-[11.5px] px-2 text-zinc-400 hover:text-emerald-300"
              title="Aktuális projekt letöltése ZIP-ben"
              onClick={() => exportZip(project)}
            >
              <Download className="size-3.5" /><span className="hidden sm:inline ml-1">ZIP</span>
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 text-[11.5px] px-2 text-zinc-400 hover:text-amber-300"
              title="EXE telepítő-készlet: kicsomagolva a build.bat elkészíti a Windows telepítőt (Node.js kell egy alkalommal)"
              onClick={() => {
                exportExeKit(project);
                toast.success('EXE telepítő-készlet letöltve — a ZIP-ben futtasd a build.bat-ot', {
                  description: 'A böngésző nem tud közvetlenül .exe-t fordítani: a készletben egy parancsos build van (npm run dist), a kész installer a dist mappában jelenik meg. A ZIP-ben az app már most is fut (index.html).',
                  duration: 9000,
                });
              }}
            >
              <PackageOpen className="size-3.5" /><span className="hidden sm:inline ml-1">EXE</span>
            </Button>
          </>
        )}
        <Button
          size="sm"
          variant="ghost"
          className="h-7 text-[11.5px] px-2 text-zinc-400 hover:text-amber-300"
          title="Iteratív hibajavítás: illeszd be a hibát, az AI megjavítja"
          onClick={() => setErrOpen(true)}
        >
          <Bug className="size-3.5" /><span className="hidden sm:inline ml-1">Hibajavítás</span>
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="h-7 text-[11.5px] px-2 text-zinc-400 hover:text-emerald-300"
          title="Integrációk: GitHub szinkron és játékplatformok (Unity, Roblox, GameMaker, Steam…)"
          onClick={() => setIntOpen(true)}
        >
          <Plug className="size-3.5" /><span className="hidden md:inline ml-1">Integrációk</span>
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="h-7 text-[11.5px] px-2 text-zinc-400 hover:text-zinc-100"
          title="Beállítások (API-kulcsok, adatok)"
          onClick={() => setSettingsOpen(true)}
        >
          <Settings className="size-3.5" />
        </Button>
      </header>

      {/* Testület — nagy, fektetett kijelzőn három, HÚZHATÓ osztóval átméretezhető sáv
          (méretek nézetenként elmentődve); függőleges kijelzőn lejjebb valódi,
          egymás felett rendezett mobilnézet. */}
      <main className="flex-1 min-h-0">
        {/* Asztal: átméretezhető ablakok — csak lg (≥1024px) ÉS fektetett tájolásban */}
        {desktopLayout && (
        <ResizablePanelGroup
          key={view}
          direction="horizontal"
          autoSaveId={`ks-main-${view}`}
          className="h-full"
        >
          {showLeft && (
            <>
              <ResizablePanel id="ks-left" order={1} defaultSize={20} minSize={12} maxSize={42} className="border-r border-zinc-800">
                <StudioPanel />
              </ResizablePanel>
              <ResizableHandle className="w-1 bg-zinc-800 hover:bg-emerald-500/70 active:bg-emerald-400/80 transition-colors" />
            </>
          )}
          <ResizablePanel
            id="ks-center"
            order={2}
            minSize={28}
            defaultSize={showLeft ? (showRight ? 55 : 80) : showRight ? 72 : 100}
          >
            <div className="h-full min-w-0 min-h-0 flex flex-col">
              {centerMode === 'projects' && <ProjectsView />}
              {centerMode === 'studio' && (
                <div className="flex-1 min-h-0 flex items-center justify-center text-zinc-600 text-sm">
                  A Studio eszközök bal oldalon, az AI jobb oldalon érhető el.
                </div>
              )}
              {centerMode === 'code' && (
                <ResizablePanelGroup direction="vertical" autoSaveId="ks-code-split" className="flex-1 min-h-0">
                  <ResizablePanel id="ks-editor" order={1} defaultSize={55} minSize={15}>
                    <div className="h-full min-h-0">
                      <CodeEditor />
                    </div>
                  </ResizablePanel>
                  <ResizableHandle className="!h-1 bg-zinc-800 hover:bg-emerald-500/70 active:bg-emerald-400/80 transition-colors" />
                  <ResizablePanel id="ks-preview" order={2} defaultSize={45} minSize={15}>
                    <div className="h-full min-h-0">
                      <PreviewPanel
                        onReportError={(err) => {
                          setErrText(err);
                          setErrOpen(true);
                        }}
                      />
                    </div>
                  </ResizablePanel>
                </ResizablePanelGroup>
              )}
              {centerMode === 'preview' && (
                <div className="flex-1 min-h-0">
                  <PreviewPanel
                    onReportError={(err) => {
                      setErrText(err);
                      setErrOpen(true);
                    }}
                  />
                </div>
              )}
              {centerMode === 'ai' && (
                <div className="flex-1 min-h-0">
                  <CodeEditor />
                </div>
              )}
            </div>
          </ResizablePanel>
          {showRight && (
            <>
              <ResizableHandle className="w-1 bg-zinc-800 hover:bg-emerald-500/70 active:bg-emerald-400/80 transition-colors" />
              <ResizablePanel id="ks-right" order={3} defaultSize={showLeft ? 25 : 28} minSize={14} maxSize={48} className="border-l border-zinc-800">
                <AiPanel />
              </ResizablePanel>
            </>
          )}
        </ResizablePanelGroup>
        )}

        {/* Függőleges / keskeny kijelző: nézetenként EGY teljes szélességű panel,
            egymás FELETT rendezve — semmi keskeny sáv, semmi fedőréteg. */}
        {!desktopLayout && (
        <div className="h-full min-h-0 flex flex-col">
          {centerMode === 'projects' && (
            <div className="flex-1 min-h-0">
              <ProjectsView />
            </div>
          )}
          {centerMode === 'studio' && (
            <div className="flex-1 min-h-0">
              <StudioPanel />
            </div>
          )}
          {centerMode === 'code' && (
            <div className="flex-1 min-h-0 grid grid-rows-[11fr_9fr]">
              <div className="min-h-0 border-b border-zinc-800">
                <CodeEditor />
              </div>
              <div className="min-h-0">
                <PreviewPanel
                  onReportError={(err) => {
                    setErrText(err);
                    setErrOpen(true);
                  }}
                />
              </div>
            </div>
          )}
          {centerMode === 'preview' && (
            <div className="flex-1 min-h-0">
              <PreviewPanel
                onReportError={(err) => {
                  setErrText(err);
                  setErrOpen(true);
                }}
              />
            </div>
          )}
          {centerMode === 'ai' && (
            <div className="flex-1 min-h-0">
              <AiPanel />
            </div>
          )}
        </div>
        )}

        {/* Lebegő AI-chat gomb — minden nézetből egy koppintásra elérhető */}
        {!desktopLayout && view !== 'ai' && !chatOpen && (
          <button
            onClick={() => setChatOpen(true)}
            className="fixed bottom-14 right-3 z-30 flex items-center gap-1.5 h-10 px-4 rounded-full bg-emerald-500 text-emerald-950 font-semibold text-xs shadow-lg shadow-emerald-900/60 active:scale-95 transition"
            aria-label="AI chat megnyitása"
          >
            <MessageCircle className="size-4" /> AI chat
          </button>
        )}

        {/* Chatablak — bármelyik nézet fölé kinyílik, bezárható */}
        {!desktopLayout && chatOpen && view !== 'ai' && (
          <div className="fixed inset-x-0 top-11 bottom-10 z-40 bg-zinc-950 border-t border-emerald-500/40 shadow-2xl flex flex-col">
            <div className="h-8 shrink-0 flex items-center justify-between px-3 border-b border-zinc-800 bg-zinc-900/80">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400 tracking-wide">
                <MessageCircle className="size-3.5" /> AI CHAT
              </div>
              <button
                onClick={() => setChatOpen(false)}
                className="text-zinc-400 hover:text-zinc-100 p-1"
                aria-label="Chat bezárása"
                title="Chat bezárása"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <AiPanel />
            </div>
          </div>
        )}
      </main>

      {/* Mobil fülváltó — csak függőleges / keskeny kijelzőn */}
      {!desktopLayout && (
      <nav className="h-10 shrink-0 border-t border-zinc-800 bg-zinc-900/90 grid grid-cols-5">
        {VIEWS.map((v) => (
          <button
            key={v.key}
            onClick={() => setView(v.key)}
            className={`text-[10.5px] ${view === v.key ? 'text-emerald-400 font-semibold bg-zinc-800/60' : 'text-zinc-400'}`}
          >
            {v.key === 'projects' ? `Projektek${projects.length > 1 ? ` (${projects.length})` : ''}` : v.label}
          </button>
        ))}
      </nav>
      )}

      {/* Beállítások */}
      {settingsOpen && <SettingsDialog onClose={() => setSettingsOpen(false)} />}

      {/* Integrációk: GitHub + játékplatformok */}
      {intOpen && <IntegrationsDialog onClose={() => setIntOpen(false)} />}

      {/* Iteratív hibajavítás (ÚJ) */}
      <Dialog open={errOpen} onOpenChange={setErrOpen}>
        <DialogContent className="bg-zinc-950 border-zinc-800 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-zinc-100 flex items-center gap-2">
              <Bug className="size-4 text-amber-400" /> Iteratív hibajavítás
            </DialogTitle>
            <DialogDescription className="text-zinc-400 text-[12px]">
              Illeszd be a hibaüzenetet (vagy hagyd az előnézet konzoljából előtöltöttet), és az AI megjavítja a kódot.
              Ezt ismételheted, amíg minden hiba el nem tűnik — „futtattam, javítgass” munkamód.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={errText}
            onChange={(e) => setErrText(e.target.value)}
            placeholder="Pl. Uncaught TypeError: Cannot read properties of undefined (reading 'map')"
            className="min-h-32 font-mono text-[11.5px] bg-zinc-900 border-zinc-700"
          />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" className="border-zinc-700 text-zinc-300" onClick={() => setErrOpen(false)}>
              Mégse
            </Button>
            <Button
              size="sm"
              className="bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-semibold"
              disabled={!errText.trim() || busy}
              onClick={async () => {
                setErrOpen(false);
                setView('ai');
                await errorFix(errText.trim());
                setErrText('');
              }}
            >
              Javítás elküldése az AI-nak
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Toaster theme="dark" position="bottom-right" richColors />
    </div>
  );
}
