/* Kódstúdió — típusdefiníciók
 * Minden adattípus egy helyen, hogy a komponensek egységesen hivatkozhassanak.
 * A projekt nyelve, fájljai, chatje, asszetek, komponensei, jelenetei és
 * workflow-lépéssora egyetlen Project objektumban él. */

export type View = 'projects' | 'studio' | 'code' | 'preview' | 'ai';

export type LangKey =
  | 'html'
  | 'javascript'
  | 'typescript'
  | 'react'
  | 'nextjs'
  | 'css'
  | 'python'
  | 'text';

export type Runner = 'html' | 'js' | 'ts' | 'react' | 'css' | 'py' | null;

export interface ProjectFile {
  id: string;
  name: string;
  lang: LangKey;
  code: string;
}

export interface ChatAttachment {
  kind: 'file' | 'asset';
  name: string;
}

export interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
  atts?: ChatAttachment[];
  ts: number;
  meta?: string;
}

export interface Asset {
  id: string;
  name: string;
  type: 'image' | 'audio' | 'json' | 'text' | 'other';
  data: string; // dataURL vagy szöveg
  size?: number;
}

export interface ComponentItem {
  id: string;
  name: string;
  code: string;
}

export interface SceneItem {
  id: string;
  name: string;
  template: 'story' | 'game' | 'ui';
  data: unknown;
}

export type WfStatus = 'pending' | 'run' | 'done' | 'error' | 'stopped';

export interface WfStep {
  id: string;
  prompt: string;
  pid: string;
  model: string;
  status: WfStatus;
  result: string;
  error: string;
  meta: string;
}

export interface Workflow {
  steps: WfStep[];
  running: boolean;
}

/** Projekt-pillanatkép: a fájlok állapota egy időpontban (visszaállításhoz).
 *  Automatikusan készül minden AI-kódbeillesztés ELŐTT, és kézzel is kérhető. */
export interface ProjectSnapshot {
  id: string;
  at: number; // időpont (Date.now())
  reason: string; // miért készült (pl. „AI kód beillesztése előtt”)
  files: { id: string; name: string; lang: LangKey; code: string }[]; // a fájlok másolata
}

export interface Project {
  id: string;
  name: string;
  created: number;
  updated: number;
  lang: LangKey; // projekt fő nyelve (AI-promptokhoz, fő fájl)
  files: ProjectFile[]; // többfájlos támogatás — files[0] a fő fájl
  activeFileId: string;
  chat: ChatMsg[];
  assets: Asset[];
  components: ComponentItem[];
  scenes: SceneItem[];
  workflow: Workflow;
  snapshots?: ProjectSnapshot[]; // utolsó ~10 pillanatkép ( régi projekteknél hiányozhat)
}

export interface ModelInfo {
  fav?: boolean;
  note?: string;
  test?: { ok: boolean };
}

export interface Settings {
  provider: string;
  fallback: boolean; // Tartalék mód: hiba esetén a kedvencekkel próbálkozik
  autoApply: boolean; // Auto-beillesztés: az utolsó kódblokk a szerkesztőbe
  selected: Record<string, string>; // szolgáltatónként kiválasztott modell
  custom: Record<string, string>; // egyéni modell-azonosító szolgáltatónként
  info: Record<string, ModelInfo>; // 'pid::model' kulcsokon modell-jegyzetek
  localType: 'ollama' | 'lmstudio' | 'gpt4all';
  localUrl: string;
  genre: string; // '' = általános
  platform: string; // célplatform (integrációk) — 'web' = alapértelmezett
}

export type ProviderKey =
  | 'openrouter'
  | 'mistral'
  | 'openai'
  | 'google'
  | 'deepseek'
  | 'grok'
  | 'qwen'
  | 'glm'
  | 'kimi'
  | 'huggingface'
  | 'together'
  | 'groq'
  | 'puter'
  | 'pollinations'
  | 'local';

export interface CodeBlock {
  lang: string;
  code: string;
}

export interface ToastKind {
  kind: 'success' | 'error' | 'warn' | 'info';
  text: string;
}
