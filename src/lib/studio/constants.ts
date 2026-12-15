/* Kódstúdió — állandó adatok
 * Szolgáltatók (15), nyelvek, műfajok, sablonok, kódtár.
 * ⚠️ BIZTONSÁG: NINCS beágyazott API-kulcs — a kulcsok kizárólag a
 * böngésző localStorage tárába kerülnek a Beállításokból. */

import type { LangKey } from './types';

export interface ProviderDef {
  name: string;
  base?: string;
  key: boolean;
  optKey?: boolean; // opcionális API-kulcs: nélküle is működik, kulccsal több modell/magasabb limitek
  keyHelp?: string; // hol szerezhető kulcs, mit ad
  models: [string, string, string][]; // [azonosító, név, feladat: text|code|image|vision]
  dyn?: boolean; // a modelllista dinamikusan lekérdezhető
  maxTokens?: number; // kimeneti tokenlimit kérésenként (szolgáltató-képességhez igazítva)
}

export const PROVIDERS: Record<string, ProviderDef> = {
  // 2026-12-15 élő ellenőrzés: a korábbi ingyenes azonosítók (deepseek-*:free,
  // llama-3.3:free, gemma-3:free, claude-3.5-sonnet) már nincsenek a listában.
  openrouter: { name: 'OpenRouter', base: 'https://openrouter.ai/api/v1', key: true, maxTokens: 8192, dyn: true, models: [
    ['openrouter/free', 'Ingyenes automatikus router', 'text'],
    ['z-ai/glm-5.3:free', 'GLM-5.3 (ingyenes)', 'code'],
    ['google/gemma-4-31b-it:free', 'Gemma 4 31B (ingyenes)', 'text'],
    ['nvidia/nemotron-3-ultra-550b-a55b:free', 'Nemotron 3 Ultra (ingyenes)', 'text'],
    ['liquid/lfm-3-1.7b:free', 'LFM 3 1.7B (ingyenes)', 'text'],
    ['openai/gpt-4o-mini', 'GPT-4o Mini', 'vision'],
  ] },
  // 2026-12-15 élő ellenőrzés (51 modell): devstral-medium-latest,
  // mistral-large-latest és pixtral-large-latest már nincs a listában.
  mistral: { name: 'Mistral', base: 'https://api.mistral.ai/v1', key: true, maxTokens: 8192, dyn: true, models: [
    ['codestral-latest', 'Codestral', 'code'],
    ['mistral-medium-latest', 'Mistral Medium', 'vision'],
    ['mistral-small-latest', 'Mistral Small', 'text'],
    ['magistral-medium-latest', 'Magistral Medium (gondolkodó)', 'text'],
    ['magistral-small-latest', 'Magistral Small (gondolkodó)', 'text'],
    ['ministral-14b-latest', 'Ministral 14B', 'text'],
    ['ministral-8b-latest', 'Ministral 8B', 'text'],
  ] },
  openai: { name: 'OpenAI', base: 'https://api.openai.com/v1', key: true, maxTokens: 8192, dyn: true, models: [
    ['gpt-5', 'GPT-5', 'text'],
    ['gpt-5-mini', 'GPT-5 Mini', 'text'],
    ['gpt-4o', 'GPT-4o', 'text'],
    ['gpt-4o-mini', 'GPT-4o Mini', 'text'],
    ['gpt-4.1', 'GPT-4.1', 'text'],
    ['gpt-4.1-mini', 'GPT-4.1 Mini', 'text'],
    ['gpt-4.1-nano', 'GPT-4.1 Nano', 'text'],
    ['o3', 'o3 (gondolkodó)', 'text'],
    ['o3-mini', 'o3 Mini (gondolkodó)', 'code'],
    ['o4-mini', 'o4 Mini (gondolkodó)', 'code'],
    ['gpt-image-1', 'GPT Image 1', 'image'],
  ] },
  google: { name: 'Google Gemini', base: 'https://generativelanguage.googleapis.com/v1beta', key: true, maxTokens: 8192, dyn: true, models: [
    ['gemini-2.5-pro', 'Gemini 2.5 Pro', 'text'],
    ['gemini-2.5-flash', 'Gemini 2.5 Flash', 'text'],
    ['gemini-2.5-flash-lite', 'Gemini 2.5 Flash-Lite', 'text'],
    ['gemini-2.0-flash', 'Gemini 2.0 Flash', 'text'],
    ['gemini-2.0-flash-lite', 'Gemini 2.0 Flash-Lite', 'text'],
    ['gemini-1.5-pro-latest', 'Gemini 1.5 Pro', 'text'],
    ['gemini-1.5-flash-latest', 'Gemini 1.5 Flash', 'text'],
    ['gemini-2.5-flash-image', 'Gemini 2.5 Flash Image (banana)', 'image'],
    ['gemini-3.1-flash-image', 'Gemini 3.1 Flash Image (banana)', 'image'],
    ['gemini-robotics-er-2-preview', 'Gemini Robotics ER 2 (előnézet)', 'vision'],
  ] },
  deepseek: { name: 'DeepSeek', base: 'https://api.deepseek.com/v1', key: true, maxTokens: 8192, dyn: true, models: [
    ['deepseek-chat', 'DeepSeek Chat (V3.1)', 'text'],
    ['deepseek-reasoner', 'DeepSeek R1 (gondolkodó)', 'text'],
  ] },
  grok: { name: 'xAI Grok', base: 'https://api.x.ai/v1', key: true, maxTokens: 8192, dyn: true, models: [
    ['grok-4', 'Grok 4', 'text'],
    ['grok-3', 'Grok 3', 'text'],
    ['grok-3-mini', 'Grok 3 Mini', 'text'],
    ['grok-2-1212', 'Grok 2', 'text'],
  ] },
  qwen: { name: 'Qwen (DashScope)', base: 'https://dashscope.aliyuncs.com/compatible-mode/v1', key: true, maxTokens: 8192, dyn: true, models: [
    ['qwen-max', 'Qwen Max', 'text'],
    ['qwen-plus', 'Qwen Plus', 'text'],
    ['qwen-flash', 'Qwen Flash', 'text'],
    ['qwen-turbo', 'Qwen Turbo', 'text'],
    ['qwen3-coder-plus', 'Qwen3 Coder', 'code'],
    ['qwen2.5-coder-32b-instruct', 'Qwen 2.5 Coder 32B', 'code'],
  ] },
  glm: { name: 'GLM (Zhipu)', base: 'https://open.bigmodel.cn/api/paas/v4', key: true, maxTokens: 4096, dyn: true, models: [
    ['glm-4.6', 'GLM-4.6', 'text'],
    ['glm-4.5', 'GLM-4.5', 'text'],
    ['glm-4-plus', 'GLM-4 Plus', 'text'],
    ['glm-4-air', 'GLM-4 Air', 'text'],
    ['glm-4-flash', 'GLM-4 Flash', 'text'],
    ['glm-4v-plus', 'GLM-4V Plus (látó)', 'vision'],
  ] },
  kimi: { name: 'Kimi (Moonshot)', base: 'https://api.moonshot.cn/v1', key: true, maxTokens: 4096, dyn: true, models: [
    ['kimi-k2-0905-preview', 'Kimi K2', 'text'],
    ['moonshot-v1-8k', 'Moonshot 8k', 'text'],
    ['moonshot-v1-32k', 'Moonshot 32k', 'text'],
    ['moonshot-v1-128k', 'Moonshot 128k', 'text'],
  ] },
  huggingface: { name: 'HuggingFace', base: 'https://router.huggingface.co/v1', key: true, maxTokens: 4096, dyn: true, models: [
    ['meta-llama/Llama-3.3-70B-Instruct', 'Llama 3.3 70B', 'text'],
    ['Qwen/Qwen2.5-Coder-32B-Instruct', 'Qwen 2.5 Coder 32B', 'code'],
    ['deepseek-ai/DeepSeek-V3-0324', 'DeepSeek V3', 'text'],
  ] },
  together: { name: 'Together AI', base: 'https://api.together.xyz/v1', key: true, maxTokens: 8192, dyn: true, models: [
    ['meta-llama/Llama-3.3-70B-Instruct-Turbo', 'Llama 3.3 70B Turbo', 'text'],
    ['Qwen/Qwen2.5-Coder-32B-Instruct', 'Qwen Coder 32B', 'code'],
    ['deepseek-ai/DeepSeek-V3', 'DeepSeek V3', 'text'],
    ['mistralai/Mixtral-8x7B-Instruct-v0.1', 'Mixtral 8x7B', 'text'],
    ['black-forest-labs/FLUX.1-schnell', 'FLUX.1 Schnell (Together)', 'image'],
  ] },
  groq: { name: 'Groq', base: 'https://api.groq.com/openai/v1', key: true, maxTokens: 8192, dyn: true, models: [
    ['llama-3.3-70b-versatile', 'Llama 3.3 70B (Groq)', 'text'],
    ['llama-3.1-8b-instant', 'Llama 3.1 8B Instant', 'text'],
    ['openai/gpt-oss-120b', 'GPT-OSS 120B (Groq)', 'text'],
    ['openai/gpt-oss-20b', 'GPT-OSS 20B (Groq)', 'text'],
    ['qwen/qwen3-32b', 'Qwen3 32B (Groq)', 'text'],
    ['deepseek-r1-distill-llama-70b', 'DeepSeek R1 Distill 70B (Groq)', 'text'],
    ['meta-llama/llama-4-scout-17b-16e-instruct', 'Llama 4 Scout (Groq)', 'text'],
  ] },
  puter: { name: 'Puter (fiókkal, kulcs nélkül)', key: false, dyn: true, models: [
    ['gpt-5-nano', 'GPT-5 Nano (Puter)', 'text'],
    ['gpt-5-mini', 'GPT-5 Mini (Puter)', 'text'],
    ['gpt-4o', 'GPT-4o (Puter)', 'text'],
    ['gpt-4o-mini', 'GPT-4o Mini (Puter)', 'text'],
    ['gpt-4.1-nano', 'GPT-4.1 Nano (Puter)', 'text'],
    ['o4-mini', 'o4 Mini (Puter)', 'text'],
    ['claude-sonnet-4', 'Claude Sonnet 4 (Puter)', 'text'],
    ['claude-3-7-sonnet', 'Claude 3.7 Sonnet (Puter)', 'text'],
    ['claude-3-5-sonnet', 'Claude 3.5 Sonnet (Puter)', 'text'],
    ['google/gemini-2.0-flash', 'Gemini 2.0 Flash (Puter)', 'text'],
    ['deepseek-chat', 'DeepSeek Chat (Puter)', 'text'],
    ['deepseek-reasoner', 'DeepSeek R1 (Puter)', 'text'],
    ['mistral-large-latest', 'Mistral Large (Puter)', 'text'],
    ['meta-llama/Llama-3.3-70B-Instruct', 'Llama 3.3 70B (Puter)', 'text'],
    ['google/gemini-2.5-flash-image', 'Gemini 2.5 Flash Image (Puter, banana)', 'image'],
    ['gpt-image-1', 'GPT Image 1 (Puter)', 'image'],
  ] },
  // 2026-12-15 élő ellenőrzés: a régi text.pollinations.ai névtelen
  // listáján már csak az openai-fast szerepelt, és az is 400-at adott
  // (érvénytelen aliasra routolt); a régi beépített modellek 404-et adtak.
  // A valós szövegmodellek a gen.pollinations.ai/v1 útvonalon élnek
  // (198 modell, ebből 38 nem-közösségi szövegmodell), de a chat-hívás
  // kulcs nélkül 401-et ad — ingyenes kulcs kell hozzá. A képgenerálás
  // külön végponton továbbra is megy kulcs nélkül (media.ts).
  pollinations: {
    name: 'Pollinations (szöveghez ingyenes kulcs kell)',
    base: 'https://gen.pollinations.ai/v1',
    key: false,
    optKey: true,
    // 2026-12-15 élő Mario-futás: 4096-nál a grafikai lépés (8 IMAGE-sor)
    // csonkolódott; kulccsal a gen végpont 8192-t is elfogad. 16384-nél
    // már egyenleg-üzenet jön HTTP 200-ban (ai.ts őrzi).
    maxTokens: 8192,
    keyHelp: 'Kulcs: auth.pollinations.ai → ide, majd ⟳. Szöveghez kell; kép kulcs nélkül is megy.',
    dyn: true,
    models: [
      ['openai/gpt-5.4-nano', 'GPT-5.4 Nano (Pollinations)', 'text'],
      ['openai/gpt-5.3-codex', 'GPT-5.3 Codex (Pollinations)', 'code'],
      ['deepseek/deepseek-v4.1-flash-1017', 'DeepSeek V4.1 Flash (Pollinations)', 'code'],
      ['openai/gpt-5.4-mini', 'GPT-5.4 Mini (Pollinations)', 'text'],
      ['openai/gpt-5.5', 'GPT-5.5 (Pollinations)', 'text'],
      ['openai/gpt-6-luna', 'GPT-6 Luna (Pollinations)', 'text'],
      ['moonshotai/kimi-k3', 'Kimi K3 (Pollinations)', 'text'],
      ['z-ai/glm-5.3', 'GLM-5.3 (Pollinations)', 'code'],
      ['mistralai/mistral-large-4', 'Mistral Large 4 (Pollinations)', 'text'],
      ['meta/llama-3.3-70b-instruct', 'Llama 3.3 70B (Pollinations)', 'text'],
      ['x-ai/grok-4.6', 'Grok 4.6 (Pollinations)', 'text'],
      ['minimax/minimax-m3', 'MiniMax M3 (Pollinations)', 'text'],
      ['black-forest-labs/flux.1-schnell', 'FLUX.1 Schnell (Pollinations)', 'image'],
    ],
  },
  local: { name: 'Helyi modell (Ollama / LM Studio / GPT4All)', key: false, maxTokens: 8192, dyn: true, models: [] },
};

export const LOCAL_DEFAULTS: Record<string, string> = {
  ollama: 'http://localhost:11434/v1',
  lmstudio: 'http://localhost:1234/v1',
  gpt4all: 'http://localhost:4891/v1',
};

export const LANGS: Record<LangKey, { name: string; ext: string; runner: 'html' | 'js' | 'ts' | 'react' | 'css' | 'py' | null }> = {
  html: { name: 'HTML', ext: 'html', runner: 'html' },
  javascript: { name: 'JavaScript', ext: 'js', runner: 'js' },
  typescript: { name: 'TypeScript', ext: 'ts', runner: 'ts' },
  react: { name: 'React (JSX)', ext: 'jsx', runner: 'react' },
  nextjs: { name: 'Next.js (komponens)', ext: 'tsx', runner: 'react' },
  css: { name: 'CSS', ext: 'css', runner: 'css' },
  python: { name: 'Python', ext: 'py', runner: 'py' },
  text: { name: 'Szöveg', ext: 'txt', runner: null },
};

export const CDN = {
  react: 'https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.development.js',
  reactdom: 'https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.development.js',
  babel: 'https://cdnjs.cloudflare.com/ajax/libs/babel-standalone/7.24.7/babel.min.js',
};

export const LANG_RULES: Record<LangKey, string> = {
  react: 'Egyetlen .jsx fájl, a fő komponens: export default function App(){...}. A React és a hookok (useState, useEffect, useRef, useMemo, useCallback, useReducer) már elérhetők, nem kell importálni. Külső csomag nem használható, localStorage sem.',
  nextjs: 'Next.js App Router, TypeScript. Ha több fájl kell, minden kódblokk nyelve után álljon a fájl útvonala, pl. tsx app/page.tsx. Használd a use client direktívát, ha hook kell. Külső csomag nélkül írj, ha lehet.',
  typescript: 'Típusos TypeScript, egyetlen fájl, böngészőben futtatható, külső csomag nélkül. Az eredményt console.log-gal írd ki.',
  javascript: 'Vanilla JavaScript, böngészőben futtatható, egyetlen fájl, külső csomag nélkül. Az eredményt console.log-gal írd ki.',
  html: 'Egyetlen HTML-fájl, a CSS és a JavaScript beágyazva, külső könyvtár nélkül.',
  css: 'Csak CSS, egyetlen kódblokkban.',
  python: 'Python 3, csak a standard könyvtár (Pyodide-ban fut). Az eredményt print-tel írd ki.',
  text: '',
};

// Műfaji irányok — a ✨ prompt-segédhez, az AI válaszokhoz és a Workflow-hoz.
// A felnőtt, sötét hangvétel drámai/történeti eszközökkel értendő, a szolgáltató tartalmi szabályain belül.
export const GENRES: Record<string, string> = {
  strategia: 'Stratégiai játék. Kötelező elemek: legalább 3 féle erőforrás, körökre osztott vagy valós idejű döntési ciklus, egység-/építésrendszer, egyszerű ellenfél-logika, győzelmi és vereségfeltétel, HUD a fontos értékekről. Hangnem: sötét, felnőtt — háború, intrika, erkölcsi dilemmák jelenhetnek meg; a durvaság helyett drámai eszközökkel (következmények, szöveges hangulat) dolgozz.',
  varos: 'Város- vagy társadalomszimuláció. Kötelező elemek: zónák/épületek elhelyezése, lakosság- és költségvetés-szimuláció, időjárás/idő (gyorsítással), statisztikapanel, események (pl. bűnözés, szegénység, tiltakozás) és döntések következményekkel. Hangnem: felnőtt, realista — a problémákat ne szépítse, de maradjon informáló, áttekinthető megjelenítés.',
  kaland: 'Kalandjáték (szöveges vagy point-and-click). Kötelező elemek: állapotgép (szobák/jelenetek), tárgyak és leltár, döntések következményei, menthető/exportálható állapot, több befejezés. Hangnem: felnőtt, sötét — feszültség, veszély, morális szürkzoneság megengedett; az erőszakot leíró, nem díszítő módon kezeld.',
  szimulator: 'Egyszerű szimulátor (pl. gyár, közlekedés, ökoszisztéma, gazdaság). Kötelező elemek: 4–6 játékos által állítható paraméter, visszacsatolás (grafikon vagy mérőeszköz), véletlen események, célpont és eredményértékelés. Törekedj realista összefüggésekre, minden felirat magyarul.',
  emulacio: 'Hardver-emuláció jellegű feladat (pl. egyszerű CPU és utasításkészlet, memóriacímzés, gépi kód futtatása, retro chip viselkedése). Kötelező elemek: utasításkészlet-táblázat, memória- és regisztermegjelenítő, léptethető futtatás (egylépéses és automatikus), pontos, oktatási szempontból helyes működés.',
  klasszikus: 'Klasszikus játék átirat SAJÁT kóddal, az eredeti grafikai elemek és tartalmak használata nélkül. Kötelező elemek: a műfaj ismert szabályrendszere (pl. kígyó, tetris, breakout), pontszám, szintek/nehézségnövekedés, billentyűzet- ÉS érintésvezérlés, legjobb eredmény tárolása futás közben változóban.',
  irodalom: 'Irodalmi AI segédeszköz. Kötelező elemek: szövegszerkesztő mező, műveletgombok (átírás más hangnembe, rövidítés, bővítés, fejezetcím-javaslat, rövid foglalat), változtatások külön megjelenítése (eredeti vs. új), szöveg exportálása fájlba. A hangnemek legyenek választhatók, magyar nyelvű példákkal.',
};

export const GENRE_LABELS: Record<string, string> = {
  '': 'Általános',
  strategia: 'Stratégia',
  varos: 'Városszimuláció',
  kaland: 'Kalandjáték',
  szimulator: 'Szimulátor',
  emulacio: 'Hardver emuláció',
  klasszikus: 'Klasszikus játék átirat',
  irodalom: 'Irodalmi segédeszköz',
};

export const TEMPLATES: Record<string, string> = {
  html: `<!doctype html>
<html lang="hu"><body style="font-family:sans-serif;padding:20px">
<h1>Szia! 👋</h1>
<button id="b">Kattints: <span id="n">0</span></button>
<script>
let n = 0;
document.getElementById('b').onclick = () => { document.getElementById('n').textContent = ++n; };
<\/script>
</body></html>`,
  javascript: 'console.log("Helló világ!");',
  python: 'print("Helló világ!")',
  text: '',
};

export const COMP_TEMPLATES: Record<string, { name: string; code: string }> = {
  button: { name: 'Gomb', code: '<button onclick="handleClick()">Kattints</button>' },
  input: { name: 'Input', code: '<input type="text" placeholder="Írd ide..." oninput="handleInput(this.value)" />' },
  card: { name: 'Kártya', code: '<div style="border:1px solid #ccc;border-radius:8px;padding:16px;max-width:320px">\n<h3 style="margin-top:0">Cím</h3>\n<p>Tartalom szövege itt.</p>\n<button>Akció</button>\n</div>' },
  grid: { name: 'Grid', code: '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px">\n<div style="background:#f0f0f0;padding:16px;border-radius:8px">Elem 1</div>\n<div style="background:#f0f0f0;padding:16px;border-radius:8px">Elem 2</div>\n<div style="background:#f0f0f0;padding:16px;border-radius:8px">Elem 3</div>\n</div>' },
  modal: { name: 'Modal', code: '<button onclick="document.getElementById(\'modal\').style.display=\'flex\'">Modal megnyitása</button>\n<div id="modal" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,.5);align-items:center;justify-content:center;z-index:10">\n<div style="background:#fff;padding:24px;border-radius:10px;min-width:300px">\n<h2 style="margin-top:0">Modal cím</h2>\n<p>Modal tartalma.</p>\n<button onclick="document.getElementById(\'modal\').style.display=\'none\'">Bezárás</button>\n</div>\n</div>' },
  canvas: { name: 'Canvas', code: '<canvas id="gameCanvas" width="800" height="600" style="border:1px solid #333;background:#000"></canvas>\n<script>\nconst canvas = document.getElementById(\'gameCanvas\');\nconst ctx = canvas.getContext(\'2d\');\nctx.fillStyle = \'#6d8cff\';\nctx.fillRect(100, 100, 200, 150);\nctx.fillStyle = \'#fff\';\nctx.font = \'20px sans-serif\';\nctx.fillText(\'Canvas kész!\', 130, 185);\n<\/script>' },
  audio: { name: 'Hang', code: '<button onclick="beep(440,0.25)">▶ Hang lejátszása (WebAudio)</button>\n<button onclick="beep(660,0.15)">Magasabb hang</button>\n<script>\nfunction beep(freq, dur) {\ntry {\nvar ctx = beep._ctx || (beep._ctx = new (window.AudioContext || window.webkitAudioContext)());\nif (ctx.state === \'suspended\') ctx.resume();\nvar o = ctx.createOscillator(), g = ctx.createGain();\no.type = \'square\'; o.frequency.value = freq;\ng.gain.value = 0.08; o.connect(g); g.connect(ctx.destination);\no.start(); setTimeout(function(){ o.stop(); }, dur * 1000);\n} catch (e) { alert("A hang nem játszható le: " + e.message); }\n}\n<\/script>' },
  sprite: { name: 'Sprite', code: '<canvas id="spriteCanvas" width="400" height="400" style="border:1px solid #333"></canvas>\n<script>\nconst c = document.getElementById(\'spriteCanvas\');\nconst ctx = c.getContext(\'2d\');\nconst sprite = { x:100, y:100, w:32, h:32, vx:2, vy:2 };\nfunction loop() {\nctx.clearRect(0,0,400,400);\nctx.fillStyle=\'#6d8cff\';\nctx.fillRect(sprite.x, sprite.y, sprite.w, sprite.h);\nsprite.x += sprite.vx; sprite.y += sprite.vy;\nif (sprite.x<0||sprite.x>368) sprite.vx*=-1;\nif (sprite.y<0||sprite.y>368) sprite.vy*=-1;\nrequestAnimationFrame(loop);\n}\nloop();\n<\/script>' },
};

export const SCENE_TEMPLATES: Record<string, { name: string; data: unknown }> = {
  story: { name: 'Irodalmi jelenet', data: { nodes: [ { id: 1, type: 'text', title: 'Kezdet', content: 'Volt egyszer...', choices: [{ text: 'Tovább →', next: 2 }] }, { id: 2, type: 'text', title: 'Fordulat', content: 'Majd hirtelen...', choices: [] } ] } },
  game: { name: 'Game szint', data: { width: 800, height: 600, background: '#87CEEB', entities: [ { id: 'player', type: 'player', x: 100, y: 300, w: 32, h: 48, color: '#6d8cff' }, { id: 'ground', type: 'platform', x: 0, y: 550, w: 800, h: 50, color: '#3ecf8e' } ] } },
  ui: { name: 'UI nézet', data: { layout: 'flex', components: ['header', 'sidebar', 'content', 'footer'] } },
};

// Kódtár — kész sablonok, amelyek a Studio Asszetek fülén elérhetők
export interface LibSnippet { lang: string; name: string; code: string }

export const LIB: { templates: LibSnippet[] } = {
  templates: [
    { lang: 'react', name: 'Számláló', code: `export default function App() {
const [count, setCount] = useState(0);
return (
<div style={{fontFamily:'sans-serif', padding:20}}>
<h1>Számláló: {count}</h1>
<button onClick={() => setCount(c => c + 1)}>+1</button>
<button onClick={() => setCount(0)}>Nullázás</button>
</div>
);
}` },
    { lang: 'react', name: 'Teendőlista', code: `export default function App() {
const [items, setItems] = useState([]);
const [text, setText] = useState('');
const add = () => { if (!text.trim()) return; setItems([...items, {id: Date.now(), text, done: false}]); setText(''); };
const toggle = id => setItems(items.map(i => i.id === id ? {...i, done: !i.done} : i));
const remove = id => setItems(items.filter(i => i.id !== id));
return (
<div style={{fontFamily:'sans-serif', maxWidth:400, padding:20}}>
<h2>Teendők</h2>
<input value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} placeholder="Új teendő" />
<button onClick={add}>Hozzáad</button>
<ul>
{items.map(i => (
<li key={i.id}>
<label><input type="checkbox" checked={i.done} onChange={() => toggle(i.id)} /> <span style={{textDecoration: i.done ? 'line-through' : 'none'}}>{i.text}</span></label>
<button onClick={() => remove(i.id)}>✕</button>
</li>
))}
</ul>
</div>
);
}` },
    { lang: 'react', name: 'Keresős kártyalista', code: `const DATA = [
{name: 'Anna', role: 'Tervező'}, {name: 'Béla', role: 'Fejlesztő'},
{name: 'Cili', role: 'Tesztelő'}, {name: 'Dani', role: 'Fejlesztő'}
];
export default function App() {
const [q, setQ] = useState('');
const hit = DATA.filter(d => (d.name + ' ' + d.role).toLowerCase().includes(q.toLowerCase()));
return (
<div style={{fontFamily:'sans-serif', padding:20, maxWidth:480}}>
<h2>Csapat</h2>
<input value={q} onChange={e => setQ(e.target.value)} placeholder="Keresés…" style={{width:'100%', padding:8, marginBottom:12}} />
{hit.map(d => (
<div key={d.name} style={{border:'1px solid #ddd', borderRadius:8, padding:12, marginBottom:8}}>
<b>{d.name}</b> — {d.role}
</div>
))}
</div>
);
}` },
    { lang: 'html', name: 'Reszponzív landing', code: `<!doctype html>
<html lang="hu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
body{margin:0;font-family:system-ui,sans-serif;color:#222}
header{background:#181825;color:#fff;padding:48px 20px;text-align:center}
main{max-width:900px;margin:0 auto;padding:24px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}
.card{border:1px solid #e5e5e5;border-radius:10px;padding:16px}
button{background:#3ecf8e;border:0;border-radius:8px;padding:10px 20px;color:#04291a;font-weight:700;cursor:pointer}
</style></head>
<body>
<header><h1>Termék neve</h1><p>Rövid, meggyőző alcím</p><button>Próbáld ki</button></header>
<main><div class="grid">
<div class="card"><h3>Gyors</h3><p>Minden azonnal megtörténik.</p></div>
<div class="card"><h3>Egyszerű</h3><p>Nincs tanulási görbe.</p></div>
<div class="card"><h3>Mobilra is</h3><p>Bármelyik eszközön működik.</p></div>
</div></main>
</body></html>` },
    { lang: 'javascript', name: 'Kígyójáték (vásznon)', code: `const c = document.createElement('canvas');
c.width = 400; c.height = 400;
document.body.appendChild(c);
const x = c.getContext('2d');
let snake = [{x:8,y:8}], dir = {x:1,y:0}, food = {x:12,y:8};
setInterval(() => {
const h = {x:(snake[0].x+dir.x+20)%20, y:(snake[0].y+dir.y+20)%20};
if (h.x===food.x && h.y===food.y) food = {x:(Math.random()*20)|0, y:(Math.random()*20)|0};
else snake.pop();
snake.unshift(h);
x.fillStyle='#111'; x.fillRect(0,0,400,400);
x.fillStyle='#3ecf8e'; snake.forEach(s=>x.fillRect(s.x*20,s.y*20,18,18));
x.fillStyle='#ff6b6b'; x.fillRect(food.x*20,food.y*20,18,18);
}, 120);
addEventListener('keydown', e => {
if (e.key==='ArrowUp') dir={x:0,y:-1};
if (e.key==='ArrowDown') dir={x:0,y:1};
if (e.key==='ArrowLeft') dir={x:-1,y:0};
if (e.key==='ArrowRight') dir={x:1,y:0};
});` },
  ],
};

// Workflow — lépéssor-sablonok („gyártósorok”). A `task` jelzi, milyen típusú
// modell a legjobb az adott lépéshez — a betöltéskor a Kódstúdió automatikusan
// megpróbál ilyet kiosztani a jelenlegi szolgáltató modelljei közül (kiosztás).
export interface PipelineStep { prompt: string; task?: 'text' | 'code' | 'vision' | 'image' | 'sound' }
export interface PipelineDef { id: string; name: string; emoji: string; desc: string; steps: PipelineStep[] }

export const PIPELINES: Record<string, PipelineDef> = {
  teljes: {
    id: 'teljes',
    name: 'Teljes játékgyártósor',
    emoji: '🏭',
    desc: 'A teljes fejlesztés 9 lépésben: ötlet → tervezés → feladatbontás → kiosztás → sztori → grafika → zene/hang → kódolás → illesztés és teszt.',
    steps: [
      { prompt: 'ÖTLET: javasolj 3 különböző, eredeti játékötletet rövid leírással (műfaj, játékmenet, mi teszi különlegessé). Válaszd ki a legjobbat, és indokold egy-két mondattal. Még NE kódolj és NE tervezz részletesen.', task: 'text' },
      { prompt: 'TERVEZÉS: az előző lépésben választott ötletből készíts koncepciót: műfaj, játékmenet-hurok (input → frissítés → kirajzolás), képernyők és HUD elemei, vezérlés billentyűzeten ÉS mobilon (érintés), nehézségi ív, győzelmi/veszteségfeltétel. Terv legyen, ne kód.', task: 'text' },
      { prompt: 'FELADATOKRA BONTÁS: a tervet bontsd konkrét, sorrendezett feladatlistára (5–10 feladat). Feladatonként: mit kell elkészíteni, milyen típusú munka (terv / sztori / grafika / zene-hang / kódolás / teszt), és becsült nagyság (kis/közepes/nagy).', task: 'text' },
      { prompt: 'FELADATOK KIOSZTÁSA: a feladatlistához rendelj „szerepkört” és megfelelő modelltípust minden feladathoz (szöveges modell, kódmodell, látó modell, képgenerátor), és sorold fel, hogy a következő lépésekben (sztori, grafika, zene, kódolás, teszt) melyik feladat melyik lépésben készül el. Rövid, táblázatszerű összefoglalót adj.', task: 'text' },
      { prompt: 'SZTORI: írd meg a játék lényegét/történetét: világ, főszereplő, konfliktus, cél, befejezés. Adj 3–5 jelenetvázlatot, és ha alkalmas, rövid párbeszéd- vagy narrációvázlatokat. A hangvétel legyen sötét, felnőtt, drámai eszközökkel — a szolgáltató tartalmi szabályain belül. Ha a projektben vannak feltöltött tartalmak, hivatkozz rájuk név szerint.', task: 'text' },
      { prompt: 'GRAFIKAI ELEMEK: tervezd el a vizuális megjelenést: színpaletta konkrét hex-kódokkal, karakter/sprite-leírások, háttér, HUD stílus. A válasz végén adj legfeljebb 4 képpromptot sprite/objektum-készletként, egységes stílusban, pontosan ebben a formában, soronként: IMAGE: fajlnev.jpg | szerep | angol képprompt — ezekből a stúdió VALÓDI képeket generál asszetként ugyanazzal a style bible-lel, a kód assets/fajlnev.jpg hivatkozással éri el őket.', task: 'image' },
      { prompt: 'ZENE ÉS HANGOK: tervezd meg a hangzásvilágot. A válasz végén sorold fel a szükséges hangokat pontosan ebben a formában, soronként: SOUND: fajlnev.wav | tipus — tipus lehet: ugras, pont, talalat, vesztes, gyozelem, katt, dallam. Ezekből a stúdió VALÓDI, lejátszható WAV hangfájlokat szintetizál asszetként, a kód assets/fajlnev.wav hivatkozással éri el őket.', task: 'sound' },
      { prompt: 'KÓDOLÁS: az összes eddigi eredmény (terv, feladatlista, sztori, grafika, hangok) alapján írd meg a TELJES, futtatható játékot EGYETLEN HTML fájlban (CSS és JS beágyazva). A grafikai terv színeit építsd be, és használd a generált asszeteket assets/<fájlnév> hivatkozással (képek <img>/canvas, hangok <audio>/Audio). A játék fusson asztalon ÉS mobilon, legyen pontszám, újraindítás és érthető visszajelzés.', task: 'code' },
      { prompt: 'ILLESZTÉS ÉS TESZT: nézd át az előző lépésben készült kódot hibakereső szemmel: fut-e a játék, kezelhető-e mobilon is (érintés), van-e újraindítás, kezelje-e a hibás bemenetet, nem törik-e el gyors billentyűzet-érintésnél. Javíts minden problémát, és add meg a VÉGLEGES teljes fájlt, majd rövid teszt-leírást (mit és hogyan ellenőrizzünk).', task: 'code' },
    ],
  },
  gyors: {
    id: 'gyors',
    name: 'Gyors prototípus',
    emoji: '⚡',
    desc: '4 lépés: terv → játszható alap → csiszolás → végső átvizsgálás.',
    steps: [
      { prompt: 'Tervezés: vázold fel a játék koncepcióját röviden — műfaj, fő játékmenet, képernyők/HUD, ellenfél- vagy rendszerviselkedés, nehézségi ív. Még ne kódot adj, csak tömör tervet.', task: 'text' },
      { prompt: 'A terv alapján készítsd el a játszható alapváltozatot egyetlen fájlban: játék-hurok, bemenetek, fő logika, pontszám és újraindítás.', task: 'code' },
      { prompt: 'Told tovább az előző kódot: grafikai csiszolás, animáció vagy hangjelzés, nehézségi ív finomítása és rövid súgóképernyő. Add meg a teljes frissített fájlt.', task: 'code' },
      { prompt: 'Végső átvizsgálás: javítsd a hibákat, optimalizálj, ellenőrizd a mobilos vezérlést is, és add meg a kész, teljes fájlt rövid változáslistával.', task: 'code' },
    ],
  },
  kaland: {
    id: 'kaland',
    name: 'Kaland / sztori-fókusz',
    emoji: '📖',
    desc: '6 lépés sztori-vezérelt játékhoz: ötlet, világ, jelenetek, hangok, kód, teszt.',
    steps: [
      { prompt: 'ÖTLET ÉS MŰFAJ: javasolj egy sztori-vezérelt kaland ötletet (állapotgépes jelenetek, tárgyak, döntések következményei). Indokold röviden.', task: 'text' },
      { prompt: 'VILÁG ÉS HÁTTÉRTÖRTÉNET: építsd fel a világot: helyszínek, karakterek, konfliktus, időszak. Sötét, felnőtt hangnem, drámai eszközökkel.', task: 'text' },
      { prompt: 'JELENETEK ÉS DÖNTÉSEK: írj 6–8 jelenetet szöveggel és 2-3 döntési opcióval, következményekkel; jelöld a jelenetek közti átvezetéseket.', task: 'text' },
      { prompt: 'HANGULAT: tervezd meg a hangzásvilágot és a szín-palettát. A válasz végén sorold fel a hangokat ebben a formában, soronként: SOUND: fajlnev.wav | tipus (ugras, pont, talalat, vesztes, gyozelem, katt, dallam) — ezekből valódi WAV asszetek készülnek.', task: 'sound' },
      { prompt: 'KÓDOLÁS: a jelenetstruktúra alapján írd meg a teljes, futtatható kalandjátékot egyetlen HTML fájlban (jelenet-állapotgép, leltár, mentés-export), benne a hangokkal.', task: 'code' },
      { prompt: 'TESZT: futás végigkövetése, hibajavítás, mobilon is kattintható legyen; add meg a végleges fájlt és rövid tesztlistát.', task: 'code' },
    ],
  },
  alkalmazas: {
    id: 'alkalmazas',
    name: 'Alkalmazás gyártósor',
    emoji: '📱',
    desc: '5 lépés nem-játék alkalmazáshoz: ötlet, funkciólista, UI-terv, kódolás, teszt.',
    steps: [
      { prompt: 'ÖTLET: foglald össze, mit csináljon az alkalmazás; javasolj 2-3 változatot, válassz egyet, indokold.', task: 'text' },
      { prompt: 'FUNKCIÓLISTA: sorold fel a fő funkciókat prioritással (alap / jó / extra), és rögzítsd az adatmodellt (milyen adatokat kezel az app).', task: 'text' },
      { prompt: 'UI/UX TERV: vázold fel a képernyőket szövegesen (elemek, elrendezés, állapotok), mobilon és asztalon is használhatóan; adj színpalettát.', task: 'text' },
      { prompt: 'KÓDOLÁS: a funkciólista és UI-terv alapján írd meg a teljes alkalmazást (HTML fájl vagy a projekt nyelvéhez illő kódblokkok útvonallal).', task: 'code' },
      { prompt: 'TESZT: ellenőrzőlista alapján nézd át az appot (hibás bemenet, mobilon használhatóság), javíts, add meg a végleges kódot.', task: 'code' },
    ],
  },
  csapat: {
    id: 'csapat',
    name: 'Szerepkör-csapat',
    emoji: '🧑‍🤝‍🧑',
    desc: '6 AI-szerepkör dolgozik sorban a projekten: Tervező → Programozó → Hibakereső → Tesztelő → Kritikus → Vezető. Ugyanaz a modell is betöltheti mindet, eltérő szerepkörben.',
    steps: [
      {
        prompt:
          'SZEREPKÖR: TERVEZŐ. Készíts fejlesztési tervet: cél, fő funkciók, képernyők/HUD, vezérlés asztalon és mobilon, adatok/állapotok, nehézségi ív vagy használati forgatókönyvek. Strukturált, pontokba szedett terv legyen — még NE kódolj.',
        task: 'text',
      },
      {
        prompt:
          'SZEREPKÖR: PROGRAMOZÓ. A tervező tervének pontos követésével írd meg a TELJES, futtatható első verziót egyetlen fájlban (a projekt nyelvén). Minden tervezett fő funkció működjön; a látvány legyen egyszerű, de érthető. Csak a kódot és rövid változáslistát add.',
        task: 'code',
      },
      {
        prompt:
          'SZEREPKÖR: HIBAKERESŐ. Olvasd át a programozó kódját hibakereső szemmel: szintaxis, logikai hibák, el nemkezelt bemenetek, végtelen ciklusok, mobilon törő részek. Sorold fel a talált hibákat, majd add meg a JAVÍTOTT teljes fájlt.',
        task: 'code',
      },
      {
        prompt:
          'SZEREPKÖR: TESZTELŐ. Írj rövid, végrehajtható tesztlistát (mit kattints/gépelj be, mi az elvárt eredmény — asztalon ÉS mobilon), majd sorold fel, mely tesztek FALLNAK el a jelenlegi kód szerint és miért. Magyarázatot adj, kódot csak hibajavításhoz írj.',
        task: 'text',
      },
      {
        prompt:
          'SZEREPKÖR: KRITIKUS. Értékeld az eredményt őszintén: mi sikerült jól, mi gyenge (játékélmény/használhatóság, látvány, teljesítmény)? Adj maximum 5 konkrét, végrehajtható javítási javaslatot fontossági sorrendben — a felhasználó dönthet, melyeket kéri.',
        task: 'text',
      },
      {
        prompt:
          'SZEREPKÖR: VEZETŐ. Összegezd a csapat munkáját 5-8 mondatban: mi készült el, milyen állapotban van, mely javaslatokat érdemes először megcsinálni. Ezután add meg a VÉGLEGES, minden javított hibát tartalmazó teljes fájlt, hogy a projekt azonnal kipróbálható legyen.',
        task: 'code',
      },
    ],
  },
};

// Workflow — régi 4 lépéses játéksablon (kompatibilitás: a 'gyors' pipeline-)
export const GAME_PRESET_PROMPTS: string[] = PIPELINES.gyors.steps.map((s) => s.prompt);
