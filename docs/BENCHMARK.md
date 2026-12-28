# Minőségi benchmarkok — DOOM / Super Mario mérce

Sanyi mércéje: egy FPS érje el a **DOOM** szintjét, egy ugrabugra (platformer)
a **Super Mario** szintjét. Az AI az ötletből maga építi a vázat (terv,
grafika, hang, kód) — nem kész sablont paraméterez.

## Használat

Studio → ⚡ Workflow fül → 🎯 Minőségi mérce:

1. **👹 DOOM-szintű FPS** vagy **🍄 Mario-szintű platformer** gomb betölti a
   mérce-lépéssort (terv → paletta/style bible → grafika → hang → kód →
   kritikus teszt). A strukturált terv most a mechanikát, a pályákat, az
   ellenségeket, a győzelem/vereség feltételeit, az eszköz- és hanglistát,
   valamint a billentyűzetes és érintéses játszhatósági tervet is rögzíti.
2. Indítás a szokott módon, a saját modelljeiddel. A grafikai lépés
   sprite-sheeteket generál egyszínű háttérrel; a stúdió átlátszóvá teszi
   őket, palettát és animációs metaadatot rögzít.
3. A kódlépés eredménye pillanatképpel automatikusan a projektbe kerül
   (csonkolt kód nem), így az előnézet és a kritikus lépés a generált
   játékot látja. Utána automatikus ellenőrzés fut (szintaxis, hiányzó
   asszet-hivatkozás, konzolhiba), és képernyőkép készül az előnézetből.
   A kritikus lépés látó modell esetén megkapja a képernyőképet.
4. **Füstellenőrzés** gomb: smoke-validáció és pontonkénti elfogadási
   jelentés bizonyítékkal (✅ auto átment / ❌ auto bukott / 👁️ kézi).
   A smoke ellenőrzés: HTML-szerkezet, szkript-szintaxis, játékhurok,
   billentyűzetes bemenet, mobilos érintés/pointer vezérlés,
   gravitáció+ütközés, kamera, platformernél coyote time + ugráspuffer +
   változó ugrásmagasság, pályaadat mérete (csempe),
   asszet-hivatkozások (hiányzó/fel nem használt), sprite-animáció,
   hang/zene, győzelem/vereség állapot. Ez statikus füstjel, nem
   bizonyíték — az ugrásérzetet, a mobilos kezelhetőséget, a parallax
   mélységét és a végigjátszhatóságot játék közben kell megítélni.

## Gyakorlati korlátok (2026-12-15 élő Mario-futások)

- A grafikai lépés legfeljebb 8 képet, a hanglépés 8 hangot készít;
  a kimaradó tételek jelzést kapnak. Részleges képsiker nem állítja meg
  a workflow-t, a hiány a lépés eredményében látszik.
- Pollinations képgenerálás kulccsal a gen végponton megy; a klasszikus
  végpont ingyenes korlátja 1 kép/45 mp, ezért korlát-hibánál a stúdió
  a szolgáltató jelzése szerint vár és újrapróbál. Egy 8 képes készlet
  így is percekig tarthat, és egy részük elhasalhat kvóta miatt.
- Pollinations szövegnél az egyenleg a kimeneti tokenlimit alapján
  foglalódik: alacsony egyenlegnél a stúdió felezett limittel próbál
  újra, jegyzettel. A HTTP 200-ban érkező egyenleg-üzenetet hibaként
  kezeli, nem modellválaszként.
- A kódlépés tömör, teljes, lezárt kódot kér (kb. 14000 karakter);
  csonkolásnál egyszer rövidebb kóddal újrapróbál, utána őszinte hibát
  ad — félbevágott kód nem lesz „kész” lépés.

## Elfogadási lista (lényeg)

**DOOM-szintű FPS:** textúrázott falak és padló, nyitható ajtók, animált
sprite-ellenségek, fegyver visszarúgással, HUD élettel és lőszerrel, hangok,
végigjátszható pálya céllal, mobilos vezérlés, hiányzó asszet és konzolhiba
nélkül.

**Mario-szintű platformer:** csempealapú pálya, parallax háttér, animált hős
és ellenfelek, jó ugrásfizika (coyote time, ugráspuffer, változó
ugrásmagasság), érmék és blokkok, hosszú vagy több pálya, hangok és zene,
cél, mobilos vezérlés, hiányzó asszet és konzolhiba nélkül.

A pontos lépéssor és lista forrása: `src/lib/studio/benchmarks.ts`.
Kézzel írt benchmark-játék szándékosan nincs — a mérce az AI-generálást
méri, nem egy beépített demót.
