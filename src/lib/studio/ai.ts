/* Kódstúdió — AI-hívó réteg
 * OpenAI-kompatibilis chat/completions + Google Gemini + Puter + Pollinations.
 * A kulcsok kizárólag a böngésző localStorage-ából jönnek; a hívások
 * közvetlenül a szolgáltatóhoz mennek (kulcs nem hagyja el a böngészőt). */

import { LOCAL_DEFAULTS, PROVIDERS } from './constants';
import { loadDynModels, loadKeys, loadSettings, saveDynModels } from './storage';
import {
  TEST_PROMPTS,
  VISION_TEST_PNG_DATAURL,
  assertImageDataUrl,
  classifyModel,
  extractGoogleImageDataUrl,
  extractImagenDataUrl,
  extractOpenAiImageDataUrl,
  googleImageRoute,
  isImageGenerationModel,
  parseGoogleModels,
  parseOpenAiCompatModels,
  parsePollinationsClassicModels,
  pollinationsImageModelParam,
  puterBareModel,
  type ModelCategory,
  type ModelEntry,
} from './model-select';

export type ChatRole = 'system' | 'user' | 'assistant';
export type ContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } };
export interface ChatMessage {
  role: ChatRole;
  content: string | ContentPart[];
}

/** Részletes AI-válasz: a szöveg mellett a csonkolás ténye is látszik.
 *  Korábban a tokenlimitnél félbevágott válasz némán érkezett, és a fél
 *  kód beillesztődött a szerkesztőbe. (1. kör, 4. tétel) */
export interface ProviderReply {
  text: string;
  truncated: boolean;
  finishReason?: string;
  /** Őszinte megjegyzés a hívásról (pl. egyenleg miatt kisebb limittel
   *  újrapróbáltunk) — a felület a válasz mellé teszi, nem hallgatja el. */
  note?: string;
}

export const TRUNCATION_NOTICE =
  '\n\n⚠️ **A válasz elérte a kimeneti tokenlimitet, ezért csonkolt lehet.** A kód vége hiányozhat — kérd meg a modellt a folytatásra, vagy válts nagyobb limitű szolgáltatóra/modellre.';

/** Szolgáltatónkénti kimeneti tokenlimit (constants: maxTokens).
 *  Ahol a szolgáltató alacsonyabb plafont szab (pl. GLM/Kimi/HF/Pollinations),
 *  ott marad a konzervatív 4096, hogy ne törjön el a hívás. */
export function maxTokensFor(pid: string): number {
  return PROVIDERS[pid]?.maxTokens || 4096;
}

/** Hosszú szöveg korlátozása a közepének kivágásával, jelöléssel.
 *  Workflow-kontextus és projektkód promptba tételekor használjuk, hogy
 *  a kontextus ne nőjön korlátlanul lépésről lépésre. */
export function boundTextMiddle(text: string, maxChars: number, label = 'szöveg'): string {
  if (text.length <= maxChars) return text;
  const head = Math.floor(maxChars * 0.4);
  const tail = maxChars - head;
  const cut = text.length - head - tail;
  return (
    text.slice(0, head) +
    `\n\n[… ${label} rövidítve: ${cut} karakter kihagyva a kontextuskorlát miatt …]\n\n` +
    text.slice(text.length - tail)
  );
}

export const WF_CONTEXT_MAX_CHARS = 24000;
export const WF_CODE_MAX_CHARS = 30000;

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

// Pollinations-specifikus magyarázat (2026-12-15 élő ellenőrzés alapján):
// a gen.pollinations.ai/v1 chat kulcs nélkül 401-et ad, a régi névtelen
// modell 400-at (hibás alias), az elavult modellnevek 404-et. Kulccsal is
// jöhet 401 (érvénytelen/lejárt kulcs vagy elfogyott egyenleg) — ilyenkor
// nem azt mondjuk, hogy „adj meg kulcsot”, hiszen már meg van adva.
export function pollinationsHelp(status: number, txt: string, hasKey = false): string {
  if (status === 401) {
    return hasKey
      ? 'A Pollinations elutasította a megadott API-kulcsot (HTTP 401) — a kulcs érvénytelen/lejárt lehet, vagy elfogyott az egyenleg (pollen). Ellenőrizd a kulcsot a Beállításokban (auth.pollinations.ai), vagy válts modellt/szolgáltatót. (A képgenerálás kulcs nélkül is működik.)'
      : 'A Pollinations szöveg/kódgeneráláshoz API-kulcsot kér (HTTP 401). Ingyenes kulcs: auth.pollinations.ai — másold be a Beállításokba, majd a ⟳ gombbal frissítsd a modelllistát. (A képgenerálás kulcs nélkül is működik.)';
  }
  if (status === 403 && /turnstile/i.test(txt)) {
    return 'A Pollinations kulcs nélkül most Cloudflare-Turnstile ellenőrzést kíván (HTTP 403). Adj meg egy ingyenes API-kulcsot a Beállításokban (auth.pollinations.ai) — a kulccsal a hívások és a modelllista megbízhatóan működnek, vagy válts másik szolgáltatóra.';
  }
  if (status === 402 || status === 429) {
    return 'A Pollinations kvótája elfogyott ennél a modellnél (HTTP ' + status + '). Válts modellt/szolgáltatót, vagy adj meg ingyenes API-kulcsot a Beállításokban (auth.pollinations.ai).';
  }
  if (status === 400 || status === 404) {
    return 'A Pollinations nem ismeri ezt a modellt (HTTP ' + status + ') — valószínűleg elavult a modellista. Frissítsd a ⟳ gombbal (kulcs megadása után), vagy válassz másik modellt. Részlet: ' + txt.slice(0, 160);
  }
  return 'HTTP ' + status + ': ' + txt.slice(0, 200);
}

/** Pollinations egyenleg-üzenet felismerése HTTP 200-as tartalomban.
 *  Csak rövid, egyértelmű szolgáltatói üzenetre igaz — valódi hosszú
 *  modellválasz, ami történetesen egyenlegről szól, nem bukik el rajta. */
export function isPollinationsBalanceMessage(text: string): boolean {
  const t = (text || '').trim();
  if (!t || t.length > 600) return false;
  return /^this request needs\b/i.test(t) && /balance/i.test(t);
}

/** Pollinations /v1/models válasz szűrése a használható modellekre.
 *  A nyers lista (2026-12-15: 198 tétel) hang-, embedding- és közösségi
 *  modelleket is tartalmaz — ezek csak félrevezetnének. Marad: nem-közösségi
 *  szöveg- ÉS képi modell (kategóriával), nem „down" állapotú, hang-/
 *  őrző-/zenei modell nélkül. Címke: title, ha van. */
export function parsePollinationsModels(d: unknown): ModelEntry[] {
  const data = (d as { data?: unknown[] })?.data;
  if (!Array.isArray(data)) return [];
  const out: ModelEntry[] = [];
  const seen = new Set<string>();
  for (const m of data) {
    const o = m as {
      id?: string;
      title?: string;
      category?: string;
      community?: boolean;
      health?: { status?: string };
    };
    const id = o?.id;
    if (!id || seen.has(id)) continue;
    if (o.category !== 'text' && o.category !== 'image') continue;
    if (o.community || id.startsWith('community/')) continue;
    if (o.health?.status === 'down') continue;
    if (/audio|midijourney|qwen3guard/i.test(id)) continue;
    seen.add(id);
    out.push([id, o.title ? o.title + ' (Pollinations)' : id, classifyModel(id, o.category)]);
  }
  return out;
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
    txt2img?: (prompt: string, o?: unknown) => Promise<unknown>;
  };
}

function puterGlobal(): PuterGlobal {
  return (window as unknown as { puter?: PuterGlobal }).puter || {};
}

let puterLoadPromise: Promise<PuterGlobal> | null = null;

async function ensurePuterReady(): Promise<PuterGlobal> {
  const existing = puterGlobal();
  if (existing.ai?.chat) return existing;
  if (!puterLoadPromise) {
    /* A Puter SDK harmadik féltől származó szkript, amely az app originjén
     * fut, ezért technikailag hozzáférhet a localStorage-hoz. Csak kifejezett
     * felhasználói műveletre és megerősítés után töltjük be; a Beállítások
     * megnyitása önmagában nem indíthatja el. */
    if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
      const ok = window.confirm(
        'A Puter külső szkriptje az alkalmazás oldalán fut, ezért hozzáférhet a böngészőben tárolt API-kulcsokhoz is. Csak akkor folytasd, ha megbízol a Puterben. Betöltsük?'
      );
      if (!ok) throw new Error('A Puter betöltését nem engedélyezted');
    }
    puterLoadPromise = loadScript('https://js.puter.com/v2/')
      .then(() => {
        const p = puterGlobal();
        if (!p.ai?.chat) throw new Error('A Puter.js nem töltődött be');
        return p;
      })
      .catch((e) => {
        puterLoadPromise = null;
        throw e;
      });
  }
  return puterLoadPromise;
}

// Bejelentkezés állapota és funkciói a Beállításoknak és az AI-panelnek
export async function puterSignedIn(): Promise<boolean> {
  try {
    /* Állapotlekérdezés nem tölthet be külső szkriptet. */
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
    /* Állapotlekérdezés nem tölthet be külső szkriptet. */
    const p = puterGlobal();
    if (!p.auth?.isSignedIn?.()) return '';
    const u = p.auth?.getUser ? await p.auth.getUser() : undefined;
    return u?.username || u?.email || 'bejelentkezve';
  } catch {
    return '';
  }
}

/** Üzenettartalom Google Gemini formátumra: szöveg → text rész,
 *  kép (dataURL) → inlineData rész. Korábban a kép-csatolmány tömbje
 *  szövegmezőbe került, és a látó modell elhasalt rajta. (1. kör, 7. tétel) */
export function toGoogleParts(
  content: string | ContentPart[]
): ({ text: string } | { inlineData: { mimeType: string; data: string } })[] {
  if (typeof content === 'string') return [{ text: content }];
  const parts: ({ text: string } | { inlineData: { mimeType: string; data: string } })[] = [];
  for (const part of content) {
    if (part.type === 'text') {
      if (part.text) parts.push({ text: part.text });
    } else if (part.type === 'image_url') {
      const m = /^data:([^;,]+);base64,([\s\S]*)$/.exec(part.image_url.url);
      if (m) parts.push({ inlineData: { mimeType: m[1], data: m[2] } });
      else parts.push({ text: '[Csatolt kép: ' + part.image_url.url.slice(0, 80) + ']' });
    }
  }
  return parts.length ? parts : [{ text: '' }];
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
/** SSE sorból a finish_reason kinyerése (csonkolás-érzékeléshez).
 *  'length' = tokenlimit miatt vágódott félbe a válasz. */
export function sseFinishReason(line: string): string {
  const t = line.trim();
  if (!t.startsWith('data:')) return '';
  const d = t.slice(5).trim();
  if (!d || d === '[DONE]') return '';
  try {
    const j = JSON.parse(d) as { choices?: { finish_reason?: string }[] };
    return j.choices?.[0]?.finish_reason || '';
  } catch {
    return '';
  }
}

export type OnDelta = (fullSoFar: string) => void;

export async function callProviderDetailed(
  pid: string,
  model: string,
  msgs: ChatMessage[],
  signal?: AbortSignal,
  onDelta?: OnDelta,
  internal?: { maxTokens?: number; attempt429?: number; retryWaitScale?: number }
): Promise<ProviderReply> {
  const P = PROVIDERS[pid];
  if (!P) throw new Error('Ismeretlen szolgáltató: ' + pid);
  // Pollinations egyenleg: a kérés a max_tokens alapján foglal egyenleget,
  // ezért alacsony egyenlegnél a nagy limit azonnal elhasal, kisebb limittel
  // viszont átmegy (2026-12-15 Mario-futás). Ilyenkor felezve újrapróbálunk
  // 1024-ig, és a válasz jegyzetben jelzi — nem némán rövidítünk.
  const currentMaxTokens = internal?.maxTokens ?? maxTokensFor(pid);
  const retrySmaller = async (): Promise<ProviderReply | null> => {
    if (pid !== 'pollinations' || onDelta || currentMaxTokens <= 1024) return null;
    const smaller = Math.max(1024, Math.floor(currentMaxTokens / 2));
    const r = await callProviderDetailed(pid, model, msgs, signal, onDelta, { maxTokens: smaller });
    return {
      ...r,
      note:
        `⚠️ A Pollinations egyenlege a ${currentMaxTokens} tokenes kimeneti limithez kevés volt, ` +
        `ezért ${smaller} tokenes limittel próbáltam újra — a válasz rövidebb vagy csonkolt lehet.` +
        (r.note ? '\n' + r.note : ''),
    };
  };
  // Képgenerátor modell chatben nem használható — őszinte jelzés, nem néma hiba
  if (isImageGenerationModel(model)) {
    throw new Error(
      'Ez képgenerátor modell (' + model + '), chat/kódgenerálásra nem alkalmas. Képteszthez használd a Képteszt gombot, kódhoz válassz szöveg/kód modellt.'
    );
  }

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
    // A Puter nem ad finish_reason-t — csonkolás ott nem érzékelhető.
    return { text: out, truncated: false };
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
    // Kulcs fejlécben, nem URL-ben (naplókba/előzményekbe ne kerüljön).
    url = `${P.base}/models/${encodeURIComponent(model)}:generateContent`;
    headers['x-goog-api-key'] = key;
    body = {
      systemInstruction: sys
        ? { parts: [{ text: typeof sys.content === 'string' ? sys.content : sys.content.map((c) => (c.type === 'text' ? c.text : '')).join('') }] }
        : undefined,
      contents: msgs
        .filter((m) => m.role !== 'system')
        .map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: toGoogleParts(m.content) })),
      generationConfig: { maxOutputTokens: maxTokensFor(pid), temperature: 0.7 },
    };
  } else {
    url = (pid === 'local' ? localBase() : P.base) + '/chat/completions';
    if (useKey) headers.Authorization = 'Bearer ' + key;
    if (pid === 'openrouter') {
      const origin = typeof location !== 'undefined' ? location.origin : '';
      headers['HTTP-Referer'] = origin.startsWith('http') ? origin : 'https://localhost';
      headers['X-Title'] = 'Kodstudio';
    }
    body = { model, messages: msgs, temperature: 0.7, max_tokens: internal?.maxTokens ?? maxTokensFor(pid) };
    // Pollinations: a gen.pollinations.ai/v1 szabványos OpenAI-kompatibilis
    // payloadot vár — a régi névtelen szint „referrer" mezőjét már nem
    // küldjük, mert az ismeretlen mező hibát okozhat.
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
      let finishReason = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop() || '';
        for (const line of lines) {
          const fr = sseFinishReason(line);
          if (fr) finishReason = fr;
          const delta = sseDelta(line);
          if (delta) {
            full += delta;
            onDelta(full);
          }
        }
      }
      if (!full) throw new Error('Üres válasz');
      return { text: full, truncated: finishReason === 'length', finishReason: finishReason || undefined };
    }
  }

  const txt = await r.text();
  if (!r.ok) {
    // Általános 429 (rate limit): várakozás és újrapróbálás, max 2×.
    // A workflow lépései egymás után hívnak — ingyenes szinteken (pl.
    // Mistral) egyetlen 429 korábban az egész futást megállította
    // (2026-12-15 Mario-futás). A várakozás a Retry-After fejlécet
    // követi, különben 20/40 mp; a válasz jegyzetben jelzi.
    if (r.status === 429 && pid !== 'pollinations' && (internal?.attempt429 ?? 0) < 2) {
      const attempt = internal?.attempt429 ?? 0;
      const headerWait = Number(r.headers.get('retry-after'));
      // A 0-s Retry-After nem jelent azonnali újrapróbálhatóságot (Mistral
      // ingyenes szint: a korlátablak hosszabb) — ilyenkor a saját
      // 20/40 mp-es ütemezés dönt.
      const baseWaitS = Number.isFinite(headerWait) && headerWait > 0 ? Math.min(headerWait, 60) : (attempt + 1) * 20;
      const waitS = baseWaitS * (internal?.retryWaitScale ?? 1);
      await new Promise<void>((res, rej) => {
        if (signal?.aborted) return rej(new DOMException('Megszakítva', 'AbortError'));
        const t = setTimeout(res, waitS * 1000);
        signal?.addEventListener('abort', () => { clearTimeout(t); rej(new DOMException('Megszakítva', 'AbortError')); }, { once: true });
      });
      const retried = await callProviderDetailed(pid, model, msgs, signal, onDelta, {
        ...internal,
        attempt429: attempt + 1,
      });
      return {
        ...retried,
        note:
          `⚠️ A szolgáltató rate limitet jelzett (HTTP 429), ${waitS} mp várakozás után újrapróbáltam.` +
          (retried.note ? '\n' + retried.note : ''),
      };
    }
    if (pid === 'pollinations' && (r.status === 402 || r.status === 429)) {
      const retried = await retrySmaller().catch(() => null);
      if (retried) return retried;
    }
    throw new Error(pid === 'pollinations' ? pollinationsHelp(r.status, txt, !!key) : `HTTP ${r.status}: ${txt.slice(0, 300)}`);
  }
  let d: {
    candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
    choices?: { message?: { content?: string }; finish_reason?: string }[];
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
  // Pollinations: elfogyott egyenlegnél HTTP 200-ban, tartalomként jön az
  // egyenleg-üzenet („This request needs $… Quest balance…”) — ez nem
  // modellválasz, hanem kvótahiba, és sosem kerülhet kód/manuscript helyére
  // (2026-12-15 élő próba 16384 max_tokens-szal).
  if (pid === 'pollinations' && isPollinationsBalanceMessage(out)) {
    const retried = await retrySmaller().catch(() => null);
    if (retried) return retried;
    throw new Error(
      'A Pollinations egyenlege nem elég ehhez a kéréshez (HTTP 200-ban jött egyenleg-üzenet, nem modellválasz). Válts olcsóbb modellt, vagy tölts fel egyenleget: enter.pollinations.ai. Részlet: ' +
        out.slice(0, 200)
    );
  }
  const finishReason = pid === 'google' ? d.candidates?.[0]?.finishReason : d.choices?.[0]?.finish_reason;
  return {
    text: out,
    truncated: finishReason === 'length' || finishReason === 'MAX_TOKENS',
    finishReason: finishReason || undefined,
  };
}

/** Kompatibilis burkoló: csak a szöveget adja, de csonkolásnál a
 *  figyelmeztetés a szöveg végére kerül — sosem némán félbevágott válasz. */
export async function callProvider(
  pid: string,
  model: string,
  msgs: ChatMessage[],
  signal?: AbortSignal,
  onDelta?: OnDelta
): Promise<string> {
  const r = await callProviderDetailed(pid, model, msgs, signal, onDelta);
  return (r.truncated ? r.text + TRUNCATION_NOTICE : r.text) + (r.note ? '\n\n' + r.note : '');
}

// Dinamikus modelllista-lekérdezés (élő lista, kategóriával).
// Hiba esetén a hívó a beépített statikus listát használja tovább
// (tartalék), a hiba pedig őszintén megjelenik — nincs néma fallback.
export async function fetchModels(pid: string): Promise<ModelEntry[]> {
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
    const list: ModelEntry[] = [];
    const seen = new Set<string>();
    for (const m of arr) {
      const o = m as { id?: string; model_id?: string; provider?: string; name?: string; aliases?: string[] };
      const id = o?.id || o?.model_id;
      if (!id || seen.has(id)) continue;
      seen.add(id);
      list.push([
        String(id),
        String(o.provider ? o.provider + ' · ' : '') + String(o.name || o.aliases?.[0] || id),
        classifyModel(String(id)),
      ]);
    }
    if (!list.length) throw new Error('A Puter nem adott vissza modellt');
    const dyn = loadDynModels();
    dyn[pid] = list;
    saveDynModels(dyn);
    return list;
  }

  if (!P.base && pid !== 'local') throw new Error('Ennél a szolgáltatónál nincs dinamikus modelllista');
  const key = getKeys()[pid] || '';
  if (P.key && !key) throw new Error('Nincs API-kulcs megadva — add meg a Beállításokban, utána frissítsd a listát');

  const headers: Record<string, string> = {};
  let url: string;
  if (pid === 'google') {
    url = `${P.base}/models?pageSize=200`;
    headers['x-goog-api-key'] = key;
  } else {
    url = (pid === 'local' ? localBase() : P.base) + '/models';
    if ((P.key || P.optKey) && key) headers.Authorization = 'Bearer ' + key;
    if (pid === 'openrouter') headers['X-Title'] = 'Kodstudio';
  }

  let r: Response;
  try {
    r = await fetch(url, { headers });
  } catch (e) {
    // Pollinations: hálózati hiba esetén a klasszikus lista a tartalék
    // (címkézve). Kulcshibánál nincs tartalék — ott őszinte hiba jár.
    if (pid === 'pollinations') {
      const classic = await fetchPollinationsClassicModels().catch(() => null);
      if (classic?.length) return classic;
    }
    throw new Error(netHelp(url, e));
  }
  if (!r.ok) {
    const body = (await r.text()).slice(0, 300);
    if (pid === 'pollinations' && r.status >= 500) {
      const classic = await fetchPollinationsClassicModels().catch(() => null);
      if (classic?.length) return classic;
    }
    throw new Error(
      pid === 'pollinations' ? pollinationsHelp(r.status, body, !!key) : `HTTP ${r.status}: ${body.slice(0, 200)}`
    );
  }
  let d: unknown;
  try {
    d = await r.json();
  } catch {
    throw new Error('A válasz nem értelmezhető JSON');
  }
  const list: ModelEntry[] =
    pid === 'pollinations'
      ? parsePollinationsModels(d)
      : pid === 'google'
        ? parseGoogleModels(d)
        : parseOpenAiCompatModels(d);
  if (!list.length) throw new Error('A szolgáltató nem adott vissza használható modellt');
  const dyn = loadDynModels();
  dyn[pid] = list;
  saveDynModels(dyn);
  return list;
}

/** Pollinations klasszikus modellista — CSAK tartalék, ha a gen végpont
 *  elérhetetlen. A címke jelzi a forrást, nem csendes helyettesítés. */
async function fetchPollinationsClassicModels(): Promise<ModelEntry[]> {
  const r = await fetch('https://text.pollinations.ai/models');
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const list = parsePollinationsClassicModels(await r.json());
  if (!list.length) throw new Error('Üres klasszikus lista');
  const dyn = loadDynModels();
  dyn['pollinations'] = list;
  saveDynModels(dyn);
  return list;
}

// Tartalék mód sorrendje: kiválasztott modell, majd a kedvencek, majd a többi.
// (Korábban a kedvencek a lista VÉGÉRE kerültek „előre sorolás" kommenttel —
// halott és hibás kód volt; a store saját sorrendet épített. Most ez a
// függvény a helyes sorrendet adja, és a store is ezt használja.)
export function fallbackOrder(pid: string, selectedModel: string): string[] {
  const dyn = loadDynModels()[pid] || [];
  const base = PROVIDERS[pid]?.models || [];
  const allIds = [...base, ...dyn].map(([id]) => id);
  const favs: string[] = [];
  try {
    const s = loadSettings();
    for (const [k, v] of Object.entries(s.info || {})) {
      const [p, m] = k.split('::');
      if (p === pid && v.fav && m && m !== selectedModel && !favs.includes(m)) favs.push(m);
    }
  } catch {
    /* nincs kedvenc */
  }
  const order: string[] = [];
  if (selectedModel) order.push(selectedModel);
  for (const id of favs) if (!order.includes(id)) order.push(id);
  for (const id of allIds) if (!order.includes(id)) order.push(id);
  return order;
}

// Modell-teszt (rövid hívás) — az eredmény a modelllistában ✅/❌ jellel jelenik meg
export async function testModel(
  pid: string,
  model: string,
  codeTest: boolean,
  signal?: AbortSignal
): Promise<string> {
  return testModelByCategory(pid, model, codeTest ? 'code' : 'text', signal);
}

export interface ModelTestResult {
  category: ModelCategory;
  /** Emberi olvasatú eredmény (képnél bájtméret, szövegnél a válasz eleje) */
  summary: string;
  /** Képtesztnél a valódi kép dataURL-je (előnézethez), különben undefined */
  imageDataUrl?: string;
}

/** Kategóriánkénti modellteszt (StoryAlive-rutin):
 *  szöveg/kód → rövid chat; látás → valódi 1×1 PNG bemenet;
 *  kép → ANGOL képprompt, és csak valódi képadat számít sikernek —
 *  szöveges „siker" kép helyett tilos, őszinte hiba jár érte. */
export async function testModelByCategory(
  pid: string,
  model: string,
  category: ModelCategory,
  signal?: AbortSignal
): Promise<string> {
  const r = await testModelDetailed(pid, model, category, signal);
  return r.summary;
}

export async function testModelDetailed(
  pid: string,
  model: string,
  category: ModelCategory,
  signal?: AbortSignal
): Promise<ModelTestResult> {
  if (category === 'image') {
    const dataUrl = await generateTestImage(pid, model, TEST_PROMPTS.image, signal);
    const bytes = dataUrl.startsWith('data:')
      ? assertImageDataUrl(dataUrl)
      : -1; // https URL esetén a letöltött méretet a generátor ellenőrizte
    return {
      category,
      summary: bytes > 0 ? `Valódi kép érkezett (${Math.round(bytes / 1024)} KB)` : 'Valódi kép érkezett (URL)',
      imageDataUrl: dataUrl.startsWith('data:') ? dataUrl : undefined,
    };
  }
  if (category === 'vision') {
    const out = await callProvider(
      pid,
      model,
      [
        {
          role: 'user',
          content: [
            { type: 'text', text: TEST_PROMPTS.vision },
            { type: 'image_url', image_url: { url: VISION_TEST_PNG_DATAURL } },
          ],
        },
      ],
      signal
    );
    return { category, summary: out };
  }
  const out = await callProvider(
    pid,
    model,
    [
      { role: 'system', content: 'Röviden, magyarul válaszolj.' },
      { role: 'user', content: TEST_PROMPTS[category] },
    ],
    signal
  );
  return { category, summary: out };
}

/** Egy tesztkép legenerálása a szolgáltató saját képi útvonalán.
 *  Visszaad: dataURL vagy https URL — mindkettő ellenőrzött képadat.
 *  Ahol nincs képi útvonal, őszinte „nem támogatott" hiba jár. */
export async function generateTestImage(
  pid: string,
  model: string,
  promptEn: string,
  signal?: AbortSignal
): Promise<string> {
  const P = PROVIDERS[pid];
  if (!P) throw new Error('Ismeretlen szolgáltató: ' + pid);
  const key = getKeys()[pid] || '';

  if (pid === 'google') {
    if (!key) throw new Error('Nincs Google API-kulcs megadva — add meg a Beállításokban');
    return generateGoogleImage(model, promptEn, key, signal);
  }

  if (pid === 'puter') {
    const p = await ensurePuterReady();
    if (!p.auth?.isSignedIn?.()) {
      if (!p.auth?.signIn) throw new Error('A Puter bejelentkezés nem elérhető');
      await p.auth.signIn();
    }
    if (!p.ai?.txt2img) throw new Error('A Puter txt2img nem elérhető ebben a Puter.js verzióban');
    // Csupasz modellnév (előtag nélkül) — előtaggal a Puter hibázik
    const r = await p.ai.txt2img(promptEn, { model: puterBareModel(model) });
    return puterImageToDataUrl(r);
  }

  if (pid === 'pollinations') {
    const headers: Record<string, string> = {};
    if (key) headers.Authorization = 'Bearer ' + key;
    const q = new URLSearchParams({
      width: '512',
      height: '512',
      seed: '42',
      model: pollinationsImageModelParam(model),
      nologo: 'true',
      referrer: 'ai-coder-studio',
    });
    let r: Response;
    // Kulccsal a gen végpont (nincs 1 kép/45 mp klasszikus korlát),
    // kulcs nélkül a klasszikus — ugyanaz a sorrend, mint media.ts-ben.
    const imgUrl = key
      ? `https://gen.pollinations.ai/image/${encodeURIComponent(promptEn)}?${q}`
      : `https://image.pollinations.ai/prompt/${encodeURIComponent(promptEn)}?${q}`;
    try {
      r = await fetch(imgUrl, {
        headers,
        signal,
      });
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') throw e;
      throw new Error(netHelp(key ? 'https://gen.pollinations.ai' : 'https://image.pollinations.ai', e));
    }
    if (!r.ok) throw new Error(pollinationsHelp(r.status, (await r.text()).slice(0, 200), !!key));
    const blob = await r.blob();
    if (!blob.type.startsWith('image/') || blob.size < 1000) {
      throw new Error(
        `A Pollinations nem képet adott vissza (${blob.type || 'ismeretlen típus'}, ${blob.size} bájt) — nem számít sikernek.`
      );
    }
    return blobToDataUrl(blob);
  }

  if (pid === 'openai' || pid === 'together') {
    if (!key) throw new Error('Nincs API-kulcs megadva — add meg a Beállításokban');
    let r: Response;
    try {
      r = await fetch(P.base + '/images/generations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
        body: JSON.stringify({ model, prompt: promptEn, n: 1 }),
        signal,
      });
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') throw e;
      throw new Error(netHelp(P.base || pid, e));
    }
    const txt = await r.text();
    if (!r.ok) throw new Error(`HTTP ${r.status}: ${txt.slice(0, 250)}`);
    let d: unknown;
    try {
      d = JSON.parse(txt);
    } catch {
      throw new Error('A képgenerátor válasza nem értelmezhető JSON — nem számít sikernek.');
    }
    return extractOpenAiImageDataUrl(d);
  }

  throw new Error(
    `A(z) ${P.name} szolgáltatónál nincs bekötött képgeneráló útvonal — képteszthez válassz Google (banana/Imagen), Puter, Pollinations, OpenAI vagy Together képi modellt.`
  );
}

/** Google képgenerálás helyes útvonalon: imagen-* → :predict,
 *  banana (gemini-*-image) → generateContent + responseModalities IMAGE. */
export async function generateGoogleImage(
  model: string,
  promptEn: string,
  key: string,
  signal?: AbortSignal
): Promise<string> {
  const base = PROVIDERS.google.base;
  const route = googleImageRoute(model);
  const url =
    route === 'predict'
      ? `${base}/models/${encodeURIComponent(model)}:predict`
      : `${base}/models/${encodeURIComponent(model)}:generateContent`;
  const body =
    route === 'predict'
      ? { instances: [{ prompt: promptEn }], parameters: { sampleCount: 1 } }
      : {
          contents: [{ role: 'user', parts: [{ text: promptEn }] }],
          generationConfig: { responseModalities: ['IMAGE'] },
        };
  let r: Response;
  try {
    r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') throw e;
    throw new Error(netHelp(url, e));
  }
  const txt = await r.text();
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${txt.slice(0, 300)}`);
  let d: unknown;
  try {
    d = JSON.parse(txt);
  } catch {
    throw new Error('A Google képi válasz nem értelmezhető JSON — nem számít sikernek.');
  }
  return route === 'predict' ? extractImagenDataUrl(d) : extractGoogleImageDataUrl(d);
}

/** Puter txt2img eredmény → dataURL. A Puter HTMLImageElement-et ad;
 *  ha szöveg vagy más jön, őszinte hiba (nincs szöveges „kép-siker"). */
export async function puterImageToDataUrl(r: unknown): Promise<string> {
  const src =
    typeof r === 'string'
      ? r
      : r && typeof r === 'object' && 'src' in r
        ? String((r as { src: unknown }).src || '')
        : '';
  if (src.startsWith('data:image/')) return src;
  if (/^https?:\/\//.test(src)) {
    const resp = await fetch(src);
    if (!resp.ok) throw new Error('A Puter kép letöltése nem sikerült (HTTP ' + resp.status + ')');
    const blob = await resp.blob();
    if (!blob.type.startsWith('image/') || blob.size < 1000) {
      throw new Error('A Puter nem képet adott vissza — nem számít sikernek.');
    }
    return blobToDataUrl(blob);
  }
  throw new Error('A Puter txt2img nem képet adott vissza — nem számít sikernek.');
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const reader = new FileReader();
    reader.onload = () => res(String(reader.result));
    reader.onerror = () => rej(new Error('A kép beolvasása nem sikerült'));
    reader.readAsDataURL(blob);
  });
}
