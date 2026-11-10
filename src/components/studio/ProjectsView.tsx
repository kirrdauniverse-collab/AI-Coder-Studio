'use client';

/* Kódstúdió — Projektek nézet
 * Új projekt létrehozása (név + nyelv), váltás, átnevezés, törlés,
 * ZIP-export és szerver-oldali munkamenet-mentés indítása. */

import { useState } from 'react';
import { useStudio } from '@/lib/studio/store';
import { LANGS } from '@/lib/studio/constants';
import { GAME_TEMPLATES } from '@/lib/studio/game-templates';
import type { LangKey } from '@/lib/studio/types';
import { exportZip, exportExeKit } from '@/lib/studio/exporters';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { FilePlus2, Trash2, Pencil, Download, PackageOpen, PlayCircle, Search, Gamepad2 } from 'lucide-react';
import { toast } from 'sonner';

export default function ProjectsView() {
  const projects = useStudio((s) => s.projects);
  const activeId = useStudio((s) => s.activeId);
  const newProject = useStudio((s) => s.newProject);
  const deleteProject = useStudio((s) => s.deleteProject);
  const renameProject = useStudio((s) => s.renameProject);
  const switchTo = useStudio((s) => s.switchTo);

  const [name, setName] = useState('');
  const [lang, setLang] = useState<LangKey>('html');
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState('');
  const [tQuery, setTQuery] = useState('');
  const [tKind, setTKind] = useState<'mind' | 'jatek' | 'app'>('mind');
  const newFromTemplate = useStudio((s) => s.newFromTemplate);

  const tHit = GAME_TEMPLATES.filter(
    (t) =>
      (tKind === 'mind' || t.kind === tKind) &&
      (t.name + ' ' + t.desc).toLowerCase().includes(tQuery.toLowerCase())
  );

  const create = () => {
    newProject(name.trim() || 'Új projekt', lang);
    setName('');
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6">
      <h2 className="text-lg font-semibold mb-1 text-zinc-100">Projektek</h2>
      <p className="text-sm text-zinc-400 mb-1">
        Alkalmazások készítése kódolási tudás nélkül — az AI írja a kódot, te csak leírod, mit szeretnél.
      </p>
      <p className="text-[12px] text-zinc-500 mb-4">
        Több projektet is kezelhetsz párhuzamosan: itt mindegyik látszik, bármelyiket megnyithatod, átnevezheted,
        ZIP-ben letöltheted vagy törölheted (az utolsó projektet is — helyette üres új készül).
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

      {/* ————— Sablon-galéria ————— */}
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
          {tHit.map((t) => (
            <button
              key={t.id}
              onClick={() => newFromTemplate(t)}
              className="text-left rounded-lg border border-zinc-800 bg-zinc-900/60 hover:border-emerald-500/50 hover:bg-zinc-900 transition-colors p-3 group"
              title={t.desc}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[20px]">{t.emoji}</span>
                <strong className="text-[12.5px] text-zinc-100 group-hover:text-emerald-300">{t.name}</strong>
              </div>
              <div className="text-[10.5px] text-zinc-500 leading-snug line-clamp-2">{t.desc}</div>
              <div className="text-[9.5px] text-emerald-500/80 mt-1 font-semibold">+ Új projekt ebből →</div>
            </button>
          ))}
          {tHit.length === 0 && (
            <div className="col-span-full text-[11.5px] text-zinc-500 border border-dashed border-zinc-800 rounded-lg p-4 text-center">
              Nincs ilyen nevű sablon — próbáld másképp, vagy hozz létre üres projektet fent.
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {projects.map((p) => {
          const main = p.files[0];
          const lines = (main?.code || '').split('\n').length;
          return (
            <Card
              key={p.id}
              className={`border ${p.id === activeId ? 'border-emerald-500/60' : 'border-zinc-800'} bg-zinc-900/60 hover:border-emerald-500/40 transition-colors`}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2 mb-2">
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
                      className="h-8 bg-zinc-950 border-zinc-700"
                      aria-label="Projekt átnevezése"
                    />
                  ) : (
                    <button
                      className="text-left font-semibold text-zinc-100 hover:text-emerald-300 truncate"
                      onClick={() => switchTo(p.id)}
                      title="Megnyitás"
                    >
                      {p.name}
                    </button>
                  )}
                  <div className="flex gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 text-zinc-400 hover:text-zinc-100"
                      title="Átnevezés"
                      onClick={() => {
                        setRenaming(p.id);
                        setRenameVal(p.name);
                      }}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 text-zinc-400 hover:text-rose-300"
                      title="Törlés"
                      onClick={() => {
                        const msg =
                          projects.length === 1
                            ? 'Ez az utolsó projekt — törlés után automatikusan készül egy üres új projekt. Törlöd: ' + p.name + '?'
                            : `Törlöd ezt a projektet: ${p.name}?`;
                        if (confirm(msg)) deleteProject(p.id);
                      }}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mb-3">
                  <Badge variant="secondary" className="bg-zinc-800 text-zinc-300">
                    {LANGS[p.lang]?.name || p.lang}
                  </Badge>
                  <Badge variant="secondary" className="bg-zinc-800 text-zinc-300">
                    {p.files.length} fájl
                  </Badge>
                  {p.workflow.steps.length > 0 && (
                    <Badge variant="secondary" className="bg-zinc-800 text-zinc-300">
                      {p.workflow.steps.filter((s) => s.status === 'done').length}/{p.workflow.steps.length} wf lépés
                    </Badge>
                  )}
                </div>

                <div className="text-xs text-zinc-500 mb-3">
                  {lines} sor · {p.chat.length} üzenet · frissítve: {new Date(p.updated).toLocaleString('hu-HU')}
                </div>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => switchTo(p.id)}
                    className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-semibold"
                  >
                    <PlayCircle className="size-4 mr-1" /> Megnyitás
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-zinc-700 text-zinc-300"
                    title="Projekt letöltése ZIP-ben"
                    onClick={() => exportZip(p)}
                  >
                    <Download className="size-4" /> ZIP
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-zinc-700 text-zinc-300"
                    title="EXE telepítő-készlet letöltése — a ZIP-ben a build.bat készíti el a Windows telepítőt"
                    onClick={() => {
                      exportExeKit(p);
                      toast.success('EXE telepítő-készlet letöltve — a ZIP-ben futtasd a build.bat-ot', { duration: 9000 });
                    }}
                  >
                    <PackageOpen className="size-4" /> EXE
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <p className="text-xs text-zinc-600 mt-6">
        Üres projekthez a fenti név + nyelv mező indít (a sablonok a listából kattinthatók); a Studio panelen komponensek,
        jelenetek, Workflow-lépéssor és GitHub-szinkron is elérhető.
      </p>
    </div>
  );
}
