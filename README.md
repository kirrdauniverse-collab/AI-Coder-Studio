# AI-Coder-Studio — Kódstúdió

**Makes any application by AI planner, coder** — alkalmazáskészítés kódolási tudás nélkül: természetes nyelvű utasításokkal az AI megírja a kódot, az eredmény azonnal látszik az élő előnézetben.

A Kódstúdió **független projekt** — nem épül más repók (pl. RETROHUB, StoryAliveStudio) kódjára vagy dokumentációjára.

## Mit tud?

- **Szerkesztő + élő előnézet**: CodeMirror szerkesztő, többfájlos projektek, futtatók: HTML / JavaScript / TypeScript / React / CSS / Python (Pyodide) — konzol-naplóval
- **AI chat**: 15 szolgáltató (kulcs nélküli alapértelmezés: **Pollinations**), élő modellista, kedvencek, tartalék mód, teszt (✅/❌), ✨ prompt-segéd, 🎭 műfajrendszer, 📎 csatolások
- **⚡ Workflow Manager**: lépéssor több modell között — minden lépés kimenete kontextus a következőnek, Stop/folytatás, 🎮 4 lépéses játéksablon, lépésenkénti szolgáltató-/modellválasztás
- **Studio fülek**: 📦 Asszetek · 🧩 Komponensek · 🎬 Jelenetek · ⚡ Workflow
- **Új generációs kiegészítők**: ZIP-export, szerver-oldali munkamenet-mentés, iteratív hibajavítás („futtattam, javítgass”)
- **Biztonság**: nincs beágyazott kulcs — az API-kulcsok kizárólag a böngésző localStorage-ában élnek; a szerver mentés kulcsmentes

## Futtatás

```bash
bun install
bun run dev        # http://localhost:3000
```

## Technikai alap

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · shadcn/ui · Zustand · CodeMirror 6 · JSZip · Pyodide

## Fő fájlok

| Útvonal | Szerep |
|---|---|
| `src/app/page.tsx` | belépési pont |
| `src/app/api/session/route.ts` | munkamenet-mentés API (kulcsmentes) |
| `src/lib/studio/constants.ts` | 15 szolgáltató, műfajok, nyelvek, sablonok |
| `src/lib/studio/store.ts` | központi állapot (Zustand) |
| `src/lib/studio/ai.ts` | AI-hívó réteg (OpenAI-kompatibilis + Gemini + Puter) |
| `src/lib/studio/preview.ts` | előnézeti motorok + kódblokk-kinyerés |
| `src/components/studio/` | felületi komponensek |

## Fejlesztési szabályok (állandók)

1. A kommunikáció nyelve **magyar**.
2. Meglévő funkció, gomb vagy eseménykezelő **nem törölhető**.
3. Új funkció csak **előzetes egyeztetés** után.
4. Minden leadás **teljes, futtatható kód + változásnapló** (`CHANGELOG.txt`).

Részletes állapot, tesztek és korlátok: **`CHANGELOG.txt`**.
