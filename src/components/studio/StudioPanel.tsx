'use client';

/* Kódstúdió — Studio panel
 * Négy fül: 📦 Asszetek | 🧩 Komponensek | 🎬 Jelenetek | ⚡ Workflow.
 * Az asszetek képek/hangok/JSON-ek (dataURL-ben tárolva), a komponensek
 * beilleszthető HTML-töredékek, a jelenetek szerkeszthető JSON-sablonok. */

import { useRef } from 'react';
import { useStudio } from '@/lib/studio/store';
import { LIB } from '@/lib/studio/constants';
import { assetLimitError, downloadText } from '@/lib/studio/exporters';
import { STARTER_ASSETS } from '@/lib/studio/asset-library';
import WorkflowTab from './WorkflowTab';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Upload, X, Trash2, Download, CornerDownLeft } from 'lucide-react';
import { toast } from 'sonner';

const COMP_BUTTONS: [string, string][] = [
  ['button', '+ Gomb'],
  ['input', '+ Input'],
  ['card', '+ Kártya'],
  ['grid', '+ Grid'],
  ['modal', '+ Modal'],
  ['canvas', '+ Canvas'],
  ['audio', '+ Hang'],
  ['sprite', '+ Sprite'],
];

const SCENE_BUTTONS: [('story' | 'game' | 'ui'), string][] = [
  ['story', '+ Irodalmi jelenet'],
  ['game', '+ Game szint'],
  ['ui', '+ UI nézet'],
];

export default function StudioPanel() {
  const project = useStudio((s) => s.projects.find((p) => p.id === s.activeId));
  const tab = useStudio((s) => s.studioTab);
  const setTab = useStudio((s) => s.setStudioTab);
  const setView = useStudio((s) => s.setView);
  const st = useStudio();
  const fileRef = useRef<HTMLInputElement>(null);

  if (!project) return null;

  const insertIntoEditor = (code: string) => {
    const main = project.files.find((f) => f.id === project.activeFileId) || project.files[0];
    if (!main) return;
    st.updateFileCode((main.code ? main.code + '\n' : '') + code + '\n');
    st.persist();
    st.refreshPreview();
    toast.success('Beszúrva a kódba');
  };

  const onAssetFiles = async (files: FileList | null) => {
    if (!files || !files.length) return;
    let added = 0;
    for (const f of Array.from(files)) {
      // méretkorlát már olvasás előtt (localStorage kvóta védelme)
      const current = useStudio.getState().projects.find((x) => x.id === useStudio.getState().activeId);
      const err = assetLimitError(current?.assets || [], f.size);
      if (err) {
        toast.error(f.name + ': ' + err, { duration: 8000 });
        continue;
      }
      added++;
      const isImage = f.type.startsWith('image/');
      const isAudio = f.type.startsWith('audio/');
      const isJson = /\.json$/i.test(f.name);
      if (isImage || isAudio) {
        const dataUrl = await new Promise<string>((res) => {
          const r = new FileReader();
          r.onload = () => res(String(r.result));
          r.readAsDataURL(f);
        });
        st.addAsset({ id: Math.random().toString(36).slice(2, 10), name: f.name, type: isImage ? 'image' : 'audio', data: dataUrl, size: f.size });
      } else {
        const text = await f.text();
        st.addAsset({ id: Math.random().toString(36).slice(2, 10), name: f.name, type: isJson ? 'json' : 'text', data: text, size: f.size });
      }
    }
    if (added) toast.success(`${added} asszet hozzáadva`);
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-zinc-950">
      <div className="flex items-center gap-2 px-3 h-9 border-b border-zinc-800 shrink-0">
        <Button size="sm" variant="outline" className="h-6 text-[11px] border-zinc-700 text-zinc-300" onClick={() => setView('code')} title="Vissza a kódnézethez">
          ← Vissza a kódhoz
        </Button>
        <div className="flex-1" />
        <span className="text-[10.5px] text-zinc-500">🎨 Studio</span>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as 'assets' | 'components' | 'scenes' | 'workflow')} className="flex flex-col flex-1 min-h-0 px-2 py-2">
        <TabsList className="grid grid-cols-4 h-8 bg-zinc-900 border border-zinc-800 shrink-0">
          <TabsTrigger value="assets" className="text-[9.5px] px-0.5 data-[state=active]:bg-zinc-800 truncate">📦 Asszetek</TabsTrigger>
          <TabsTrigger value="components" className="text-[9.5px] px-0.5 data-[state=active]:bg-zinc-800 truncate">🧩 Komp.</TabsTrigger>
          <TabsTrigger value="scenes" className="text-[9.5px] px-0.5 data-[state=active]:bg-zinc-800 truncate">🎬 Jelenet</TabsTrigger>
          <TabsTrigger value="workflow" className="text-[9.5px] px-0.5 data-[state=active]:bg-zinc-800 truncate">⚡ Workflow</TabsTrigger>
        </TabsList>

        <div className="flex-1 min-h-0 overflow-y-auto mt-2 pr-1">
          {/* ————— Asszetek ————— */}
          <TabsContent value="assets" className="mt-0 space-y-3">
            <input ref={fileRef} type="file" multiple className="hidden" onChange={(e) => onAssetFiles(e.target.files)} />
            <Button size="sm" variant="outline" className="h-7 text-[11px] border-zinc-700 text-zinc-300" onClick={() => fileRef.current?.click()}>
              <Upload className="size-3.5 mr-1" /> Fájl feltöltése
            </Button>
            <div className="text-[10.5px] text-zinc-500">Képek, hangok, JSON-ek — az aktuális projektbe kerülnek. A kódban <code>assets/&lt;fájlnév&gt;</code> hivatkozással érhetők el; az adat IndexedDB-ben tárolódik.</div>
            <div className="border border-zinc-800 rounded-lg p-2 bg-zinc-900/50">
              <div className="text-[11px] text-zinc-300 font-semibold mb-1">📚 Beépített készlet (CC0, szabadon használható)</div>
              <div className="flex flex-wrap gap-1.5">
                {STARTER_ASSETS.map((d) => (
                  <Button key={d.name} size="sm" variant="outline" className="h-6 text-[10.5px] px-2 border-zinc-700 text-zinc-300" title={d.name + ' hozzáadása a projekthez'} onClick={() => { st.addAsset(d.make()); }}>
                    <Plus className="size-3 mr-1" /> {d.label}
                  </Button>
                ))}
              </div>
            </div>
            {project.assets.length === 0 ? (
              <div className="text-[11px] text-zinc-600 border border-dashed border-zinc-800 rounded-lg p-4 text-center">Nincsenek asszetek. Töltsd fel a gombbal.</div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {project.assets.map((a) => (
                  <div key={a.id} className="border border-zinc-800 rounded-lg p-1.5 bg-zinc-900/50">
                    <div className="h-14 flex items-center justify-center overflow-hidden rounded bg-zinc-950 mb-1">
                      {a.type === 'image' ? (
                        <img src={a.data} alt={a.name} className="max-h-full max-w-full object-contain" />
                      ) : a.type === 'audio' ? (
                        <span className="text-2xl">🎵</span>
                      ) : (
                        <span className="text-2xl">📄</span>
                      )}
                    </div>
                    <div className="text-[9.5px] text-zinc-300 truncate" title={a.name}>{a.name}</div>
                    <div className="text-[9px] text-zinc-500">{a.type}{a.size ? ` · ${Math.round(a.size / 1024)} KB` : ''}</div>
                    <div className="text-[8.5px] text-zinc-600 truncate" title={(a.source || '') + ' — ' + (a.licence || '')}>{a.licence || 'licenc nincs rögzítve'}</div>
                    {a.type === 'audio' && a.data && <audio controls src={a.data} className="w-full h-6 mt-1" />}
                    {!a.data && <div className="text-[8.5px] text-amber-400">adat betöltése… / hiányzik</div>}
                    <div className="flex gap-1 mt-1">
                      <Button variant="ghost" size="icon" className="size-5 text-zinc-500 hover:text-rose-300" title="Törlés" onClick={() => st.delAsset(a.id)}>
                        <X className="size-3" />
                      </Button>
                      <Button variant="ghost" size="icon" className="size-5 text-zinc-500 hover:text-emerald-300" title="Hivatkozás beszúrása a kódba (assets/név)" onClick={() => insertIntoEditor(a.type === 'image' ? `<img src="assets/${a.name}" alt="${a.name}" />` : a.type === 'audio' ? `<audio controls src="assets/${a.name}"></audio>` : `assets/${a.name}`)}>
                        <CornerDownLeft className="size-3" />
                      </Button>
                      {a.type !== 'image' && a.type !== 'audio' && (
                        <Button variant="ghost" size="icon" className="size-5 text-zinc-500 hover:text-emerald-300" title="Letöltés" onClick={() => downloadText(a.data, a.name)}>
                          <Download className="size-3" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* ————— Komponensek ————— */}
          <TabsContent value="components" className="mt-0 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {COMP_BUTTONS.map(([t, label]) => (
                <Button key={t} size="sm" variant="outline" className="h-7 text-[11px] border-zinc-700 text-zinc-300" onClick={() => st.addComponent(t)}>
                  {label}
                </Button>
              ))}
            </div>
            {project.components.length === 0 && (
              <div className="text-[11px] text-zinc-600 border border-dashed border-zinc-800 rounded-lg p-4 text-center">
                Nincsenek komponensek. Adj hozzá a gombokkal — a kész kódtár sablonjai is itt érhetők el:
              </div>
            )}
            {project.components.map((c) => (
              <div key={c.id} className="border border-zinc-800 rounded-lg p-2 bg-zinc-900/50">
                <div className="flex items-center justify-between mb-1.5">
                  <strong className="text-[11.5px] text-zinc-200">{c.name}</strong>
                  <div className="flex gap-1">
                    <Button size="sm" className="h-6 text-[10.5px] px-2 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-semibold" onClick={() => insertIntoEditor(c.code)} title="Beszúrás a kódba">
                      <CornerDownLeft className="size-3 mr-1" /> Kódba
                    </Button>
                    <Button variant="ghost" size="icon" className="size-6 text-zinc-400 hover:text-rose-300" title="Törlés" onClick={() => st.delComponent(c.id)}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
                <Textarea defaultValue={c.code} onBlur={(e) => st.updateComponent(c.id, e.target.value)} className="min-h-[72px] font-mono text-[10.5px] bg-zinc-950 border-zinc-700" />
              </div>
            ))}
            <div className="border-t border-zinc-800 pt-2 mt-2">
              <div className="text-[10.5px] text-zinc-400 mb-1.5">Kódtár — kész sablonok (a műfajodhoz illőket a Workflow is használja):</div>
              <div className="flex flex-wrap gap-1.5">
                {LIB.templates.map((t, i) => (
                  <Button key={i} size="sm" variant="outline" className="h-6 text-[10.5px] px-2 border-zinc-700 text-zinc-400" onClick={() => insertIntoEditor(t.code)} title={`${t.name} (${t.lang}) beszúrása`}>
                    <Plus className="size-3 mr-1" /> {t.name}
                  </Button>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* ————— Jelenetek ————— */}
          <TabsContent value="scenes" className="mt-0 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {SCENE_BUTTONS.map(([t, label]) => (
                <Button key={t} size="sm" variant="outline" className="h-7 text-[11px] border-zinc-700 text-zinc-300" onClick={() => st.addScene(t)}>
                  {label}
                </Button>
              ))}
            </div>
            {project.scenes.length === 0 && (
              <div className="text-[11px] text-zinc-600 border border-dashed border-zinc-800 rounded-lg p-4 text-center">
                Nincsenek jelenetek. A jelenet JSON-leírások — az AI könnyen kódra váltja őket („Kódba” gomb).
              </div>
            )}
            {project.scenes.map((s) => (
              <div key={s.id} className="border border-zinc-800 rounded-lg p-2 bg-zinc-900/50">
                <div className="flex items-center justify-between mb-1.5">
                  <strong className="text-[11.5px] text-zinc-200">{s.name}</strong>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      className="h-6 text-[10.5px] px-2 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-semibold"
                      onClick={() => insertIntoEditor(`// Jelenet: ${s.name}\nconst SCENE_${s.template.toUpperCase()} = ${JSON.stringify(s.data, null, 2)};`)}
                    >
                      <CornerDownLeft className="size-3 mr-1" /> Kódba
                    </Button>
                    <Button variant="ghost" size="icon" className="size-6 text-zinc-400 hover:text-rose-300" title="Törlés" onClick={() => st.delScene(s.id)}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
                <Textarea
                  defaultValue={JSON.stringify(s.data, null, 1)}
                  onBlur={(e) => {
                    try {
                      st.updateScene(s.id, JSON.parse(e.target.value));
                    } catch {
                      toast.error('A jelenet adata nem érvényes JSON');
                    }
                  }}
                  className="min-h-[80px] font-mono text-[10.5px] bg-zinc-950 border-zinc-700"
                />
              </div>
            ))}
          </TabsContent>

          {/* ————— Workflow ————— */}
          <TabsContent value="workflow" className="mt-0">
            <WorkflowTab />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
