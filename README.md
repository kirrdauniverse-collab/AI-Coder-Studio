# AI-Coder-Studio — Kódstúdió

**Makes any application by AI planner, coder** — alkalmazáskészítés kódolási tudás nélkül: természetes nyelvű utasításokkal az AI megírja a kódot, az eredmény azonnal látszik az élő előnézetben.

A Kódstúdió **független projekt** — nem épül más repók (pl. RETROHUB, StoryAliveStudio) kódjára vagy dokumentációjára.

## Mit tud?

- **Szerkesztő + élő előnézet**: CodeMirror szerkesztő, többfájlos projektek, futtatók: HTML / JavaScript / TypeScript / React / CSS / Python (Pyodide) — konzol-naplóval
- **AI chat**: 15 szolgáltató (kulcs nélküli alapértelmezés: **Pollinations**), élő modellista, kedvencek, tartalék mód, teszt (✅/❌), ✨ prompt-segéd, 🎭 műfajrendszer, 📎 csatolások, **streaming válaszok** (SSE)
- **⚡ Workflow Manager**: lépéssor több modell között — minden lépés kimenete kontextus a következőnek, Stop/folytatás, lépésenkénti szolgáltató-/modellválasztás, 🧑‍🤝‍🧑 **Szerepkör-csapat** sablon (Tervező → Programozó → Hibakereső → Tesztelő → Kritikus → Vezető)
- **Studio fülek**: 📦 Asszetek · 🧩 Komponensek · 🎬 Jelenetek · ⚡ Workflow
- **Biztonságos munka**: projekt-**pillanatképek** automatikusan minden AI-beillesztés előtt + visszaállítás; **ZIP-export és ZIP-import**; iteratív hibajavítás („futtattam, javítgass”)
- **Biztonság**: nincs beágyazott kulcs — az API-kulcsok kizárólag a böngésző localStorage-ában élnek; a szerver mentés kulcsmentes; opcionális `SESSION_PIN` kód a szerver-oldali mentéshez

## Futtatás

```bash
bun install
bun run dev        # http://localhost:3000
```

Opcionális: a szerver-oldali munkamenet-mentés kódvédése — `SESSION_PIN=<kód> bun run dev` — ekkor a /api/session hívásokhoz `x-session-pin` fejléc kell (az app egyszer rákérdez, és megjegyzi).

## Technikai alap

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · shadcn/ui · Zustand · CodeMirror 6 · JSZip · Pyodide

## Fő fájlok

| Útvonal | Szerep |
|---|---|
| `src/app/page.tsx` | belépési pont |
| `src/app/api/session/route.ts` | munkamenet-mentés API (kulcsmentes, PIN-védhető) |
| `src/lib/studio/constants.ts` | 15 szolgáltató, műfajok, nyelvek, sablonok, workflow-pipeline-ok |
| `src/lib/studio/store.ts` | központi állapot (Zustand) |
| `src/lib/studio/ai.ts` | AI-hívó réteg (OpenAI-kompatibilis + Gemini + Puter, streaming) |
| `src/lib/studio/preview.ts` | előnézeti motorok + kódblokk-kinyerés |
| `src/components/studio/` | felületi komponensek |
| `tests/unit/` | egységtesztek (`bun test`) |

## Fejlesztési szabályok (állandók)

1. A kommunikáció nyelve **magyar**.
2. Meglévő funkció, gomb vagy eseménykezelő **nem törölhető**.
3. Új funkció csak **előzetes egyeztetés** után.
4. Minden leadás **teljes, futtatható kód + változásnapló** (`download/CHANGELOG.txt`).

Részletes állapot, tesztek és korlátok: **`download/CHANGELOG.txt`**.
