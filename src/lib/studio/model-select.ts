/* Kódstúdió — modellválasztó rutin (StoryAlive-ból átvett lényeg)
 * Tiszta, böngésző nélkül tesztelhető függvények:
 *  - modellbesorolás: szöveg / kód / kép / látás
 *  - élő modellista-válaszok értelmezése (Google, OpenAI-kompatibilis,
 *    Pollinations klasszikus tartalék)
 *  - kategóriánkénti tesztpromptok (képnél ANGOL prompt, magyar címke)
 *  - Google banana / Imagen útvonalválasztás, Puter txt2img csupasz név
 *  - őszinte kép-ellenőrzés: szöveges válasz SOHA nem „kép-siker"
 * Kulcsérték itt soha nem szerepel; a kulcsok a localStorage-ban élnek. */

export type ModelCategory = 'text' | 'code' | 'image' | 'vision';

/** [azonosító, megjelenített név, kategória] */
export type ModelEntry = [string, string, ModelCategory];

export const CATEGORY_LABELS_HU: Record<ModelCategory, string> = {
  text: 'szöveg',
  code: 'kód',
  image: 'kép',
  vision: 'látás',
};

export const CATEGORY_TEST_LABELS_HU: Record<ModelCategory, string> = {
  text: 'Teszt (szöveg)',
  code: 'Kódteszt',
  image: 'Képteszt',
  vision: 'Látásteszt',
};

/** Kategóriánkénti tesztprompt. A képprompt SZÁNDÉKOSAN angol (a
 *  képgenerátorok így értik megbízhatóan), a gomb/címke magyar. */
export const TEST_PROMPTS: Record<ModelCategory, string> = {
  text: 'Válaszolj egyetlen rövid mondattal: működsz?',
  code: 'Írj egy rövid JavaScript-függvényt, amely visszaad két szám összegét. Csak a kód.',
  image: 'A small red cube on a plain white background, simple studio lighting, centered',
  vision: 'Milyen színű ez a kép? Egy szóval válaszolj.',
};

/** 1×1 piros PNG (dataURL) a látásteszthez — valódi képbemenet, nem szöveg. */
export const VISION_TEST_PNG_DATAURL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==';

/** Szigorú képgenerátor-felismerés: ezek chatben nem használhatók,
 *  csak képgenerálásra (banana, Imagen, FLUX, DALL·E, gpt-image…). */
export function isImageGenerationModel(id: string): boolean {
  const s = (id || '').toLowerCase();
  return (
    /(^|\/)imagen[-/]/.test(s) ||
    /-image($|[-:])/.test(s) ||
    /(^|\/)(flux|dall-e|gpt-image|stable-diffusion|sd-|sdxl)/.test(s) ||
    /txt2img|text-to-image|image-generation/.test(s)
  );
}

const CODE_RE = /coder|codex|codestral|devstral|code-|-code|starcoder|deepseek-coder|qwen.*coder/i;
const VISION_RE =
  /vision|pixtral|llava|glm-4v|qwen.*-vl|gpt-4o|gpt-4\.1|gpt-5|gemini|claude|grok-4|llama-4|robotics/i;

/** Modell besorolása azonosító (és opcionális szolgáltatói kategória) alapján.
 *  Sorrend: szolgáltatói kategória > képgenerátor > kód > látás > szöveg.
 *  A látó modellek szövegre is jók, de a besorolás a legerősebb képességet
 *  jelzi — a workflow kiosztása a statikus lista sorrendjét is figyelembe veszi. */
export function classifyModel(id: string, providerCategory?: string): ModelCategory {
  const cat = (providerCategory || '').toLowerCase();
  if (cat === 'image') return 'image';
  if (cat === 'code') return 'code';
  if (cat === 'vision' || cat === 'multimodal') return 'vision';
  if (isImageGenerationModel(id)) return 'image';
  if (CODE_RE.test(id)) return 'code';
  if (VISION_RE.test(id)) return 'vision';
  return 'text';
}

/** Google Gemini élő modellista értelmezése.
 *  FIGYELEM (korábbi hiba): a generateContent a supportedGenerationMethods
 *  mezőben van, NEM a modell nevében — a névre szűrés üres listát adott.
 *  A képi modellek (banana = gemini-*-image, imagen-*) is bekerülnek,
 *  kép kategóriával; a csak embedding/attribution modellek kimaradnak. */
export function parseGoogleModels(d: unknown): ModelEntry[] {
  const models = (d as { models?: unknown[] })?.models;
  if (!Array.isArray(models)) return [];
  const out: ModelEntry[] = [];
  const seen = new Set<string>();
  for (const m of models) {
    const o = m as {
      name?: string;
      displayName?: string;
      supportedGenerationMethods?: string[];
    };
    if (!o?.name) continue;
    const id = String(o.name).replace(/^models\//, '');
    if (seen.has(id)) continue;
    const methods = o.supportedGenerationMethods || [];
    const isImagen = /^imagen[-/]/i.test(id);
    const usable =
      methods.includes('generateContent') ||
      methods.includes('predict') ||
      isImagen ||
      isImageGenerationModel(id);
    if (!usable) continue;
    if (/embedding|aqa|attribution/i.test(id)) continue;
    seen.add(id);
    out.push([id, o.displayName || id, classifyModel(id)]);
  }
  return out;
}

/** OpenAI-kompatibilis /models válasz (OpenRouter, Mistral, Together,
 *  DeepSeek, Kimi, GLM, Groq, Qwen, HF, helyi) értelmezése kategóriával.
 *  OpenRouter: architecture.modality; Mistral: capabilities;
 *  Together: type; egyébként azonosító-alapú besorolás. */
export function parseOpenAiCompatModels(d: unknown): ModelEntry[] {
  const data = Array.isArray(d) ? d : (d as { data?: unknown[] })?.data;
  if (!Array.isArray(data)) return [];
  const out: ModelEntry[] = [];
  const seen = new Set<string>();
  for (const m of data) {
    const o = m as {
      id?: string;
      name?: string;
      display_name?: string;
      type?: string;
      architecture?: { modality?: string; output_modalities?: string[] };
      capabilities?: { vision?: boolean; completion_chat?: boolean };
    };
    const id = o?.id || o?.name;
    if (!id || seen.has(id)) continue;
    // hang/embedding/moderáció nem chat-modell — ne vezessen félre
    if (/embedding|whisper|tts|moderation|rerank/i.test(id)) continue;
    seen.add(id);
    let hint: string | undefined;
    const outMods = o.architecture?.output_modalities || [];
    if (outMods.includes('image') || o.type === 'image') hint = 'image';
    else if (o.capabilities?.vision) hint = 'vision';
    else if ((o.architecture?.modality || '').includes('image->')) hint = 'vision';
    out.push([id, o.display_name || o.name || id, classifyModel(id, hint)]);
  }
  return out;
}

/** Pollinations klasszikus (text.pollinations.ai/models) tartaléklista.
 *  CSAK akkor használjuk, ha a gen.pollinations.ai/v1 elérhetetlen
 *  (hálózati hiba / 5xx) — kulcshibánál (401) őszinte hibát adunk,
 *  nem csendes tartalékot. A címke jelzi a tartalék forrást. */
export function parsePollinationsClassicModels(d: unknown): ModelEntry[] {
  const arr = Array.isArray(d) ? d : (d as { data?: unknown[] })?.data;
  if (!Array.isArray(arr)) return [];
  const out: ModelEntry[] = [];
  const seen = new Set<string>();
  for (const m of arr) {
    const o = m as { name?: string; id?: string; description?: string };
    const id = typeof m === 'string' ? m : o?.name || o?.id;
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push([id, (o?.description || id) + ' (Pollinations, klasszikus tartalék)', classifyModel(id)]);
  }
  return out;
}

/** Google képi útvonal: CSAK az imagen-* megy :predict-re, minden más
 *  képi modell (banana: gemini-*-image) generateContent + IMAGE. */
export function googleImageRoute(model: string): 'predict' | 'generateContent' {
  return /^imagen[-/]/i.test((model || '').replace(/^models\//, '')) ? 'predict' : 'generateContent';
}

/** Puter txt2img: csupasz modellnév kell (szolgáltató-előtag nélkül),
 *  pl. 'google/gemini-2.5-flash-image' → 'gemini-2.5-flash-image'. */
export function puterBareModel(model: string): string {
  const s = (model || '').trim();
  const slash = s.lastIndexOf('/');
  return slash >= 0 ? s.slice(slash + 1) : s;
}

/** Pollinations kép-végpont modellparamétere az élő lista azonosítójából:
 *  'black-forest-labs/flux.1-schnell' → 'flux'; ismeretlennél a csupasz név. */
export function pollinationsImageModelParam(model: string): string {
  const bare = puterBareModel(model).toLowerCase();
  if (bare.startsWith('flux')) return 'flux';
  if (bare.startsWith('turbo')) return 'turbo';
  return bare;
}

/** Statikus (beépített) + élő lista egyesítése: a beépített sorrend és
 *  kategória az elsődleges (tartalék akkor is van, ha az élő lekérés
 *  elbukik), az élő lista új modelljei kategóriával csatlakoznak. */
export function mergeModelLists(
  base: [string, string, string][],
  dyn: [string, string, string?][],
  custom?: string
): ModelEntry[] {
  const out: ModelEntry[] = [];
  const seen = new Set<string>();
  const push = (id: string, name: string, cat?: string) => {
    if (!id || seen.has(id)) return;
    seen.add(id);
    const c: ModelCategory =
      cat === 'code' || cat === 'image' || cat === 'vision' || cat === 'text'
        ? cat
        : classifyModel(id);
    out.push([id, name || id, c]);
  };
  if (custom) push(custom, custom, classifyModel(custom));
  for (const [id, name, cat] of base) push(id, name, cat);
  for (const [id, name, cat] of dyn) push(id, name, cat);
  return out;
}

/** Modellkeresés + kategóriaszűrő (a kiválasztott modell mindig látszik,
 *  hogy a legördülő ne ürüljön ki keresés közben). */
export function filterModels(
  models: ModelEntry[],
  query: string,
  category: ModelCategory | 'all',
  keepId?: string
): ModelEntry[] {
  const q = (query || '').trim().toLowerCase();
  return models.filter(([id, name, cat]) => {
    if (keepId && id === keepId) return true;
    if (category !== 'all' && cat !== category) return false;
    if (!q) return true;
    return id.toLowerCase().includes(q) || name.toLowerCase().includes(q);
  });
}

/** Őszinte kép-ellenőrzés: csak valódi képadat számít sikernek.
 *  Szöveges válasz, üres vagy túl kicsi adat → hiba, sosem „siker". */
export function assertImageDataUrl(dataUrl: string, minBytes = 1000): number {
  const m = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/i.exec((dataUrl || '').trim());
  if (!m) {
    throw new Error(
      'A képgenerátor nem képet adott vissza (szöveges vagy érvénytelen válasz) — ez nem számít sikernek.'
    );
  }
  const bytes = Math.floor((m[2].length * 3) / 4);
  if (bytes < minBytes) {
    throw new Error(`A képgenerátor gyanúsan kicsi képet adott (${bytes} bájt) — nem számít sikernek.`);
  }
  return bytes;
}

/** Google generateContent válaszból kép kinyerése (inlineData rész).
 *  Ha csak szöveg jött, őszinte hibát dobunk. */
export function extractGoogleImageDataUrl(d: unknown): string {
  const parts =
    (d as { candidates?: { content?: { parts?: { inlineData?: { mimeType?: string; data?: string }; text?: string }[] } }[] })
      ?.candidates?.[0]?.content?.parts || [];
  for (const p of parts) {
    if (p.inlineData?.data) {
      return `data:${p.inlineData.mimeType || 'image/png'};base64,${p.inlineData.data}`;
    }
  }
  const text = parts.map((p) => p.text || '').join('').slice(0, 160);
  throw new Error(
    'A Google képi modell nem képet adott vissza' + (text ? ` (szöveg jött helyette: „${text}”)` : '') + ' — nem számít sikernek.'
  );
}

/** Google Imagen :predict válaszból kép kinyerése (bytesBase64Encoded). */
export function extractImagenDataUrl(d: unknown): string {
  const preds = (d as { predictions?: { bytesBase64Encoded?: string; mimeType?: string }[] })?.predictions || [];
  const p = preds.find((x) => x.bytesBase64Encoded);
  if (!p?.bytesBase64Encoded) {
    throw new Error('Az Imagen nem adott vissza képet — nem számít sikernek.');
  }
  return `data:${p.mimeType || 'image/png'};base64,${p.bytesBase64Encoded}`;
}

/** OpenAI-kompatibilis images/generations válasz ellenőrzése. */
export function extractOpenAiImageDataUrl(d: unknown): string {
  const item = (d as { data?: { b64_json?: string; url?: string }[] })?.data?.[0];
  if (item?.b64_json) return `data:image/png;base64,${item.b64_json}`;
  if (item?.url && /^https?:\/\//.test(item.url)) return item.url;
  throw new Error('A képgenerátor nem képet adott vissza — nem számít sikernek.');
}
