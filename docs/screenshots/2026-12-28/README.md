# 2026-12-28 — gazdasági sablon javított játékpróbája

A `gazdasag-gyozes.png` a valódi gombokkal lejátszott győzelmi állapotot mutatja: 3336 pénz, 11. nap, győzelem a 3000-es cél felett.

A `gazdasag-vereseg.png` ugyanazzal a piaci véletlenszámmal, de eladás nélküli rossz stratégiával készült: 800 pénz, vereség.

A `report.json` a két próba mért állapotát tartalmazza. A próba headless Chromiumban, a sablon valódi HTML-jével futott; a repó függőségei nem változtak.

## Számháború — 3D bújócska

A `szamharc-3d-sapka.png` WebGL-renderelt első nézetes labirintust és a sapkán látható `3` számot mutatja. A `szamharc-3d-gyozes.png` a négy helyes számbegépelés utáni `4/4` felismerést és győzelmi üzenetet rögzíti. A `szamharc-3d-mobile.png` 390×844-es nézetet, a sapkás képet és a begépelt számot mutatja; az érintéses Előre gomb a pozíciót 1.50-ről 1.74-re mozgatta.

A `szamharc-3d-report.json` a WebGL-program, a mozgás, a győzelem és a konzolhibák állapotát tartalmazza. A billentyűzetes próba alatt a W lenyomva tartása mellett a `3` szám is az inputba került, így a futás közbeni gépelés is bizonyított. A böngészős győzelmi próba a valódi `submitGuess` függvényt hívta; a teszt a nézetet az egyes ellenfelek mellé állította, ezért ez nem kézi, teljes végigjátszás bizonyítéka.
