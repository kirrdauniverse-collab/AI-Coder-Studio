# Minőségi benchmarkok — DOOM / Super Mario mérce

Sanyi mércéje: egy FPS érje el a **DOOM** szintjét, egy ugrabugra (platformer)
a **Super Mario** szintjét. Az AI az ötletből maga építi a vázat (terv,
grafika, hang, kód) — nem kész sablont paraméterez.

## Használat

Studio → ⚡ Workflow fül → 🎯 Minőségi mérce:

1. **👹 DOOM-szintű FPS** vagy **🍄 Mario-szintű platformer** gomb betölti a
   mérce-lépéssort (terv → paletta/style bible → grafika → hang → kód →
   kritikus teszt).
2. Indítás a szokott módon, a saját modelljeiddel. A grafikai lépés
   sprite-sheeteket generál egyszínű háttérrel; a stúdió átlátszóvá teszi
   őket, palettát és animációs metaadatot rögzít.
3. A kódlépés után automatikus ellenőrzés fut (szintaxis, hiányzó
   asszet-hivatkozás, konzolhiba), és képernyőkép készül az előnézetből.
   A kritikus lépés látó modell esetén megkapja a képernyőképet.
4. **Füstellenőrzés** gomb: automatikus jelzések a kód alapján. Ez füstjel,
   nem bizonyíték — a kézi elfogadási tételeket játék közben kell megítélni.

## Elfogadási lista (lényeg)

**DOOM-szintű FPS:** textúrázott falak és padló, nyitható ajtók, animált
sprite-ellenségek, fegyver visszarúgással, HUD élettel és lőszerrel, hangok,
végigjátszható pálya céllal, hiányzó asszet és konzolhiba nélkül.

**Mario-szintű platformer:** csempealapú pálya, parallax háttér, animált hős
és ellenfelek, jó ugrásfizika, érmék és blokkok, hosszú vagy több pálya,
hangok és zene, cél, hiányzó asszet és konzolhiba nélkül.

A pontos lépéssor és lista forrása: `src/lib/studio/benchmarks.ts`.
Kézzel írt benchmark-játék szándékosan nincs — a mérce az AI-generálást
méri, nem egy beépített demót.
