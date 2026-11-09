'use client';

/* Kódstúdió — kódszerkesztő
 * Többfájlos szerkesztés fülekkal, CodeMirror szintaxiskiemeléssel,
 * nyelvválasztó, fájl hozzáadás/törlés, automatikus mentés és előnézet. */

import { useEffect, useRef, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { html as htmlLang } from '@codemirror/lang-html';
import { css as cssLang } from '@codemirror/lang-css';
import { python } from '@codemirror/lang-python';
import { oneDark } from '@codemirror/theme-one-dark';
import { EditorView } from '@codemirror/view';
import { useStudio } from '@/lib/studio/store';
import { LANGS } from '@/lib/studio/constants';
import type { LangKey } from '@/lib/studio/types';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, X, Play, FileCode2 } from 'lucide-react';

function langExtension(lang: LangKey) {
  switch (lang) {
    case 'html':
      return [htmlLang()];
    case 'css':
      return [cssLang()];
    case 'python':
      return [python()];
    case 'javascript':
    case 'typescript':
    case 'react':
    case 'nextjs':
      return [javascript({ jsx: true, typescript: lang === 'typescript' || lang === 'nextjs' })];
    default:
      return [];
  }
}

export default function CodeEditor() {
  const project = useStudio((s) => s.projects.find((p) => p.id === s.activeId));
  const updateFileCode = useStudio((s) => s.updateFileCode);
  const setActiveFile = useStudio((s) => s.setActiveFile);
  const addFile = useStudio((s) => s.addFile);
  const deleteFile = useStudio((s) => s.deleteFile);
  const setLang = useStudio((s) => s.setLang);
  const refreshPreview = useStudio((s) => s.refreshPreview);
  const persist = useStudio((s) => s.persist);

  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [newFileName, setNewFileName] = useState('');
  const [showNewFile, setShowNewFile] = useState(false);

  const file = project
    ? project.files.find((f) => f.id === project.activeFileId) || project.files[0]
    : undefined;

  // automatikus mentés + előnézet 900 ms tétlenség után
  useEffect(() => {
    if (!file) return;
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [file?.id]);

  const onCodeChange = (val: string) => {
    updateFileCode(val);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      persist();
      refreshPreview();
    }, 900);
  };

  if (!project || !file) {
    return (
      <div className="flex-1 flex items-center justify-center text-zinc-500 text-sm">
        Nincs megnyitott projekt — válts a Projektek nézetre.
      </div>
    );
  }

  const dirty = false; // a mentés automatikus; a ● jelzés a fájl fülön a mentetlen állapotot mutatja

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Fájlfullek + eszköztár */}
      <div className="flex items-center gap-1 px-2 pt-1.5 pb-0 border-b border-zinc-800 bg-zinc-900/80 overflow-x-auto">
        {project.files.map((f) => (
          <button
            key={f.id}
            onClick={() => setActiveFile(f.id)}
            className={`group flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-t-md border border-b-0 whitespace-nowrap ${
              f.id === project.activeFileId
                ? 'bg-zinc-950 border-zinc-700 text-emerald-300'
                : 'bg-zinc-900 border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
            title={`${f.name} (${LANGS[f.lang].name})`}
          >
            <FileCode2 className="size-3.5" />
            {f.name}
            {dirty && f.id === project.activeFileId && <span className="text-amber-400">●</span>}
            {project.files.length > 1 && (
              <span
                role="button"
                tabIndex={0}
                className="ml-1 text-zinc-500 hover:text-rose-300"
                title="Fájl törlése"
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm(`Törlöm a fájlt: ${f.name}?`)) deleteFile(f.id);
                }}
                onKeyDown={(e) => e.key === 'Enter' && e.stopPropagation()}
              >
                <X className="size-3" />
              </span>
            )}
          </button>
        ))}
        <Button
          variant="ghost"
          size="icon"
          className="size-7 text-zinc-400 hover:text-emerald-300"
          title="Új fájl a projektbe"
          onClick={() => setShowNewFile((v) => !v)}
        >
          <Plus className="size-4" />
        </Button>
        <div className="flex-1" />
        <Select value={file.lang} onValueChange={(v) => setLang(v as LangKey)}>
          <SelectTrigger className="h-7 w-[150px] text-xs bg-zinc-950 border-zinc-700 mb-1" aria-label="Fájl nyelve">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(LANGS).map(([k, l]) => (
              <SelectItem key={k} value={k} className="text-xs">
                {l.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          size="sm"
          className="h-7 mb-1 text-xs bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-semibold"
          onClick={() => {
            persist();
            refreshPreview();
          }}
          title="Futtatás / előnézet frissítése"
        >
          <Play className="size-3.5 mr-1" /> Futtatás
        </Button>
      </div>

      {showNewFile && (
        <div className="flex gap-2 items-center px-2 py-1.5 bg-zinc-900 border-b border-zinc-800">
          <input
            autoFocus
            value={newFileName}
            onChange={(e) => setNewFileName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && newFileName.trim()) {
                addFile(newFileName.trim());
                setNewFileName('');
                setShowNewFile(false);
              }
              if (e.key === 'Escape') setShowNewFile(false);
            }}
            placeholder="Fájlnév kiterjesztéssel (pl. style.css, jatek.js, app.tsx)"
            className="flex-1 h-7 text-xs bg-zinc-950 border border-zinc-700 rounded px-2 text-zinc-200"
            aria-label="Új fájl neve"
          />
          <Button
            size="sm"
            className="h-7 text-xs"
            onClick={() => {
              if (newFileName.trim()) {
                addFile(newFileName.trim());
                setNewFileName('');
                setShowNewFile(false);
              }
            }}
          >
            Hozzáad
          </Button>
        </div>
      )}

      {/* Szerkesztő */}
      <div className="flex-1 min-h-0 overflow-hidden bg-[#282c34]">
        <CodeMirror
          value={file.code}
          height="100%"
          theme={oneDark}
          extensions={[langExtension(file.lang), EditorView.lineWrapping]}
          onChange={onCodeChange}
          basicSetup={{ foldGutter: true, autocompletion: true, highlightActiveLine: true }}
          style={{ height: '100%', fontSize: 13 }}
        />
      </div>
    </div>
  );
}
