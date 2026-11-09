'use client';

/* Kódstúdió — fő alkalmazás-héj
 * Nézetek: Projektek | Studio | Kód | Előnézet | AI (mint az eredetiben).
 * Asztalon három sáv, mobilon alsó fülváltó. Itt él a ZIP-export, a
 * munkamenet-mentés, a beállítások és az iteratív hibajavítás (ÚJ) is. */

import { useEffect, useState } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { useStudio } from '@/lib/studio/store';
import ProjectsView from './ProjectsView';
import CodeEditor from './CodeEditor';
import PreviewPanel from './PreviewPanel';
import AiPanel from './AiPanel';
import StudioPanel from './StudioPanel';
import SettingsDialog from './SettingsDialog';
import { exportZip } from '@/lib/studio/exporters';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Bug, Download, FolderOpen, Settings, Zap } from 'lucide-react';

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
  const renameProject = useStudio((s) => s.renameProject);
  const errorFix = useStudio((s) => s.errorFix);
  const busy = useStudio((s) => s.busy);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [errOpen, setErrOpen] = useState(false);
  const [errText, setErrText] = useState('');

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
        <div className="flex items-center gap-1.5 font-bold text-[13px] text-emerald-400">
          <Zap className="size-4" /> KÓDSTÚDIÓ
        </div>
        <input
          value={project?.name || ''}
          onChange={(e) => project && renameProject(project.id, e.target.value)}
          className="w-40 md:w-56 h-7 text-[12px] bg-zinc-900 border border-zinc-700 rounded px-2 text-zinc-200"
          aria-label="Projekt neve"
          title="Projekt neve"
        />
        <div className="flex-1" />
        <div className="hidden md:flex items-center gap-1">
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
        <div className="flex-1" />
        {project && (
          <Button
            size="sm"
            variant="ghost"
            className="h-7 text-[11.5px] px-2 text-zinc-400 hover:text-emerald-300"
            title="Aktuális projekt letöltése ZIP-ben"
            onClick={() => exportZip(project)}
          >
            <Download className="size-3.5 mr-1" /> ZIP
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          className="h-7 text-[11.5px] px-2 text-zinc-400 hover:text-amber-300"
          title="Iteratív hibajavítás: illeszd be a hibát, az AI megjavítja"
          onClick={() => setErrOpen(true)}
        >
          <Bug className="size-3.5 mr-1" /> Hibajavítás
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

      {/* Testület — három sáv asztalon */}
      <main className="flex-1 min-h-0 flex">
        {showLeft && (
          <aside className="hidden md:flex w-[320px] xl:w-[350px] shrink-0 border-r border-zinc-800">
            <StudioPanel />
          </aside>
        )}

        <section className="flex-1 min-w-0 min-h-0 flex flex-col">
          {centerMode === 'projects' && <ProjectsView />}
          {centerMode === 'studio' && (
            <div className="md:hidden flex-1 min-h-0">
              <StudioPanel />
            </div>
          )}
          {centerMode === 'code' && (
            <div className="flex-1 min-h-0 grid grid-rows-2">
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
              <CodeEditor />
            </div>
          )}
        </section>

        {showRight && (
          <aside className={`border-l border-zinc-800 shrink-0 ${view === 'ai' || view === 'studio' || view === 'preview' ? 'fixed md:static inset-x-0 bottom-10 top-11 md:inset-auto md:w-[380px] xl:w-[420px] z-20' : 'hidden md:block md:w-[380px] xl:w-[420px]'}`}>
            <AiPanel />
          </aside>
        )}
      </main>

      {/* Mobil fülváltó */}
      <nav className="md:hidden h-10 shrink-0 border-t border-zinc-800 bg-zinc-900/90 grid grid-cols-5">
        {VIEWS.map((v) => (
          <button
            key={v.key}
            onClick={() => setView(v.key)}
            className={`text-[10.5px] ${view === v.key ? 'text-emerald-400 font-semibold bg-zinc-800/60' : 'text-zinc-400'}`}
          >
            {v.label}
          </button>
        ))}
      </nav>

      {/* Beállítások */}
      {settingsOpen && <SettingsDialog onClose={() => setSettingsOpen(false)} />}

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
