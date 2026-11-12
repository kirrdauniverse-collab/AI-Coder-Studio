'use client';

/* Kódstúdió — Projektek nézet
 * Új projekt létrehozása (név + nyelv), váltás, átnevezés, törlés,
 * ZIP/EXE-export. A sablonok ÉS a saját projektek EGYSÉGES KIS CSEMPÉN
 * jelennek meg: sorok száma, nyelv, ZIP + „projektbe" ikonok. */

import { useRef, useState } from 'react';
import { useStudio } from '@/lib/studio/store';
import { LANGS } from '@/lib/studio/constants';
import { GAME_TEMPLATES } from '@/lib/studio/game-templates';
import type { LangKey, Project } from '@/lib/studio/types';
import { exportZip, exportExeKit } from '@/lib/studio/exporters';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import {
  FilePlus2,
  Trash2,
  Pencil,
  Download,
  PackageOpen,
  FolderOpen,
  Search,
  Gamepad2,
  History,
  Upload,
  Camera,
} from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

// Csempékre írt össz-sor: minden fájl sorainak összege
function totalLines(p: Project): number {
  return p.files.reduce((n, f) => n + (f.code ? f.code.split('\n').length : 0), 0);
}

export default function ProjectsView() {
  const projects = useStudio((s) => s.projects);
  const activeId = useStudio((s) => s.activeId);
  const newProject = useStudio((s) => s.newProject);
  const deleteProject = useStudio((s) => s.deleteProject);
  const renameProject = useStudio((s) => s.renameProject);
  const switchTo = useStudio((s) => s.switchTo);
  const snapProject = useStudio((s) => s.snapProject);
  const restoreSnapshot = useStudio((s) => s.restoreSnapshot);
  const importZipFile = useStudio((s) => s.importZipFile);

  const [name, setName] = useState('');
  const [lang, setLang] = useState<LangKey>('html');
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState('');
  const [tQuery, setTQuery] = useState('');
  const [tKind, setTKind] = useState<'mind' | 'jatek' | 'app'>('mind');
  const newFromTemplate = useStudio((s) => s.newFromTemplate);
  // pillanatkép-előzmények ablak: melyik projekthez nyitva (null = zárva)
  const [histFor, setHistFor] = useState<string | null>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);
  const histProject = histFor ? projects.find((p) => p.id === histFor) : null;

  const tHit = GAME_TEMPLATES.filter(
    (t) =>
      (tKind === 'mind' || t.kind === tKind) &&
      (t.name + ' ' + t.desc).toLowerCase().includes(tQuery.toLowerCase())
  );

  const create = () => {
    newProject(name.trim() || 'Új projekt', lang);
    setName('');
  };

  const del = (p: Project) => {
    const msg =
      projects.length === 1
        ? 'Ez az utolsó projekt — törlés után automatikusan készül egy üres új projekt. Törlöd: ' + p.name + '?'
        : `Törlöd ezt a projektet: ${p.name}?`;
    if (confirm(msg)) deleteProject(p.id);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6">
      <h2 className="text-lg font-semibold mb-1 text-zinc-100">Projektek</h2>
      <p className="text-sm text-zinc-400 mb-1">
        Alkalmazások készítése kódolási tudás nélkül — az AI írja a kódot, te csak leírod, mit szeretnél.
      </p>
      <p className="text-[12px] text-zinc-500 mb-4">
        Több projektet is kezelhetsz párhuzamosan: mindenki ugyanolyan kiscsempén látszik — kattints rá, és a projekt
        betöltődik; a csempéről ZIP/EXE is letölthető, átnevezhető és törölhető.
      </p>

      <Card className="mb-6 border-zinc-800 bg-zinc-900/60">
        <CardContent className="p-4 flex flex-col md:flex-row gap-3 md:items-center">
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && create()}
              placeholder="Projekt neve (pl. Å±rhajó játék)"
              className="bg-zinc-950 border-zinc-700"
              aria-label="Új projekt neve"
            />
            <Select value={lang} onValueChange={(v) => setLang(v as LangKey)}>
              <SelectTrigger className="bg-zinc-950 border-zinc-700" aria-label="Projekt nyelve">
                <SelectValue placeholder="Nyelv" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(LANGS).map(([k, l]) => (
                  <SelectItem key={k} value={k}>
                    {l.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={create} className="bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-semibold">
            <FilePlus2 className="size-4 mr-1" /> Új projekt
          </Button>
        </CardContent>
      </Card>

      {/* ————— Saját projektek — egységes kis csempék ————— */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <h3 className="text-[15px] font-semibold text-zinc-100 flex items-center gap-1.5">
            <FolderOpen className="size-4 text-emerald-400" /> Saját projektek ({projects.length})
          </h3>
          <Badge variant="secondary" className="bg-zinc-800 text-zinc-300">
            kattints a csempére — betöltődik a stúdióba
          </Badge>
          <div className="flex-1" />
          <input
            ref={zipInputRef}
            type="file"
            accept=".zip"
            className="hidden"
            aria-label="ZIP fájl kiválasztása importáláshoz"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = ''; // ugyanaz a fájl újra kiválasztható legyen
              if (f) importZipFile(f);
            }}
          />
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-[11.5px] border-emerald-700/60 text-emerald-300 hover:bg-emerald-500/10"
            title="Kódstúdió-s vagy sima szöveges ZIP importálása új projektként"
            onClick={() => zipInputRef.current?.click()}
          >
            <Upload className="size-3.5 mr-1" /> ZIP importálása
          </Button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2">
          {projects.map((p) => {
            const lines = totalLines(p);
            const main = p.files.find((f) => f.id === p.activeFileId) || p.files[0];
            const runnable = main && LANGS[main.lang]?.runner && LANGS[main.lang].runner !== 'py';
            return (
              <div
                key={p.id}
                role="button"
                tabIndex={0}
                onClick={() => switchTo(p.id)}
                onKeyDown={(e) => e.key === 'Enter' && switchTo(p.id)}
                title="Kattints: a projekt betöltődik a stúdióba"
                className={`cursor-pointer text-left rounded-lg border p-3 group transition-colors ${
                  p.id === activeId
                    ? 'border-emerald-500/60 bg-zinc-900'
                    : 'border-zinc-800 bg-zinc-900/60 hover:border-emerald-500/50 hover:bg-zinc-900'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <strong className="text-[12.5px] text-zinc-100 group-hover:text-emerald-300 truncate">
                    {p.name}
                  </strong>
                  {p.id === activeId && (
                    <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded px-1 py-px shrink-0">
                      AKTÍV
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1 mb-1.5">
                  <span className="text-[9.5px] text-sky-300 bg-sky-500/10 border border-sky-500/20 rounded px-1 py-px font-semibold">
                    {LANGS[p.lang]?.name || p.lang}
                  </span>
                  <span className="text-[9.5px] text-zinc-400 bg-zinc-800/80 border border-zinc-700 rounded px-1 py-px">
                    {lines} sor
                  </span>
                  <span className="text-[9.5px] text-zinc-400 bg-zinc-800/80 border border-zinc-700 rounded px-1 py-px">
                    {p.files.length} fájl
                  </span>
                  {runnable && (
                    <span className="text-[9.5px] text-emerald-300/90 bg-emerald-500/10 border border-emerald-500/20 rounded px-1 py-px">
                      futtatható
                    </span>
                  )}
                </div>
                <div className="text-[9.5px] text-zinc-500 mb-1.5">
                  {p.chat.length} üzenet · frissítve: {new Date(p.updated).toLocaleDateString('hu-HU')}
                </div>
                <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-6 text-emerald-400 hover:text-emerald-300"
                    title="Projektbe — betöltés a stúdióba"
                    aria-label="Projektbe"
                    onClick={() => switchTo(p.id)}
                  >
                    <FolderOpen className="size-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-6 text-zinc-400 hover:text-zinc-100"
                    title="Projekt letöltése ZIP-ben"
                    aria-label="ZIP letöltés"
                    onClick={() => exportZip(p)}
                  >
                    <Download className="size-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-6 text-zinc-400 hover:text-zinc-100"
                    title="EXE telepítő-készlet letöltése — a ZIP-ben a build.bat készíti el a Windows telepítőt"
                    aria-label="EXE készlet letöltés"
                    onClick={() => {
                      exportExeKit(p);
                      toast.success('EXE telepítő-készlet letöltve — a ZIP-ben futtasd a build.bat-ot', { duration: 9000 });
                    }}
                  >
                    <PackageOpen className="size-3.5" />
                  </Button>
                  {renaming === p.id ? (
                    <Input
                      autoFocus
                      value={renameVal}
                      onChange={(e) => setRenameVal(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          renameProject(p.id, renameVal.trim() || p.name);
                          setRenaming(null);
                        }
                        if (e.key === 'Escape') setRenaming(null);
                      }}
                      onBlur={() => {
                        renameProject(p.id, renameVal.trim() || p.name);
                        setRenaming(null);
                      }}
                      className="h-6 text-[11px] bg-zinc-950 border-zinc-700"
                      aria-label="Projekt átnevezése"
                    />
                  ) : (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-6 text-zinc-400 hover:text-zinc-100"
                      title="Átnevezés"
                      aria-label="Átnevezés"
                      onClick={() => {
                        setRenaming(p.id);
                        setRenameVal(p.name);
                      }}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-6 text-zinc-400 hover:text-amber-300"
                    title="Előzmények — pillanatképek listája és visszaállítás"
                    aria-label="Előzmények"
                    onClick={() => setHistFor(p.id)}
                  >
                    <History className="size-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-6 text-zinc-400 hover:text-rose-300"
                    title="Törlés"
                    aria-label="Törlés"
                    onClick={() => del(p)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ————— Sablon-galéria — egységes kis csempék ————— */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <h3 className="text-[15px] font-semibold text-zinc-100 flex items-center gap-1.5">
            <Gamepad2 className="size-4 text-emerald-400" /> Előre elkészített sablonok ({GAME_TEMPLATES.length})
          </h3>
          <Badge variant="secondary" className="bg-zinc-800 text-zinc-300">egy kattintás — azonnal futtatható</Badge>
          <div className="flex-1" />
          <div className="relative">
            <Search className="size-3.5 absolute left-2 top-2.5 text-zinc-500" />
            <Input
              value={tQuery}
              onChange={(e) => setTQuery(e.target.value)}
              placeholder="Sablon keresése…"
              className="h-8 w-44 pl-7 text-[11.5px] bg-zinc-950 border-zinc-700"
              aria-label="Sablon keresése"
            />
          </div>
          <div className="flex rounded-lg border border-zinc-700 overflow-hidden">
            {(['mind', 'jatek', 'app'] as const).map((k) => (
              <button
                key={k}
                onClick={() => setTKind(k)}
                className={`px-2.5 h-8 text-[11px] ${tKind === k ? 'bg-emerald-500 text-emerald-950 font-semibold' : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200'}`}
              >
                {k === 'mind' ? 'Mind' : k === 'jatek' ? '🎮 Játék' : '📱 App'}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2">
          {tHit.map((t) => {
            const lines = (t.code || '').split('\n').length;
            return (
              <button
                key={t.id}
                onClick={() => newFromTemplate(t)}
                className="text-left rounded-lg border border-zinc-800 bg-zinc-900/60 hover:border-emerald-500/50 hover:bg-zinc-900 transition-colors p-3 group"
                title={t.desc}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[20px]">{t.emoji}</span>
                  <strong className="text-[12.5px] text-zinc-100 group-hover:text-emerald-300 truncate">{t.name}</strong>
                </div>
                <div className="flex flex-wrap gap-1 mb-1.5">
                  <span className="text-[9.5px] text-sky-300 bg-sky-500/10 border border-sky-500/20 rounded px-1 py-px font-semibold">
                    {LANGS[t.lang]?.name || t.lang}
                  </span>
                  <span className="text-[9.5px] text-zinc-400 bg-zinc-800/80 border border-zinc-700 rounded px-1 py-px">
                    {lines} sor
                  </span>
                  <span className="text-[9.5px] text-zinc-400 bg-zinc-800/80 border border-zinc-700 rounded px-1 py-px">
                    {t.kind === 'jatek' ? 'játék' : 'app'}
                  </span>
                </div>
                <div className="text-[10.5px] text-zinc-500 leading-snug line-clamp-2">{t.desc}</div>
                <div className="text-[9.5px] text-emerald-500/80 mt-1 font-semibold">+ Új projekt ebből →</div>
              </button>
            );
          })}
          {tHit.length === 0 && (
            <div className="col-span-full text-[11.5px] text-zinc-500 border border-dashed border-zinc-800 rounded-lg p-4 text-center">
              Nincs ilyen nevű sablon — próbáld másképp, vagy hozz létre üres projektet fent.
            </div>
          )}
        </div>
      </div>

      {/* ————— Pillanatkép-előzmények (visszaállítás) ————— */}
      <Dialog open={!!histProject} onOpenChange={(o) => !o && setHistFor(null)}>
        <DialogContent className="bg-zinc-950 border-zinc-800 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-zinc-100 flex items-center gap-2 text-[15px]">
              <History className="size-4 text-amber-400" />
              Előzmények{histProject ? ': ' + histProject.name : ''}
            </DialogTitle>
          </DialogHeader>
          <div className="text-[11.5px] text-zinc-400 mb-2">
            Minden AI-beillesztés előtt automatikusan pillanatkép készül (max 10). Visszaállítás előtt a mostani
            állapot is mentődik — a visszaállítás visszavonható.
          </div>
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-[11.5px] border-amber-700/60 text-amber-300 hover:bg-amber-500/10 mb-2"
            onClick={() => {
              if (!histProject) return;
              // projekt-azonosítóval: nézetváltás nélkül, az ablak nyitva marad
              snapProject('Kézi pillanatkép', histProject.id);
            }}
          >
            <Camera className="size-3.5 mr-1" /> Pillanatkép most
          </Button>
          <div className="max-h-72 overflow-y-auto flex flex-col gap-1.5">
            {histProject && (histProject.snapshots || []).length === 0 && (
              <div className="text-[11.5px] text-zinc-500 border border-dashed border-zinc-800 rounded-lg p-3 text-center">
                Még nincs pillanatkép — készül egyet automatikusan minden AI-kód beillesztése előtt.
              </div>
            )}
            {histProject &&
              [...(histProject.snapshots || [])].reverse().map((s) => (
                <div
                  key={s.id}
                  className="flex items-center gap-2 border border-zinc-800 bg-zinc-900/60 rounded-lg px-2.5 py-2"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-[11.5px] text-zinc-200 truncate">{s.reason}</div>
                    <div className="text-[10px] text-zinc-500">
                      {new Date(s.at).toLocaleString('hu-HU')} · {s.files.length} fájl
                    </div>
                  </div>
                  <Button
                    size="sm"
                    className="h-7 text-[11px] bg-amber-500 hover:bg-amber-400 text-amber-950 font-semibold shrink-0"
                    onClick={() => {
                      if (
                        histProject &&
                        confirm(
                          'Visszaállítod ezt az állapotot?\n\n' +
                            new Date(s.at).toLocaleString('hu-HU') +
                            ' — ' +
                            s.reason +
                            '\n\nA mostani állapot pillanatképként megmarad, a visszaállítás visszavonható.'
                        )
                      ) {
                        restoreSnapshot(s.id, histProject.id);
                        setHistFor(null);
                      }
                    }}
                  >
                    Visszaállítás
                  </Button>
                </div>
              ))}
          </div>
        </DialogContent>
      </Dialog>

      <p className="text-xs text-zinc-600 mt-6">
        Üres projekthez a fenti név + nyelv mező indít (a sablonok a listából kattinthatók); a Studio panelen komponensek,
        jelenetek, Workflow-lépéssor és GitHub-szinkron is elérhető.
      </p>
    </div>
  );
}
