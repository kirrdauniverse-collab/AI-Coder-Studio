# 2026-12-27 — új sablonok headless bizonyítása

A hét új sablont headless Chromiumban nyitottam meg, és a fő játékmenetet automatizáltan végigpróbáltam. A `report.json` a mért állapotokat tartalmazza.

- `gazdasag-desktop.png` és `gazdasag-mobile.png`: termelés, eladás, bérlés, fejlesztés és napváltás után.
- `horgasz-desktop.png` és `horgasz-mobile.png`: dobás és húzás után a tavon.
- `grafikus-kaland-gyozes.png` és `grafikus-kaland-mobile.png`: kulcs, lámpa és pince után elért győzelem.
- `szoveges-kaland-gyozes.png` és `szoveges-kaland-mobile.png`: térkép, amulett és kijárat után elért győzelem.
- `puzzle-desktop.png` és `puzzle-mobile.png`: szabályos csúsztató lépés után.
- `bujocska-gyozes.png` és `bujocska-mobile.png`: öt kört túlélő győzelem.
- `szamharc-fps-gyozes.png` és `szamharc-fps-mobile.png`: húsz számcélponttal elért győzelem.

A telefonos képek 390×844-es nézetben készültek. A `*-touch.png` fájlok és a `touch-report.json` egy külön, touch-képes Chromium-contextben készült érintéses próbát mutat: mind a hét sablonban működött az érintéses művelet, a két kaland és a bújócska érintéssel is győzelmet ért el, az FPS-ben pedig érintéses lövés talált el célpontot.

A próbák ideiglenes Playwright/Chromium telepítéssel futottak; a repó függőségei nem változtak. A sablonok offline HTML-fájlok, külső hálózati hivatkozás nélkül.
