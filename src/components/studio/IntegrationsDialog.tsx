'use client';

/* Kódstúdió — Integrációk ablak
 * 1) GitHub: token (csak böngészőben!), owner/repo/mappa/ág, kapcsolatteszt,
 *    repo-létrehozás, projekt feltöltés/letöltés.
 * 2) Célplatformok: Unity, Unreal, Godot, GameMaker, Construct, Roblox,
 *    itch.io, Steam — a választott platform átírja az AI utasításait
 *    (natív kód készül), és platform-kész ZIP-exportot ad.
 * A tényleges build/kiadás a platform saját eszközével történik — ezt
 * minden platform kártya őszintén kiírja. */

import { useState } from 'react';
import { useStudio } from '@/lib/studio/store';
import { ghCfg, ghCreateRepo, ghTest, ghToken, saveGhCfg } from '@/lib/studio/github';
import { exportPlatformZip, PLATFORMS } from '@/lib/studio/integrations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { CloudUpload, Download, ExternalLink, Plug, Plus, Save, X } from 'lucide-react';

export default function IntegrationsDialog({ onClose }: { onClose: () => void }) {
  const settings = useStudio((s) => s.settings);
  const setSetting = useStudio((s) => s.setSetting);
  const ghPush = useStudio((s) => s.githubPush);
  const ghPull = useStudio((s) => s.githubPull);

  const [token, setToken] = useState(ghToken());
  const [cfg, setCfg] = useState(ghCfg());
  const [ghStatus, setGhStatus] = useState('');
  const [ghBusy, setGhBusy] = useState(false);
  const [priv, setPriv] = useState(true);

  const saveCfg = () => {
    saveGhCfg(cfg);
    toast.success('GitHub beállítások mentve');
  };

  const saveToken = () => {
    import('@/lib/studio/storage').then(({ loadKeys, saveKeys }) => {
      const keys = loadKeys();
      if (token.trim()) keys['github'] = token.trim();
      else delete keys['github'];
      saveKeys(keys);
      toast.success(token.trim() ? 'GitHub token elmentve (csak ebben a böngészőben)' : 'GitHub token törölve');
    });
  };

  const doTest = async () => {
    if (!token.trim()) {
      toast.warning('Előbb illessz be tokent');
      return;
    }
    setGhBusy(true);
    setGhStatus('');
    try {
      const login = await ghTest(token.trim());
      setGhStatus('✅ Kapcsolat rendben — bejelentkezve mint: ' + login);
      toast.success('GitHub kapcsolat OK: ' + login);
    } catch (e) {
      setGhStatus('❌ ' + (e instanceof Error ? e.message : e));
    } finally {
      setGhBusy(false);
    }
  };

  const doCreate = async () => {
    const name = cfg.repo.trim() || prompt('Az új repo neve:') || '';
    if (!name.trim()) return;
    setGhBusy(true);
    try {
      const full = await ghCreateRepo(token.trim(), name.trim(), priv);
      setCfg({ ...cfg, repo: name.trim() });
      saveGhCfg({ ...cfg, repo: name.trim() });
      toast.success('Repo létrehozva: ' + full);
      setGhStatus('✅ Repo létrehozva: ' + full);
    } catch (e) {
      toast.error('Repo-létrehozás hiba: ' + (e instanceof Error ? e.message : e));
    } finally {
      setGhBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3" onClick={onClose}>
      <div
        className="bg-zinc-950 border border-zinc-800 rounded-xl max-w-2xl w-full max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 sticky top-0 bg-zinc-950">
          <h2 className="flex items-center gap-2 text-[14px] font-semibold text-zinc-100">
            <Plug className="size-4 text-emerald-400" /> Integrációk
          </h2>
          <button className="text-zinc-400 hover:text-zinc-100 p-1" onClick={onClose} aria-label="Bezárás">
            <X className="size-4" />
          </button>
        </div>

        <div className="p-4 space-y-5">
          {/* ————— GitHub ————— */}
          <section className="space-y-2.5">
            <h3 className="text-[12.5px] font-semibold text-emerald-300 flex items-center gap-1.5">
              🐙 GitHub — kód tárolása és szinkronizálása
            </h3>
            <p className="text-[11px] text-zinc-500 leading-snug">
              A token <b>csak a böngésződben</b> tárolódik (nem megy szerverre, nem kerül projektbe).
              Készíts personal access tokent <b>repo</b> jogosultsággal: github.com → Settings → Developer settings → Tokens.
            </p>
            <div className="flex gap-2">
              <Input
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="ghp_… (GitHub token, repo jogosultsággal)"
                className="h-8 text-[11.5px] bg-zinc-900 border-zinc-700 font-mono"
                aria-label="GitHub token"
              />
              <Button size="sm" className="h-8 text-[11px] bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-semibold" onClick={saveToken}>
                <Save className="size-3 mr-1" /> Mentés
              </Button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              <Input
                value={cfg.owner}
                onChange={(e) => setCfg({ ...cfg, owner: e.target.value.trim() })}
                placeholder="Owner (fióknév)"
                className="h-8 text-[11.5px] bg-zinc-900 border-zinc-700"
                aria-label="GitHub owner"
              />
              <Input
                value={cfg.repo}
                onChange={(e) => setCfg({ ...cfg, repo: e.target.value.trim() })}
                placeholder="Repo neve"
                className="h-8 text-[11.5px] bg-zinc-900 border-zinc-700"
                aria-label="GitHub repo"
              />
              <Input
                value={cfg.dir}
                onChange={(e) => setCfg({ ...cfg, dir: e.target.value.trim() })}
                placeholder="Mappa (pl. projektek/kigyo)"
                className="h-8 text-[11.5px] bg-zinc-900 border-zinc-700"
                aria-label="GitHub mappa"
              />
              <Input
                value={cfg.branch}
                onChange={(e) => setCfg({ ...cfg, branch: e.target.value.trim() })}
                placeholder="Ág (main)"
                className="h-8 text-[11.5px] bg-zinc-900 border-zinc-700"
                aria-label="GitHub ág"
              />
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <Button size="sm" variant="outline" className="h-7 text-[11px] border-zinc-700 text-zinc-300" disabled={ghBusy} onClick={saveCfg}>
                <Save className="size-3 mr-1" /> Címek mentése
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-[11px] border-zinc-700 text-zinc-300" disabled={ghBusy} onClick={doTest}>
                Kapcsolat tesztelése
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-[11px] border-zinc-700 text-zinc-300" disabled={ghBusy} onClick={doCreate}>
                <Plus className="size-3 mr-1" /> Repo létrehozása
              </Button>
              <label className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                <Checkbox checked={priv} onCheckedChange={(v) => setPriv(!!v)} className="size-3.5" /> privát repo
              </label>
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <Button size="sm" className="h-7 text-[11px] bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-semibold" onClick={() => ghPush()}>
                <CloudUpload className="size-3.5 mr-1" /> Projekt feltöltése GitHubra
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-[11px] border-zinc-700 text-zinc-300" onClick={() => ghPull()}>
                <Download className="size-3.5 mr-1" /> Projekt letöltése GitHubról
              </Button>
              {cfg.owner && cfg.repo && (
                <a
                  href={'https://github.com/' + cfg.owner + '/' + cfg.repo}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-zinc-400 hover:text-emerald-300 inline-flex items-center gap-1"
                >
                  <ExternalLink className="size-3" /> repo megnyitása
                </a>
              )}
            </div>
            {ghStatus && <div className="text-[11px] text-zinc-400">{ghStatus}</div>}
            <p className="text-[10.5px] text-zinc-600 leading-snug">
              A feltöltés fájlanként külön commitot ír a megadott mappába; a meglévő fájlokat frissíti. A letöltés a mappa
              szöveges fájljait átmásolja az aktuális projektbe (ÚJ fájlként jelennek meg, ha még nincsenek).
            </p>
          </section>

          <hr className="border-zinc-800" />

          {/* ————— Célplatformok ————— */}
          <section className="space-y-2.5">
            <h3 className="text-[12.5px] font-semibold text-emerald-300 flex items-center gap-1.5">
              🎮 Játékfejlesztő platformok — célként beállítható szolgáltatások
            </h3>
            <p className="text-[11px] text-zinc-500 leading-snug">
              <b>Célplatform beállítása</b>: az AI innen kezdve a platform natív nyelvén kódol (pl. Roblox → Luau, Unity → C#,
              GameMaker → GML), a chatben ÉS a Workflow-ban is. <b>Export</b>: platform-kész ZIP (mappastruktúra + README +
              publikálási ellenőrzőlista). A végleges build a platform saját eszközével fut (Roblox Studio, Unity Editor,
              steamcmd…) — a csomag útmutatót és forrást ad, ezt őszintén jelzi is.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {Object.values(PLATFORMS).map((p) => {
                const active = (settings.platform || 'web') === p.id;
                return (
                  <div
                    key={p.id}
                    className={`rounded-lg border p-2.5 ${active ? 'border-emerald-500/60 bg-emerald-500/5' : 'border-zinc-800 bg-zinc-900/50'}`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[16px]">{p.emoji}</span>
                      <strong className="text-[12px] text-zinc-100 flex-1">{p.name}</strong>
                      {active && <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">AKTÍV</span>}
                    </div>
                    <div className="text-[10.5px] text-zinc-500 mb-1.5 leading-snug">{p.desc}</div>
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        className={`h-6 text-[10.5px] px-2 font-semibold ${active ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700' : 'bg-emerald-500 hover:bg-emerald-400 text-emerald-950'}`}
                        onClick={() => {
                          setSetting('platform', p.id);
                          toast.success(p.id === 'web' ? 'Célplatform: web (alap) — AI sima HTML/JS-t ír' : 'Célplatform: ' + p.name + ' — az AI natív kódot ír hozzá');
                        }}
                      >
                        {active ? 'Vissza: web' : 'Célplatform beállítása'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-6 text-[10.5px] px-2 border-zinc-700 text-zinc-300"
                        onClick={() => {
                          const proj = useStudio.getState().cur();
                          if (!proj) return;
                          exportPlatformZip(proj, p.id).then(() => toast.success(p.emoji + ' ' + p.name + ' export letöltve'));
                        }}
                      >
                        <Download className="size-3 mr-1" /> Export ZIP
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
