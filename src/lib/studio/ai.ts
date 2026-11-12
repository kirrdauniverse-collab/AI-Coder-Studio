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

// Pollinations-specifikus magyarázat: kulcs nélkül a Cloudflare Turnstile
// gyakran 403-cal blokkolja a hívást — az ingyenes kulccsal ez megbízhatóan megy.
function pollinationsHelp(status: number, txt: string): string {
  if (status === 403 && /turnstile/i.test(txt)) {
    return 'A Pollinations kulcs nélkül most Cloudflare-Turnstile ellenőrzést kíván (HTTP 403). Adj meg egy ingyenes API-kulcsot a Beállításokban (auth.pollinations.ai) — a kulccsal a hívások és a modelllista megbízhatóan működnek, vagy válts másik szolgáltatóra.';
  }
  if (status === 402 || status === 429) {
    return 'A Pollinations kvótája elfogyott ennél a modellnél (HTTP ' + status + '). Válts modellt/szolgáltatót, vagy adj meg ingyenes API-kulcsot a Beállításokban (auth.pollinations.ai).';
  }
  return 'HTTP ' + status + ': ' + txt.slice(0, 200);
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
interface PuterGlobal {
  auth?: {
    isSignedIn?: () => boolean;
    signIn?: () => Promise<unknown>;
    signOut?: () => void;
    getUser?: () => Promise<{ username?: string; email?: string }>;
  };
  ai?: {
    chat?: (m: unknown, o?: unknown) => Promise<unknown>;
    listModels?: () => Promise<unknown>;
  };
}

function puterGlobal(): PuterGlobal {
  return (window as unknown as { puter?: PuterGlobal }).puter || {};
}

async function ensurePuterReady(): Promise<PuterGlobal> {
  await loadScript('https://js.puter.com/v2/');
  const p = puterGlobal();
  if (!p.ai?.chat) throw new Error('A Puter.js nem töltődött be');
  return p;
}

// Bejelentkezés állapota és funkciói a Beállításoknak és az AI-panelnek
export async function puterSignedIn(): Promise<boolean> {
  try {
    await ensurePuterReady();
    return !!puterGlobal().auth?.isSignedIn?.();
  } catch {
    return false;
  }
}

export async function puterSignIn(): Promise<string> {
  const p = await ensurePuterReady();
  if (!p.auth?.isSignedIn?.()) {
    if (!p.auth?.signIn) throw new Error('A Puter bejelentkezés nem elérhető');
    await p.auth.signIn();
  }
  const u = p.auth?.getUser ? await p.auth.getUser() : undefined;
  return u?.username || u?.email || 'bejelentkezve';
}

export async function puterSignOut(): Promise<void> {
  const p = await ensurePuterReady();
  p.auth?.signOut?.();
}

export async function puterUser(): Promise<string> {
  try {
    const p = await ensurePuterReady();
    if (!p.auth?.isSignedIn?.()) return '';
    const u = p.auth?.getUser ? await p.auth.getUser() : undefined;
    return u?.username || u?.email || 'bejelentkezve';
  } catch {
    return '';
  }
}

function toGoogleParts(content: string): { text: string }[] {
  return [{ text: content }];
}

export interface CallOpts {
  signal?: AbortSignal;
  openrouterTitle?: string;
}

/** SSE (server-sent events) egy sorának kinyerése: a "data: {...}" sorból a
 *  delta-tartalom. Nem JSON / [DONE] / üres sor esetén üres stringet ad.
 *  Exportálva az egységtesztekhez. */
export function sseDelta(line: string): string {
  const t = line.trim();
  if (!t.startsWith('data:')) return '';
  const d = t.slice(5).trim();
  if (!d || d === '[DONE]') return '';
  try {
    const j = JSON.parse(d) as { choices?: { delta?: { content?: string }; message?: { content?: string } }[] };
    return j.choices?.[0]?.delta?.content || '';
  } catch {
    return '';
  }
}

/** Streaming-visszahívás: minden megérkező darab után meghívódik a
 *  EDDIGI teljes szöveggel. A Google- és Puter-ág most még nem streamel
 *  (ott a teljes válasz egyszerre érkezik). */
export type OnDelta = (fullSoFar: string) => void;

export async function callProvider(
  pid: string,
  model: string,
  msgs: ChatMessage[],
  signal?: AbortSignal,
  onDelta?: OnDelta
): Promise<string> {
  const P = PROVIDERS[pid];
  if (!P) throw new Error('Ismeretlen szolgáltató: ' + pid);

  if (pid === 'puter') {
    const p = await ensurePuterReady();
    if (!p.auth?.isSignedIn?.()) {
      if (!p.auth?.signIn) throw new Error('A Puter bejelentkezés nem elérhető');
      await p.auth.signIn();
    }
    const flat = msgs.map(({ role, content }) => ({ role, content }));
    // A Puter.js chat nem fogad abort jelet — Promise.race-szel a megszakítás
    // azonnal jelez a felhasználónak (a háttérben futó hívás eredménye eldobódik).
    const chatP = p.ai!.chat!(flat, { model });
    const r =
      signal
        ? await Promise.race([
            chatP,
            new Promise<never>((_, rej) =>
              signal.addEventListener('abort', () => rej(new DOMException('Megszakítva', 'AbortError')), { once: true })
            ),
          ])
        : await chatP;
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
  // opcionális kulcsú szolgáltatóknál (pl. Pollinations) a kulcs, ha meg van adva, magasabb limiteket/több modellt ad
  const useKey = !!key && (P.key || !!P.optKey);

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
    if (useKey) headers.Authorization = 'Bearer ' + key;
    if (pid === 'openrouter') {
      headers['HTTP-Referer'] = location.origin.startsWith('http') ? location.origin : 'https://localhost';
      headers['X-Title'] = 'Kodstudio';
    }
    body = { model, messages: msgs, temperature: 0.7, max_tokens: 4096 };
    if (pid === 'pollinations') {
      // referrer: a Pollinations névtelen szintjén jobb limiteket ad
      (body as Record<string, unknown>).referrer = 'ai-coder-studio';
    }
    // Streaming (SSE) az OpenAI-kompatibilis ágon, ha a hívó kér riszket.
    // A Google-ág fent, a Puter-ág szintén nem támogatja — ott teljes válasz jön.
    if (onDelta) (body as Record<string, unknown>).stream = true;
  }

  let r: Response;
  try {
    r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal });
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') throw e;
    throw new Error(netHelp(url, e));
  }

  // Streaming-válasz kiolvasása (SSE), ha kértük ÉS a szolgáltató valóban SSE-t ad.
  // Ha a válasz mégis sima JSON (nem támogatja a streamet), a sima úton megy tovább.
  if (onDelta && r.ok && r.body) {
    const ct = (r.headers.get('content-type') || '').toLowerCase();
    if (ct.includes('text/event-stream')) {
      const reader = r.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      let full = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop() || '';
        for (const line of lines) {
          const delta = sseDelta(line);
          if (delta) {
            full += delta;
            onDelta(full);
          }
        }
      }
      if (!full) throw new Error('Üres válasz');
      return full;
    }
  }

  const txt = await r.text();
  if (!r.ok) {
    throw new Error(pid === 'pollinations' ? pollinationsHelp(r.status, txt) : `HTTP ${r.status}: ${txt.slice(0, 300)}`);
  }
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
  if (!P) throw new Error('Ismeretlen szolgáltató');

  // Puter — élő modellkatalógus a Puter.js-ből (kulcs nélkül is működik)
  if (pid === 'puter') {
    const p = await ensurePuterReady();
    if (!p.ai?.listModels) throw new Error('A Puter modellkatalógusa nem elérhető');
    const raw = await p.ai.listModels();
    const arr: unknown[] = Array.isArray(raw)
      ? raw
      : Array.isArray((raw as { models?: unknown[] })?.models)
        ? (raw as { models: unknown[] }).models
        : [];
    const list: [string, string][] = [];
    const seen = new Set<string>();
    for (const m of arr) {
      const o = m as { id?: string; model_id?: string; provider?: string; name?: string; aliases?: string[] };
      const id = o?.id || o?.model_id;
      if (!id || seen.has(id)) continue;
      seen.add(id);
      list.push([String(id), String(o.provider ? o.provider + ' · ' : '') + String(o.name || o.aliases?.[0] || id)]);
    }
    if (!list.length) throw new Error('A Puter nem adott vissza modellt');
    const dyn = loadDynModels();
    dyn[pid] = list;
    saveDynModels(dyn);
    return list;
  }

  if (!P.base) throw new Error('Ennél a szolgáltatónál nincs dinamikus modelllista');
  const key = getKeys()[pid] || '';
  if (P.key && !key) throw new Error('Nincs API-kulcs megadva');

  let url: string;
  const headers: Record<string, string> = {};
  const urlsToTry: string[] = [];
  if (pid === 'google') {
    url = `${P.base}/models?key=${encodeURIComponent(key)}`;
    urlsToTry.push(url);
  } else {
    url = (pid === 'local' ? localBase() : P.base) + '/models';
    if ((P.key || P.optKey) && key) headers.Authorization = 'Bearer ' + key;
    if (pid === 'openrouter') headers['X-Title'] = 'Kodstudio';
    urlsToTry.push(url);
    // Pollinations: az OpenAI-kompatibilis lista mellett a sima /models is megpróbálható
    if (pid === 'pollinations' && url !== 'https://text.pollinations.ai/models') {
      urlsToTry.push('https://text.pollinations.ai/models');
    }
  }

  let r: Response | null = null;
  let lastStatus = 0;
  let lastBody = '';
  for (const u of urlsToTry) {
    try {
      const res = await fetch(u, { headers });
      if (res.ok) {
        r = res;
        url = u;
        break;
      }
      lastStatus = res.status;
      lastBody = (await res.text()).slice(0, 300);
    } catch (e) {
      lastBody = e instanceof Error ? e.message : String(e);
    }
  }
  if (!r) {
    if (pid === 'pollinations') throw new Error(pollinationsHelp(lastStatus || 0, lastBody));
    throw new Error('HTTP ' + (lastStatus || '—') + ' (' + url + ') ' + lastBody.slice(0, 120));
  }
  let d: unknown;
  try {
    d = await r.json();
  } catch {
    throw new Error('A válasz nem értelmezhető JSON');
  }
  // Két formátum: {data:[{id,...}]} (OpenAI) vagy sima tömb [{name,...}] (pl. Pollinations /models)
  const g = d as {
    data?: { id?: string; name?: string }[];
    models?: { name?: string; displayName?: string }[];
  };
  const flat = Array.isArray(d) ? (d as { name?: string; id?: string; description?: string }[]) : g.data || [];
  const list: [string, string][] =
    pid === 'google'
      ? (g.models || [])
          .filter((m) => m.name && String(m.name).includes('generateContent'))
          .map((m) => [String(m.name).replace('models/', ''), m.displayName || String(m.name)])
      : (
          flat as { name?: string; id?: string; description?: string }[]
        )
          .map((m) => m.id || m.name)
          .filter((id): id is string => !!id)
          .map((id) => {
            const o = flat.find((x) => (x.id || x.name) === id) as { description?: string; name?: string } | undefined;
            return [id, o?.description || o?.name || id] as [string, string];
          });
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
