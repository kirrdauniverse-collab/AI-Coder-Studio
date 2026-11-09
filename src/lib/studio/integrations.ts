/* Kódstúdió — integrációk: célplatformok és platform-export
 * A „célplatform" két dolgot csinál:
 *  1) átszabja az AI rendszerutasításait (pl. Roblox → Luau, Unity → C#),
 *     tehát a stúdió AI-ja NATÍV kódot ír a választott platformhoz;
 *  2) platform-kész ZIP-exportot ad (mappastruktúra + README + publikálási
 *     ellenőrzőlista + készen adott konverziós prompt).
 * A tényleges build/kiadás a platform saját eszközével történik (Unity Editor,
 * Roblox Studio, steamcmd stb.) — ezt a README lépésről lépésre leírja. */

import JSZip from 'jszip';
import { downloadBlob, extOf, slugify } from './exporters';
import type { Project } from './types';

export interface PlatformDef {
  id: string;
  name: string;
  emoji: string;
  desc: string;
  lang: string; // cél-nyelv/fájlformátum megnevezés
  aiRules: string; // rendszerprompt-bővítmény
  folder: string; // ZIP belső gyökérmappa
  checklist: string[]; // publikálási/build lépések
}

export const PLATFORMS: Record<string, PlatformDef> = {
  web: {
    id: 'web',
    name: 'Web (alapértelmezett)',
    emoji: '🌐',
    desc: 'Böngészőben futó HTML/CSS/JS — az előnézetben azonnal működik.',
    lang: 'HTML/JS',
    aiRules: '',
    folder: 'web',
    checklist: ['index.html megnyitása böngészőben', 'Opcionális: feltöltés bármelyik statikus tárhelyre'],
  },
  roblox: {
    id: 'roblox',
    name: 'Roblox',
    emoji: '🟥',
    desc: 'Luau szkriptek Roblox Studióba, kliens/szerver felbontással.',
    lang: 'Luau (Roblox)',
    aiRules:
      'A cél a Roblox platform. A kód Luau nyelven készüljön (NEM HTML/JS): minden szkript külön kódblokkban, a blokk jelölése tartalmazza a célhelyet, pl. ```lua ServerScriptService/GameManager.lua vagy ```lua StarterPlayerScripts/HUD.client.lua (.client = LocalScript). Használj Roblox szolgáltatásokat (game:GetService(...): Players, ReplicatedStorage, RunService, TweenService), instance-okat Instance.new-fal, RemoteEventet a kliens–szerver kommunikációhoz. Minden válasz végén adj rövid, számozott Roblox Studio beszúrási útmutatót: melyik objektumtípusba (Script/LocalScript/ModuleScript) és melyik szolgáltatás alá kerüljön a fájl.',
    folder: 'roblox',
    checklist: [
      'Roblox Studio megnyitása → új Baseplate',
      'A src mappában lévő .lua fájlok tartalmát Script / LocalScript / ModuleScript objektumokba másolni (a fájlnév jelzi: .client = LocalScript)',
      'ServerScriptService és StarterPlayerScripts elhelyezés a README szerint',
      'Test → Play tesztelés, majd File → Publish to Roblox',
    ],
  },
  unity: {
    id: 'unity',
    name: 'Unity',
    emoji: '🎮',
    desc: 'C# szkriptek (MonoBehaviour) Unity projektbe, illesztési lépésekkel.',
    lang: 'C# (Unity)',
    aiRules:
      'A cél a Unity engine. A kód C# nyelven készüljön (NEM HTML/JS): minden szkript külön kódblokkban, a blokk jelölése a fájlútvonal, pl. ```csharp Assets/Scripts/PlayerController.cs. Használj MonoBehaviour osztályokat, [SerializeField] mezőket, Rigidbody/CharacterController fizikát, Input rendszert (GetKey/GetAxis). Minden válasz végén adj Unity-illesztési lépéslistát: melyik GameObject-re csatolódik a szkript, milyen komponensek kellenek, Prefab-hozzárendelések.',
    folder: 'unity',
    checklist: [
      'Unity Hub → új 2D/3D projekt',
      'Az Assets/Scripts tartalom másolása a projekt Assets mappájába',
      'GameObject-ek létrehozása és a szkriptek csatolása (Add Component)',
      'Inspectorban referenciák bekötése, Play teszt',
    ],
  },
  unreal: {
    id: 'unreal',
    name: 'Unreal Engine 5',
    emoji: '🕹️',
    desc: 'Blueprint-folyamat leírás + C++ Actor osztályok UE5-höz.',
    lang: 'C++ / Blueprint (UE5)',
    aiRules:
      'A cél az Unreal Engine 5. Kétféle kimenetet adj: (1) Blueprint-folyamatot szövegesen, csomópontonként (Esemény → Csomópont → Bekötések formában), (2) C++ kódot UCLASS/AActor osztályként UPROPERTY/UPROPERTY makrókkal, a blokk jelölése a fájlútvonal, pl. ```cpp Source/Kodstudio/KodstudioActor.h. Minden válasz végén adj fordítási útmutatót (Live Coding / Build) és asset-függőségeket.',
    folder: 'unreal',
    checklist: [
      'Epic Games Launcher → UE5 új projekt (C++ sablon vagy Blueprint)',
      'Source fájlok bemásolása, projekt .uproject jobb klikk → Generate Project Files',
      'Visual Studio / Rider: Build, majd Live Coding',
      'Blueprint-ek összeállítása a leírás szerint',
    ],
  },
  godot: {
    id: 'godot',
    name: 'Godot 4',
    emoji: '🤖',
    desc: 'GDScript szkriptek + scene-fa felépítés Godot 4-hez.',
    lang: 'GDScript (Godot 4)',
    aiRules:
      'A cél a Godot 4. A kód GDScript legyen (NEM HTML/JS): minden szkript külön kódblokkban, a blokk jelölése a projektbeli útvonal, pl. ```gdscript res://scripts/jatek.gd. Használj Godot 4 API-t (@export, @onready, signal, move_and_slide, CharacterBody2D). Minden válasz végén add meg a scene-fa felépítését szövegesen (csomópontok listája: Node2D → Sprite2D → CollisionShape2D stb.) és melyik Node-ra csatolódik a szkript.',
    folder: 'godot',
    checklist: [
      'Godot 4 → New Project',
      'scripts mappa tartalmának bemásolása, Node-ok létrehozása a scene-fa leírás szerint',
      'Szkriptek csatolása a csomópontokra (Attach Script)',
      'F5 futtatás',
    ],
  },
  gamemaker: {
    id: 'gamemaker',
    name: 'GameMaker',
    emoji: '🎲',
    desc: 'GML kód objektum és esemény szerint bontva (Create/Step/Draw).',
    lang: 'GML (GameMaker)',
    aiRules:
      'A cél a GameMaker. A kód GML legyen (NEM HTML/JS): objektumonként külön kódblokk, és blokkon belül jelöld az eseményt, pl. ```gml obj_jatekos/Create vagy ```gml obj_jatekos/Step. Használj GameMaker-függvényeket (sprite_index, hspeed/vspeed vagy fizika, room_goto, draw_*). Minden válasz végén adj GameMaker-lépéslistát: sprite-ok, objektumok, szobák létrehozása, események hozzárendelése.',
    folder: 'gamemaker',
    checklist: [
      'GameMaker → új projekt (GameMaker Language)',
      'Sprite-ok importálása (vagy placeholder)',
      'Objektumok létrehozása, a GML kód beillesztése a megfelelő eseménybe',
      'Room összeállítása és futtatás (F5)',
    ],
  },
  construct: {
    id: 'construct',
    name: 'Construct 3',
    emoji: '🧩',
    desc: 'Esemény-táblázat szöveges leírás + opcionális JS scripting.',
    lang: 'Események / JS (Construct 3)',
    aiRules:
      'A cél a Construct 3. Adj esemény-táblázatot szövegesen, soronként: „Esemény: Feltétel → Akció" formában (pl. „On start of layout → Spawn enemy at (100,100)"). Ha kód kell, a Construct scripting API-t használd (runtime.objects.*, addEventListener), a blokk jelölése ```javascript scripts/normalizalo.js. Adj projektbeállítási útmutatót (layout méret, objektumtípusok, viselkedések: Platform, Bullet, Solid).',
    folder: 'construct',
    checklist: [
      'Construct 3 → New Project',
      'Objektumtípusok létrehozása (Sprite, Text, stb.) a leírás szerint',
      'Event sheet összeállítása a szöveges leírásból',
      'Viselkedések (behaviors) hozzáadása, Preview (F4)',
    ],
  },
  itchio: {
    id: 'itchio',
    name: 'itch.io',
    emoji: '🕹️',
    desc: 'HTML5 játék csomag + oldalleírás és buter parancsok.',
    lang: 'HTML5 csomag',
    aiRules:
      'A cél az itch.io közzététel. A játék maradjon önálló HTML-fájlban (minden beágyazva). Minden válasz végén adj: (1) rövid magyar oldalleírást, (2) 5-8 címkét (tag), (3) ellenőrzőlistát a feltöltéshez (index.html a ZIP gyökerében, Kind of project: HTML), (4) buter parancsot: butler push buildmappa felhasznalonev/jateknev:html5. Fejlesztéskor is tartsd be az egyfájlos HTML korlátot.',
    folder: 'itchio',
    checklist: [
      'A HTML fájl csomagolása ZIP-be (index.html a gyökérben)',
      'itch.io → Upload new project → Kind of project: HTML',
      'ZIP feltöltése, „This file will be played in the browser" bejelölve',
      'Oldalleírás, borító (630×500), címkék, View page → Publish',
    ],
  },
  steam: {
    id: 'steam',
    name: 'Steam',
    emoji: '♨️',
    desc: 'Steamworks-készlet: build struktúra, steamcmd lépések, grafikai méretek.',
    lang: 'Build-készlet (Steamworks)',
    aiRules:
      'A cél a Steam közzététel. A kód maradhat webes technológián (a játékot asztali futtathatóvá Electron vagy Tauri csomagolja) — ennek felállítását mindig írd le. Minden válasz végén add: (1) depot/build struktúrát (build mappa, app_build_<appid>.vdf és depot_build_<depotid>.vdf sablonok tartalmával), (2) steamcmd parancssort (login, +run_app_build, quit), (3) szükséges Steam-grafikák méretlistáját (kapszula 1232×456, fejléc 920×430, hero 1920×620, függvénytár 600×900), (4) rövid magyar üzleti/jogi checklistát ( ár, régiók, tartalomjelölés).',
    folder: 'steam',
    checklist: [
      'Steamworks partner fiók → Create new App (fizetős appdíj)',
      'Depók létrehozása, app_build / depot_build .vdf fájlok kitöltése',
      'steamcmd +login USER +run_app_build ../scripts/app_build_XXXX.vdf +quit',
      'Store oldal: grafikák a méretlista szerint, tartalomjelölés, árazás',
      'Build review kérése, majd kiadás dátum',
    ],
  },
};

/* ————— Platform-kész ZIP export ————— */

function platformReadme(p: Project, def: PlatformDef): string {
  const base = slugify(p.name);
  const lines: string[] = [];
  lines.push('# ' + p.name + ' — ' + def.emoji + ' ' + def.name + ' export');
  lines.push('');
  lines.push('Célplatform: **' + def.name + '** (' + def.lang + ')');
  lines.push('Készült: ' + new Date().toLocaleString('hu-HU') + ' — Kódstúdió');
  lines.push('');
  lines.push('## Mi van a csomagban');
  lines.push('- `' + def.folder + '/` — a projekt fájljai (a forrás az AI-val ' + def.lang + ' formátumra hangolt)');
  lines.push('- Ez a README: illesztési és publikálási ellenőrzőlista');
  lines.push('- `kodstudio-meta.json` — projekt metaadatok');
  lines.push('');
  lines.push('## Illesztés / publikálás lépései');
  def.checklist.forEach((s, i) => lines.push((i + 1) + '. ' + s));
  lines.push('');
  lines.push('## Konverziós prompt (ha a forrás még webes)');
  lines.push('Másold be ezt a Kódstúdió AI-chatjébe (vagy bármelyik modellhez):');
  lines.push('');
  lines.push('> ' + def.aiRules.slice(0, 400));
  lines.push('> A projekt forráskódja a csatolt fájlokban — konvertáld ' + def.lang + ' formátumra, fájlanként külön kódblokkban.');
  lines.push('');
  lines.push('## Kiadás');
  lines.push('A végleges build és a bolti közzététel a platform saját eszközével történik (Roblox Studio / Unity Editor / steamcmd / itch.io feltöltő). Ez a csomag a forráskódot és az útmutatót tartalmazza.');
  return lines.join('\n');
}

export async function exportPlatformZip(p: Project, platformId: string): Promise<void> {
  const def = PLATFORMS[platformId] || PLATFORMS.web;
  const zip = new JSZip();
  const base = slugify(p.name);
  const dir = zip.folder(def.folder)!;
  for (const f of p.files) {
    const ext = extOf(f);
    const fname = f.name.includes('.') ? f.name : `${f.name}.${ext}`;
    dir.file(fname, f.code);
  }
  // asszetek is menjenek (képek/hangok dataURL-ből)
  const assetsDir = zip.folder('assets')!;
  let assetCount = 0;
  for (const a of p.assets) {
    if (a.type === 'image' || a.type === 'audio') {
      const m = /^data:[^;]+;base64,(.*)$/.exec(a.data);
      if (m) {
        assetsDir.file(a.name, m[1], { base64: true });
        assetCount++;
      }
    } else {
      assetsDir.file(a.name, a.data);
      assetCount++;
    }
  }
  zip.file('README-' + def.id.toUpperCase() + '.md', platformReadme(p, def));
  zip.file('kodstudio-meta.json', JSON.stringify({
    nev: p.name,
    platform: def.id,
    platform_nev: def.name,
    letrehozva: new Date(p.created).toISOString(),
    frissitve: new Date(p.updated).toISOString(),
    nyelv: p.lang,
    asszetek: assetCount,
  }, null, 2));
  const blob = await zip.generateAsync({ type: 'blob' });
  downloadBlob(blob, `${base}-${def.id}.zip`);
}
