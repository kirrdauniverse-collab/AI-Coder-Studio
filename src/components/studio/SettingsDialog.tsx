'use client';

/* Kódstúdió — Beállítások párbeszéd
 * Szolgáltatónkénti API-kulcsok (kizárólag a böngésző localStorage-ába kerülnek,
 * a kódba és a szerverre SOHA), helyi modell beállítások, adatkezelés:
 * munkamenet-mentés/-visszatöltés a szerverre/róla. */

import { useEffect, useState } from 'react';
import { useStudio } from '@/lib/studio/store';
import { PROVIDERS, LOCAL_DEFAULTS } from '@/lib/studio/constants';
import { loadKeys, saveKeys } from '@/lib/studio/storage';
import { puterSignIn, puterSignOut, puterUser } from '@/lib/studio/ai';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Eye, EyeOff, Save, Upload, AlertTriangle, ShieldCheck, LogIn, LogOut, UserCircle2 } from 'lucide-react';
import { toast } from 'sonner';

export default function SettingsDialog({ onClose }: { onClose: () => void }) {
  const settings = useStudio((s) => s.settings);
  const setSetting = useStudio((s) => s.setSetting);
  const saveSession = useStudio((s) => s.saveSession);
  const loadSession = useStudio((s) => s.loadSession);
  // a szülő csak nyitott állapotban mountolja → az inicializáló egyszer fut, friss kulcsokkal
  const [keys, setKeys] = useState<Record<string, string>>(() => loadKeys());
  const [show, setShow] = useState<Record<string, boolean>>({});
  const [puterState, setPuterState] = useState<{ checking: boolean; user: string }>(() => ({ checking: true, user: '' }));
  const [puterBusy, setPuterBusy] = useState(false);

  // Puter fiók-állapot lekérdezése (a párbeszéd nyitáskor mountol → egyszer fut)
  useEffect(() => {
    puterUser().then((user) => setPuterState({ checking: false, user }));
  }, []);

  const doPuter = async (inOut: 'in' | 'out') => {
    setPuterBusy(true);
    try {
      if (inOut === 'in') {
        const user = await puterSignIn();
        setPuterState({ checking: false, user });
        toast.success('Puter: bejelentkezve mint ' + user);
      } else {
        await puterSignOut();
        setPuterState({ checking: false, user: '' });
        toast.info('Puter: kijelentkezve');
      }
    } catch (e) {
      toast.error('Puter ' + (inOut === 'in' ? 'bejelentkezési' : 'kijelentkezési') + ' hiba: ' + (e instanceof Error ? e.message : e));
    } finally {
      setPuterBusy(false);
    }
  };

  const setKey = (pid: string, v: string) => {
    const next = { ...keys };
    if (v) next[pid] = v;
    else delete next[pid];
    setKeys(next);
    saveKeys(next);
  };

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      {/* Kulcsablak minden fölött: Radix-portal + maximális z-index (StoryAlive-rutin),
          hogy sose nyíljon modellválasztó vagy más párbeszéd mögött */}
      <DialogContent
        className="max-w-2xl max-h-[85vh] overflow-y-auto bg-zinc-950 border-zinc-800"
        style={{ zIndex: 2147483647 }}
        data-key-dialog="true"
      >
        <DialogHeader>
          <DialogTitle className="text-zinc-100">Beállítások</DialogTitle>
          <DialogDescription className="text-zinc-400 text-[12px]">
            Az API-kulcsok kizárólag a böngésző localStorage tárában tárolódnak, a kódba soha nem épülnek be.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-start gap-2 p-2.5 rounded-lg border border-amber-600/40 bg-amber-500/5 text-[11.5px] text-amber-200/90">
          <AlertTriangle className="size-4 shrink-0 mt-0.5" />
          <div>
            <b>Biztonsági jegyzet:</b> ha egy kulcs valaha chatbe vagy nyilvános helyre került, állítsd le és generálj újat a
            szolgáltató paneljén (pl. openrouter.ai/keys, console.mistral.ai). Egyetlen kulcs sincs beágyazva ebbe az appba.
          </div>
        </div>

        <div className="space-y-2">
          {Object.entries(PROVIDERS)
            .filter(([, p]) => p.key || p.optKey)
            .map(([pid, p]) => (
              <div key={pid}>
                <div className="flex items-center gap-2">
                  <label className="w-56 shrink-0 text-[12px] text-zinc-300" htmlFor={'key-' + pid}>
                    {p.name}
                  </label>
                  <Input
                    id={'key-' + pid}
                    type={show[pid] ? 'text' : 'password'}
                    value={keys[pid] || ''}
                    onChange={(e) => setKey(pid, e.target.value.trim())}
                    placeholder={p.key ? 'API-kulcs (kötelező)' : 'API-kulcs (nem kötelező)'}
                    className="h-8 text-[12px] bg-zinc-900 border-zinc-700 font-mono"
                    autoComplete="off"
                  />
                  <Button variant="ghost" size="icon" className="size-8 text-zinc-400" onClick={() => setShow((s) => ({ ...s, [pid]: !s[pid] }))} title="Megjelenítés/elrejtés">
                    {show[pid] ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </Button>
                  {keys[pid] && <ShieldCheck className="size-4 text-emerald-400 shrink-0" />}
                </div>
                {p.keyHelp && <div className="text-[10px] text-zinc-500 mt-0.5 ml-56">{p.keyHelp}</div>}
              </div>
            ))}
        </div>

        <div className="border-t border-zinc-800 pt-3 space-y-2">
          <div className="text-[12px] font-semibold text-zinc-200">Puter fiók — kulcs nélküli AI, közvetlen bejelentkezéssel</div>
          <div className="flex items-center gap-2 flex-wrap">
            <UserCircle2 className="size-5 text-zinc-400" />
            <span className="text-[12px] text-zinc-300">
              {puterState.checking ? 'Puter állapot ellenőrzése…' : puterState.user ? `Bejelentkezve: ${puterState.user}` : 'Nincs bejelentkezve'}
            </span>
            <div className="flex-1" />
            {puterState.user ? (
              <Button size="sm" variant="outline" className="h-8 text-[12px] border-zinc-700 text-zinc-300" disabled={puterBusy} onClick={() => doPuter('out')}>
                <LogOut className="size-3.5 mr-1" /> Kijelentkezés
              </Button>
            ) : (
              <Button size="sm" className="h-8 text-[12px] bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-semibold" disabled={puterBusy} onClick={() => doPuter('in')}>
                <LogIn className="size-3.5 mr-1" /> Bejelentkezés Puterrel
              </Button>
            )}
          </div>
          <div className="text-[10.5px] text-zinc-500">
            A Puter-fiókkal (puter.com) API-kulcs nélkül használhatsz GPT, Claude, Gemini, DeepSeek és más modelleket — a felhasználás a saját Puter fiókodon megy.
            A bejelentkezés egy Puter felugró ablakban történik, az adatok nem az appba kerülnek.
          </div>
        </div>

        <div className="border-t border-zinc-800 pt-3 space-y-2">
          <div className="text-[12px] font-semibold text-zinc-200">Helyi modell (Ollama / LM Studio / GPT4All)</div>
          <div className="flex items-center gap-2">
            <select
              value={settings.localType}
              onChange={(e) => {
                const t = e.target.value as 'ollama' | 'lmstudio' | 'gpt4all';
                setSetting('localType', t);
                setSetting('localUrl', LOCAL_DEFAULTS[t]);
              }}
              className="h-8 text-[12px] bg-zinc-900 border border-zinc-700 rounded px-2 text-zinc-200"
              aria-label="Helyi szerver típusa"
            >
              <option value="ollama">Ollama</option>
              <option value="lmstudio">LM Studio</option>
              <option value="gpt4all">GPT4All</option>
            </select>
            <Input
              value={settings.localUrl}
              onChange={(e) => setSetting('localUrl', e.target.value.trim())}
              placeholder={LOCAL_DEFAULTS[settings.localType]}
              className="h-8 text-[12px] bg-zinc-900 border-zinc-700 font-mono"
              aria-label="Helyi szerver alapcíme"
            />
          </div>
          <div className="text-[10.5px] text-zinc-500">A helyi szervernek engedélyeznie kell a CORS-t (pl. Ollama: OLLAMA_ORIGINS=*)</div>
        </div>

        <div className="border-t border-zinc-800 pt-3">
          <div className="text-[12px] font-semibold text-zinc-200 mb-2">Adatok</div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" className="h-8 text-[12px] bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-semibold" onClick={() => saveSession()}>
              <Save className="size-3.5 mr-1" /> Munkamenet mentése a szerverre
            </Button>
            <Button size="sm" variant="outline" className="h-8 text-[12px] border-zinc-700 text-zinc-300" onClick={() => loadSession()}>
              <Upload className="size-3.5 mr-1" /> Munkamenet visszatöltése
            </Button>
          </div>
          <div className="text-[10.5px] text-zinc-500 mt-1.5">
            A szerver-oldali mentés biztonsági másolat: az API-kulcsokat NEM tartalmazza (azok csak a böngésződbben élnek).
          </div>
        </div>

        <div className="flex justify-end">
          <Button size="sm" className="h-8 text-[12px]" onClick={onClose}>
            Kész
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
