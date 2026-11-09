/* Kódstúdió — AI-hívó réteg
 * OpenAI-kompatibilis chat/completions + Google Gemini + Puter + Pollinations.
 * A kulcsok kizárólag a böngésző localStorage-ából jönnek; a hívások
 * közvetlenül a szolgáltatóhoz mennek (kulcs nem hagyja el a böngészőt). */

import { LOCAL_DEFAULTS, PROVIDERS } from './constants';
import { loadDynModels, loadKeys, loadSettings, saveDynModels } from './storage';

export type ChatRole = 'system' | 'user' | 'assistant';
export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export function getKeys(): Record<string, string> {
  return loadKeys();
}

export function localBase(): string {
  const s = loadSettingsLight();
  return s.localUrl || LOCAL_DEFAULTS[s.localType] || LOCAL_DEFAULTS.lmstudio;
}

// Könnyű beállítás-olvasás a helyi modell alapcíméhez
function loadSettingsLight(): { localType: string; localUrl: string } {
  try {
    const s = loadSettings();
    return { localType: s.localType, localUrl: s.localUrl };
  } catch {
    return { localType: 'lmstudio', localUrl: '' };
  }
}

// Emberi olvasatú hálózati hibamagyarázat (CORS, kapcsolat stb.)
export function netHelp(url: string, e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  const host = (() => {
    try {
      return new URL(url).host;
    } catch {
      return url;
    }
  })();
  return `Nem sikerült elérni: ${host} (${msg}). Ha a böngésző konzolban CORS-hiba látszik, az a szolgáltató oldalvédelme — próbálj kulcsos szolgáltatót (pl. OpenRouter, Mistral, Groq) vagy helyi modellt.`;
}

export async function loadScript(src: string): Promise<void> {
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => res();
    s.onerror = () => rej(new Error('Nem tölthető: ' + src));
    document.head.appendChild(s);
  });
}

// Puter — fiókkal, kulcs nélkül
async function ensurePuterSignedIn(): Promise<void> {
  const w = window as unknown as { puter?: { auth?: { isSignedIn?: () => boolean; signIn?: () => Promise<void> } } };
  if (w.puter?.auth?.isSignedIn?.()) return;
  if (w.puter?.auth?.signIn) await w.puter.auth.signIn();
}

function toGoogleParts(content: string): { text: string }[] {
  return [{ text: content }];
}

export interface CallOpts {
  signal?: AbortSignal;
  openrouterTitle?: string;
}

export async function callProvider(
  pid: string,
  model: string,
  msgs: ChatMessage[],
  signal?: AbortSignal
): Promise<string> {
  const P = PROVIDERS[pid];
  if (!P) throw new Error('Ismeretlen szolgáltató: ' + pid);

  if (pid === 'puter') {
    await loadScript('https://js.puter.com/v2/');
    await ensurePuterSignedIn();
    const w = window as unknown as {
      puter?: { ai: { chat: (m: unknown, o?: unknown) => Promise<unknown> } };
    };
    if (!w.puter?.ai?.chat) throw new Error('A Puter.js nem töltődött be');
    const flat = msgs.map(({ role, content }) => ({ role, content }));
    const r = await w.puter.ai.chat(flat, { model });
    const c = (r as { message?: { content?: unknown } })?.message?.content ?? r;
    const out =
      typeof c === 'string'
        ? c
        : Array.isArray(c)
          ? c.map((x) => (typeof x === 'object' && x && 'text' in x ? String((x as { text: string }).text) : '')).join('')
          : '';
    if (!out) throw new Error('Üres válasz');
    return out;
  }

  const key = getKeys()[pid] || '';
  if (P.key && !key) throw new Error('Nincs API-kulcs megadva — add meg a Beállításokban');

  let url: string;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  let body: unknown;

  if (pid === 'google') {
    const sys = msgs.find((m) => m.role === 'system');
    url = `${P.base}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
    body = {
      systemInstruction: sys ? { parts: [{ text: sys.content }] } : undefined,
      contents: msgs
        .filter((m) => m.role !== 'system')
        .map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: toGoogleParts(m.content) })),
      generationConfig: { maxOutputTokens: 8192, temperature: 0.7 },
    };
  } else {
    url = (pid === 'local' ? localBase() : P.base) + '/chat/completions';
    if (P.key) headers.Authorization = 'Bearer ' + key;
    if (pid === 'openrouter') {
      headers['HTTP-Referer'] = location.origin.startsWith('http') ? location.origin : 'https://localhost';
      headers['X-Title'] = 'Kodstudio';
    }
    body = { model, messages: msgs, temperature: 0.7, max_tokens: 4096 };
  }

  let r: Response;
  try {
    r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal });
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') throw e;
    throw new Error(netHelp(url, e));
  }
  const txt = await r.text();
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${txt.slice(0, 300)}`);
  let d: {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
    choices?: { message?: { content?: string } }[];
  };
  try {
    d = JSON.parse(txt);
  } catch {
    throw new Error('A válasz nem értelmezhető JSON: ' + txt.slice(0, 200));
  }
  const out =
    pid === 'google'
      ? (d.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('')
      : d.choices?.[0]?.message?.content;
  if (!out) throw new Error('Üres válasz');
  return out;
}

// Dinamikus modelllista-lekérdezés (OpenAI-kompatibilis /models végpont)
export async function fetchModels(pid: string): Promise<[string, string][]> {
  const P = PROVIDERS[pid];
  if (!P || !P.base) throw new Error('Ennél a szolgáltatónál nincs dinamikus modelllista');
  const key = getKeys()[pid] || '';
  if (P.key && !key) throw new Error('Nincs API-kulcs megadva');

  let url: string;
  const headers: Record<string, string> = {};
  if (pid === 'google') {
    url = `${P.base}/models?key=${encodeURIComponent(key)}`;
  } else {
    url = (pid === 'local' ? localBase() : P.base) + '/models';
    if (P.key) headers.Authorization = 'Bearer ' + key;
    if (pid === 'openrouter') headers['X-Title'] = 'Kodstudio';
  }

  let r: Response;
  try {
    r = await fetch(url, { headers });
  } catch (e) {
    throw new Error(netHelp(url, e));
  }
  if (!r.ok) throw new Error('HTTP ' + r.status + ' (' + url + ')');
  const d = (await r.json()) as {
    data?: { id?: string; name?: string }[];
    models?: { name?: string; displayName?: string }[];
  };
  const list: [string, string][] =
    pid === 'google'
      ? (d.models || [])
          .filter((m) => m.name && String(m.name).includes('generateContent'))
          .map((m) => [String(m.name).replace('models/', ''), m.displayName || String(m.name)])
      : (d.data || [])
          .filter((m) => m.id)
          .map((m) => [String(m.id), String(m.name || m.id)]);
  if (!list.length) throw new Error('A szolgáltató nem adott vissza modellt');
  const dyn = loadDynModels();
  dyn[pid] = list;
  saveDynModels(dyn);
  return list;
}

// Tartalék mód sorrendje: kiválasztott modell, majd a kedvencek sorban
export function fallbackOrder(pid: string, selectedModel: string): string[] {
  const dyn = loadDynModels()[pid] || [];
  const base = PROVIDERS[pid]?.models || [];
  const all = [...base, ...dyn] as [string, string, ...unknown[]][];
  const order = selectedModel ? [selectedModel] : [];
  for (const [id] of all) if (!order.includes(id)) order.push(id);
  // kedvencek előre sorolása az ismert modellek közül (a kiválasztott után)
  const favs: string[] = [];
  try {
    const s = loadSettings();
    for (const [k, v] of Object.entries(s.info || {})) {
      const [p, m] = k.split('::');
      if (p === pid && v.fav && !order.includes(m)) favs.push(m);
    }
  } catch {
    /* nincs kedvenc */
  }
  return [...order, ...favs];
}

// Modell-teszt (rövid hívás) — az eredmény a modelllistában ✅/❌ jellel jelenik meg
export async function testModel(
  pid: string,
  model: string,
  codeTest: boolean,
  signal?: AbortSignal
): Promise<string> {
  const prompt = codeTest
    ? 'Írj egy rövid JavaScript-függvényt, amely visszaad két szám összegét. Csak a kód.'
    : 'Válaszolj egyetlen rövid mondattal: működsz?';
  return callProvider(pid, model, [
    { role: 'system', content: 'Röviden, magyarul válaszolj.' },
    { role: 'user', content: prompt },
  ], signal);
}
