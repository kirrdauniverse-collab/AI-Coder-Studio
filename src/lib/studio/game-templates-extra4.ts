/* Kódstúdió — játék-környezet sablonok (5. csomag)
 * Főmenü beállításokkal (hang, nehézség, grafika, nyelv, irányítás —
 * localStorage-ban mentve) és animált töltőképek csomagja, mind a stúdió
 * meglévő demóihoz illő, rajzolt grafikával. Mind önálló futtatható HTML. */

import type { GameTemplate } from './game-templates-extra';

const HEAD = '<!doctype html>\n<html lang="hu"><head><meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<style>';

const DARK =
  'body{margin:0;background:#0b1020;color:#e2e8f0;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;gap:8px;padding:8px}' +
  'h1{font-size:17px;margin:4px}#hud{font-size:13px;color:#94a3b8}' +
  'button{padding:9px 12px;font-size:15px;background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:8px;cursor:pointer}' +
  'button:active{background:#334155}';

const TAIL = '</body></html>';

/* ————————————————— M1. FŐMENÜ (BEÁLLÍTÁSOKKAL) —————————————————
 * Kész játék-főmenü: animált csillag-háttér, címadó, menü (indítás,
 * beállítások, súgó, névjegy, kilépés), teljes beállítási panel
 * (hangerő + hangteszt, némítás, zene, nehézség, grafika, képernyőrázás,
 * nyelv, irányítás) — minden localStorage-ban mentve. Billentyűs navigáció. */
const FOMENU =
  HEAD +
  'html,body{height:100%}' +
  'body{margin:0;background:#070b18;color:#e2e8f0;font-family:system-ui,sans-serif;overflow:hidden}' +
  '#bg{position:fixed;inset:0;z-index:0}' +
  '#wrap{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:1;gap:6px;padding:16px}' +
  '#title{font-size:44px;font-weight:800;letter-spacing:6px;margin:0 0 2px;color:#fff;text-shadow:0 0 18px #6d8cff,0 0 46px #6d8cff55;animation:pulse 2.4s ease-in-out infinite}' +
  '@keyframes pulse{0%,100%{text-shadow:0 0 14px #6d8cff,0 0 40px #6d8cff44}50%{text-shadow:0 0 26px #a3e635,0 0 60px #a3e63555}}' +
  '#sub{font-size:13px;color:#94a3b8;margin-bottom:14px}' +
  '.mitem{width:300px;text-align:left;padding:12px 16px;font-size:16px;background:#0f172acc;border:1px solid #334155;border-radius:10px;color:#e2e8f0;cursor:pointer;transition:transform .08s,background .08s}' +
  '.mitem:hover,.mitem.nav{background:#1d4ed866;border-color:#6d8cff;transform:translateX(6px)}' +
  '.mitem small{color:#94a3b8;font-size:11.5px;display:block;margin-top:2px}' +
  '#foot{position:fixed;bottom:8px;left:0;right:0;text-align:center;font-size:11.5px;color:#475569;z-index:1}' +
  '.modal{position:fixed;inset:0;background:#000000c9;display:none;align-items:center;justify-content:center;z-index:5}' +
  '.mbox{background:#0f172a;border:1px solid #475569;border-radius:14px;padding:18px;width:min(480px,94vw);max-height:86vh;overflow-y:auto}' +
  '.mbox h2{margin:0 0 12px;font-size:19px;color:#a3e635}' +
  '.row2{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px dashed #1e293b;font-size:14.5px}' +
  '.row2 label{flex:1}' +
  '.row2 input[type=range]{width:170px}' +
  '.seg{display:flex;gap:4px}' +
  '.seg button{font-size:12px;padding:6px 9px;border-radius:7px}' +
  '.seg button.on{background:#16a34a;border-color:#22c55e;color:#052e16;font-weight:700}' +
  '.tog{min-width:84px;text-align:center}' +
  '#msg{position:fixed;top:10px;left:0;right:0;text-align:center;font-size:13px;color:#a3e635;z-index:6;pointer-events:none;opacity:0;transition:opacity .25s}' +
  '#game{position:fixed;inset:0;z-index:3;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#070b18e6}' +
  '#game.shake{animation:shk .5s}' +
  '@keyframes shk{0%,100%{transform:none}20%{transform:translate(7px,-4px)}40%{transform:translate(-6px,5px)}60%{transform:translate(4px,-3px)}80%{transform:translate(-3px,2px)}}' +
  '#gbar{width:min(420px,80vw);height:14px;border:1px solid #475569;border-radius:8px;overflow:hidden;background:#0f172a}' +
  '#gfill{height:100%;width:0%;background:linear-gradient(90deg,#6d8cff,#a3e635)}' +
  '.help p{margin:7px 0;font-size:13.5px;line-height:1.5;color:#cbd5e1}' +
  'kbd{background:#1e293b;border:1px solid #475569;border-radius:4px;padding:1px 6px;font-size:12px}' +
  '</style></head><body>\n' +
  '<canvas id="bg"></canvas>\n' +
  '<div id="wrap">' +
  '<h1 id="title">JÁTÉK CÍME</h1>\n' +
  '<div id="sub">— Főmenü sablon · írd át a saját játékod címére —</div>\n' +
  "<button class='mitem' id='mi0' onclick='startGame()'>▶ <span data-l='start'>Játék indítása</span></button>\n" +
  "<button class='mitem' id='mi1' onclick='openM(\"settings\")'>⚙️ <span data-l='set'>Beállítások</span></button>\n" +
  "<button class='mitem' id='mi2' onclick='openM(\"help\")'>❓ <span data-l='help'>Súgó</span></button>\n" +
  "<button class='mitem' id='mi3' onclick='openM(\"about\")'>ℹ️ <span data-l='about'>Névjegy</span></button>\n" +
  "<button class='mitem' id='mi4' onclick='quitGame()'>✕ <span data-l='quit'>Kilépés</span></button>\n" +
  '</div>\n' +
  '<div id="foot">↑↓ + Enter: navigáció · Esc: bezárás · a beállítások ebben a böngészőben mentődnek</div>\n' +
  "<div class='modal' id='m-settings'><div class='mbox'>" +
  "<h2 data-l='settings'>Beállítások</h2>\n" +
  "<div class='row2'><label data-l='vol'>Hangerő</label><input id='volR' type='range' min='0' max='100' value='70' oninput='setVol(this.value)'><b id='volV'>70</b><button onclick='beep()'>🎵 teszt</button></div>\n" +
  "<div class='row2'><label data-l='mute'>Némítás</label><button class='tog' id='tMute' onclick='tog(\"mute\",this)'>✓ Be</button></div>\n" +
  "<div class='row2'><label data-l='music'>Zene</label><button class='tog' id='tMusic' onclick='tog(\"music\",this)'>✓ Be</button></div>\n" +
  "<div class='row2'><label data-l='diff'>Nehézség</label><div class='seg' id='sgDiff'><button data-v='konnyu' data-l='easy'>Könnyű</button><button data-v='kozepes' data-l='mid'>Közepes</button><button data-v='nehez' data-l='hard'>Nehéz</button></div></div>\n" +
  "<div class='row2'><label data-l='gfx'>Grafika</label><div class='seg' id='sgGfx'><button data-v='alacsony' data-l='low'>Alacsony</button><button data-v='magas' data-l='high'>Magas</button></div></div>\n" +
  "<div class='row2'><label data-l='shake'>Képernyőrázás</label><button class='tog' id='tShake' onclick='tog(\"shake\",this)'>✓ Be</button></div>\n" +
  "<div class='row2'><label data-l='lang'>Nyelv</label><div class='seg' id='sgLang'><button data-v='hu'>Magyar</button><button data-v='en'>English</button></div></div>\n" +
  "<div class='row2'><label data-l='ctrl'>Irányítás</label><div class='seg' id='sgCtrl'><button data-v='nyilak'>Nyilak</button><button data-v='wasd'>WASD</button></div></div>\n" +
  "<div style='display:flex;gap:8px;margin-top:14px'><button onclick='resetSet()'>↺ <span data-l='reset'>Alapértékek visszaállítása</span></button><button onclick='closeM()'>✕ <span data-l='close'>Bezárás</span></button></div>\n" +
  '</div></div>\n' +
  "<div class='modal' id='m-help'><div class='mbox help'><h2>Súgó</h2>\n" +
  "<p><kbd>↑</kbd><kbd>↓</kbd> + <kbd>Enter</kbd> — menü-navigáció, <kbd>Esc</kbd> — bezárás.</p>\n" +
  "<p>A játék irányítása a Beállításokban állítható: <b>Nyilak</b> vagy <b>WASD</b>.</p>\n" +
  "<p>A beállítások (hangerő, nehézség, grafika…) automatikusan elmentődnek — a következő indításkor visszatöltődnek.</p>\n" +
  "<p>Ez a fájl a te játékod főmenüje: a „Játék indítása” gomb helyére érkezik majd a saját pályaindító kódod.</p>\n" +
  "<button onclick='closeM()'>✕ Bezárás</button></div></div>\n" +
  "<div class='modal' id='m-about'><div class='mbox'><h2>Névjegy</h2>\n" +
  "<p style='font-size:14px;line-height:1.6'>Játékcím sablon — v1.0<br>Készült a Kódstúdióban.<br>Háttér: rajzolt csillagtér, WebAudió menü-hangok, localStorage beállítások.</p>\n" +
  "<button onclick='closeM()'>✕ Bezárás</button></div></div>\n" +
  "<div id='msg'></div>\n" +
  "<div id='game'><h1 id='gtitle' style='font-size:26px;color:#a3e635'>ITT INDULNA A JÁTÉKOD</h1>\n" +
  "<div style='font-size:13.5px;color:#94a3b8'>Cseréld le ezt a részt a saját játékod indítására — pl. <code>initGame(SET)</code>, ahol <code>SET</code> a beállításokat tartalmazza.</div>\n" +
  "<div id='gbar'><div id='gfill'></div></div>\n" +
  "<button onclick='backMenu()'>◀ Vissza a menübe</button></div>\n" +
  '<script>\n' +
  '/* fomenu v1 — főmenü beállításokkal, localStorage mentéssel */\n' +
  'var DEF={vol:70,mute:false,music:true,diff:"kozepes",gfx:"magas",shake:true,lang:"hu",ctrl:"nyilak"};\n' +
  'var SET=JSON.parse(JSON.stringify(DEF));\n' +
  'try{var s0=localStorage.getItem("fomenu-set");if(s0){var ps=JSON.parse(s0);for(var kk in ps)if(kk in DEF)SET[kk]=ps[kk]}}catch(e){}\n' +
  'function save(){try{localStorage.setItem("fomenu-set",JSON.stringify(SET))}catch(e){}}\n' +
  'var L={hu:{start:"Játék indítása",set:"Beállítások",help:"Súgó",about:"Névjegy",quit:"Kilépés",settings:"Beállítások",vol:"Hangerő",mute:"Némítás",music:"Zene",diff:"Nehézség",easy:"Könnyű",mid:"Közepes",hard:"Nehéz",gfx:"Grafika",low:"Alacsony",high:"Magas",shake:"Képernyőrázás",lang:"Nyelv",ctrl:"Irányítás",reset:"Alapértékek visszaállítása",close:"Bezárás",saved:"Beállítás elmentve ✓"},\n' +
  'en:{start:"Start game",set:"Settings",help:"Help",about:"About",quit:"Quit",settings:"Settings",vol:"Volume",mute:"Mute",music:"Music",diff:"Difficulty",easy:"Easy",mid:"Normal",hard:"Hard",gfx:"Graphics",low:"Low",high:"High",shake:"Screen shake",lang:"Language",ctrl:"Controls",reset:"Reset to defaults",close:"Close",saved:"Setting saved ✓"}};\n' +
  'function T(k){return (L[SET.lang]&&L[SET.lang][k])||L.hu[k]||k}\n' +
  'function applyLang(){document.querySelectorAll("[data-l]").forEach(function(el){el.textContent=T(el.getAttribute("data-l"))})}\n' +
  'var msgT=null;\n' +
  'function msg(t){var el=document.getElementById("msg");el.textContent=t;el.style.opacity=1;if(msgT)clearTimeout(msgT);msgT=setTimeout(function(){el.style.opacity=0},1600)}\n' +
  '// ——— hang: WebAudió, a beállított hangerőn ———\n' +
  'var actx=null;\n' +
  'function ac(){if(!actx)try{actx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}return actx}\n' +
  'function tone(f,dur,g0){if(SET.mute)return;var a=ac();if(!a)return;if(a.state==="suspended")a.resume();\n' +
  'try{var o=a.createOscillator(),g=a.createGain();o.type="square";o.frequency.value=f;\n' +
  'g.gain.setValueAtTime((g0||0.12)*SET.vol/100,a.currentTime);g.gain.exponentialRampToValueAtTime(0.001,a.currentTime+dur);\n' +
  'o.connect(g).connect(a.destination);o.start();o.stop(a.currentTime+dur)}catch(e){}}\n' +
  'function beep(){if(SET.mute){msg("A némítás be van kapcsolva");return}tone(523,0.18,0.2);setTimeout(function(){tone(784,0.22,0.2)},160)}\n' +
  '// ——— beállítás-vezérlők ———\n' +
  'function setVol(v){SET.vol=+v;document.getElementById("volV").textContent=v;save();msg(T("saved"))}\n' +
  'function tog(key,el){SET[key]=!SET[key];paintTog(key);save();msg(T("saved"));if(key==="music"&&SET.music)tone(660,0.12,0.14)}\n' +
  'function paintTog(key){var el=document.getElementById({mute:"tMute",music:"tMusic",shake:"tShake"}[key]);if(el)el.textContent=SET[key]?"✓ Be":"✗ Ki"}\n' +
  'function paintSeg(id,key){document.querySelectorAll("#"+id+" button").forEach(function(b){b.classList.toggle("on",b.getAttribute("data-v")===SET[key])})}\n' +
  "['sgDiff:diff','sgGfx:gfx','sgLang:lang','sgCtrl:ctrl'].forEach(function(pair){var id=pair.split(':')[0],key=pair.split(':')[1];\n" +
  'document.getElementById(id).addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;SET[key]=b.getAttribute("data-v");paintSeg(id,key);save();applyLang();msg(T("saved"));tone(440,0.08,0.1)})});\n' +
  'function resetSet(){SET=JSON.parse(JSON.stringify(DEF));save();paintAll();applyLang();msg("Alapértékek visszaállítva ✓")}\n' +
  'function paintAll(){document.getElementById("volR").value=SET.vol;document.getElementById("volV").textContent=SET.vol;\n' +
  "['mute','music','shake'].forEach(paintTog);paintSeg('sgDiff','diff');paintSeg('sgGfx','gfx');paintSeg('sgLang','lang');paintSeg('sgCtrl','ctrl')}\n" +
  '// ——— modálok + menü ———\n' +
  'function openM(id){document.getElementById("m-"+id).style.display="flex";tone(500,0.08,0.1)}\n' +
  'function closeM(){document.querySelectorAll(".modal").forEach(function(m){m.style.display="none"})}\n' +
  'function quitGame(){if(confirm("Biztosan kilépsz? A böngészőfül bezárható.")){msg("Kilépés — innen a window.close() vagy átirányítás jöhet");tone(220,0.25,0.16)}}\n' +
  'var navI=0;\n' +
  'function paintNav(){document.querySelectorAll(".mitem").forEach(function(b,i){b.classList.toggle("nav",i===navI)})}\n' +
  'function startGame(){var g=document.getElementById("game");g.style.display="flex";closeM();\n' +
  'if(SET.shake){g.classList.remove("shake");void g.offsetWidth;g.classList.add("shake")}\n' +
  'tone(660,0.1,0.14);setTimeout(function(){tone(880,0.14,0.14)},120);\n' +
  'var f=document.getElementById("gfill"),p=0;var iv=setInterval(function(){p=Math.min(100,p+7+Math.random()*9);f.style.width=p+"%";\n' +
  'if(p>=100){clearInterval(iv)}},80);\n' +
  'msg("Játék indul — grafika: "+SET.gfx+", nehézség: "+T(SET.diff==="konnyu"?"easy":SET.diff==="nehez"?"hard":"mid"))}\n' +
  'function backMenu(){var g=document.getElementById("game");g.style.display="none";document.getElementById("gfill").style.width="0%"}\n' +
  "addEventListener('keydown',function(e){\n" +
  "var anyOpen=[].some.call(document.querySelectorAll('.modal'),function(m){return m.style.display==='flex'});\n" +
  "if(e.key==='Escape'){closeM();if(document.getElementById('game').style.display==='flex')backMenu();return}\n" +
  "if(anyOpen)return;\n" +
  "if(document.getElementById('game').style.display==='flex')return;\n" +
  "if(e.key==='ArrowDown'){navI=(navI+1)%5;paintNav();tone(380,0.05,0.07);e.preventDefault()}\n" +
  "if(e.key==='ArrowUp'){navI=(navI+4)%5;paintNav();tone(340,0.05,0.07);e.preventDefault()}\n" +
  "if(e.key==='Enter'){var b=document.querySelectorAll('.mitem')[navI];if(b)b.click()}});\n" +
  '// ——— csillagtér-háttér (a grafika-beállítás sűrűséget vált) ———\n' +
  'var B=document.getElementById("bg"),bx=B.getContext("2d"),stars=[];\n' +
  'function sizeBg(){B.width=innerWidth;B.height=innerHeight}\n' +
  'sizeBg();addEventListener("resize",sizeBg);\n' +
  'function seedStars(){stars=[];var n=SET.gfx==="magas"?150:55;\n' +
  'for(var i=0;i<n;i++)stars.push({x:Math.random()*B.width,y:Math.random()*B.height,r:Math.random()*1.7+0.4,z:Math.random()*0.8+0.2,tw:Math.random()*7})}\n' +
  'var bf=0;\n' +
  'function bgLoop(){bf++;\n' +
  'var gr=bx.createLinearGradient(0,0,0,B.height);gr.addColorStop(0,"#0a1030");gr.addColorStop(0.55,"#0b1020");gr.addColorStop(1,"#141034");\n' +
  'bx.fillStyle=gr;bx.fillRect(0,0,B.width,B.height);\n' +
  'bx.fillStyle="#1e2a5e";bx.beginPath();bx.arc(B.width*0.82,B.height*0.16,110,0,7);bx.fill();\n' +
  'bx.fillStyle="#25327a";bx.beginPath();bx.arc(B.width*0.82-34,B.height*0.16-20,110,0,7);bx.fill();\n' +
  'stars.forEach(function(s){var tw2=0.45+0.55*Math.abs(Math.sin(bf/40+s.tw));\n' +
  'bx.globalAlpha=tw2*0.9;bx.fillStyle="#cdd6ff";bx.fillRect(s.x,s.y,s.r,s.r);\n' +
  's.y+=s.z*0.35;if(s.y>B.height){s.y=-2;s.x=Math.random()*B.width}});\n' +
  'bx.globalAlpha=1;\n' +
  '// koronggalaxis-arcát egész (lenti átlátszó fénysáv)\n' +
  'bx.fillStyle="rgba(109,140,255,0.07)";bx.fillRect(0,B.height*0.62,B.width,2);\n' +
  'bx.fillStyle="rgba(109,140,255,0.04)";bx.fillRect(0,B.height*0.66,B.width,1);\n' +
  'requestAnimationFrame(bgLoop)}\n' +
  'var oldGfx=SET.gfx;\n' +
  'setInterval(function(){if(SET.gfx!==oldGfx){oldGfx=SET.gfx;seedStars()}},400);\n' +
  'seedStars();paintAll();applyLang();paintNav();bgLoop();\n' +
  '<\/script>' + TAIL;

/* ————————————————— M2. TÖLTŐKÉPEK CSOMAG —————————————————
 * Öt animált töltőkép a stúdió demóihoz illő rajzolt grafikákkal:
 * aszteroida-lövő, autós verseny, pacman, flappy csirke, kígyó.
 * Valósághű, egyenetlen előrehaladás, forgó tippek, KÉSZ jelzés. */
const TOLTOKEP =
  HEAD +
  'body{margin:0;background:#0b1020;color:#e2e8f0;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;gap:8px;padding:8px}' +
  'h1{font-size:17px;margin:4px}' +
  '#c{border:2px solid #334155;border-radius:10px;max-width:96vw;height:auto;cursor:pointer}' +
  '#th{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}' +
  '#th button{font-size:14px;padding:7px 10px;border-radius:8px}' +
  '#th button.on{background:#1d4ed8;border-color:#6d8cff;color:#fff;font-weight:700}' +
  '#note{font-size:12px;color:#64748b;text-align:center;max-width:660px}' +
  '</style></head><body>\n<h1>⏳ Töltőképek csomag</h1>\n' +
  '<div id="th">' +
  "<button data-t='asztro' class='on'>☄️ Aszteroida</button>" +
  "<button data-t='auto'>🏎️ Verseny</button>" +
  "<button data-t='pac'>👻 Pacman</button>" +
  "<button data-t='flappy'>🐤 Flappy</button>" +
  "<button data-t='kigyo'>🐍 Kígyó</button></div>\n" +
  '<canvas id="c" width="640" height="360"></canvas>\n' +
  '<div id="note">Öt kész töltőkép a játékaidhoz: egyenetlen, valósághű betöltés, forgó tippek, KÉSZ jelzés. Kattints a képre az újrakezdéshez — a sablonban a <b>drawTolto()</b> hívását építsd be a játék elejére.</div>\n' +
  '<script>\n' +
  '/* toltokep v1 — 5 téma: asztro / auto / pac / flappy / kigyo */\n' +
  "var C=document.getElementById('c'),x=C.getContext('2d');\n" +
  'var theme="asztro",cur=0,tgt=0,t0=performance.now(),frame=0,tipI=0,tipT=0,done=false;\n' +
  'var TIPS={asztro:["Tipp: szóközzel vagy a 🔥 Lő gombbal lősz!","Tipp: a nagy kő kettéhasad!","Tipp: 3 életed van — vigyázz az ütközéssel!"],\n' +
  'auto:["Tipp: kanyarban fékezz, különben kicsúszol!","Tipp: fűben maximum 85 km/h!","Tipp: előzéshez válts sávot!"],\n' +
  'pac:["Tipp: pillecukor után te üldözöl!","Tipp: az alagút átvisz a túloldalra!","Tipp: pötty 10 pont, szellem 200+!"],\n' +
  'flappy:["Tipp: ritmikusan kopogtass!","Tipp: a rés 130 pixel magas.","Tipp: minden cső 1 pont!"],\n' +
  'kigyo:["Tipp: a fal és a farok is végzetes!","Tipp: minden alma után gyorsulsz!","Tipp: a rekordod mentődik!"]};\n' +
  'var NAMES={asztro:"ASZTEROIDA-MISSZIÓ",auto:"ORSZÁGÚTI FUTAM",pac:"LABIRINTUS-ÉJSZAKA",flappy:"REPÜLŐTÉR — CSÖVEK",kigyo:"KÍGYÓ-FUTTATÁS"};\n' +
  'var STARS=[];for(var i=0;i<70;i++)STARS.push({x:Math.random()*640,y:Math.random()*300,r:Math.random()*1.6+0.4,tw:Math.random()*7});\n' +
  'function startLoad(){cur=0;tgt=0;t0=performance.now();tipI=0;tipT=0;done=false}\n' +
  'function setTheme(t){theme=t;startLoad();document.querySelectorAll("#th button").forEach(function(b){b.classList.toggle("on",b.getAttribute("data-t")===t)})}\n' +
  'document.querySelectorAll("#th button").forEach(function(b){b.addEventListener("click",function(){setTheme(b.getAttribute("data-t"))})});\n' +
  'C.addEventListener("click",function(){if(done)setTheme(theme);else tgt=Math.min(100,tgt+18)});\n' +
  'function bar(cx2,cy2,w2){\n' +
  "x.fillStyle='rgba(2,6,23,0.75)';x.fillRect(cx2,cy2,w2,22);\n" +
  "x.strokeStyle='#475569';x.strokeRect(cx2+0.5,cy2+0.5,w2-1,21);\n" +
  'var g=x.createLinearGradient(cx2,0,cx2+w2,0);g.addColorStop(0,"#6d8cff");g.addColorStop(1,"#a3e635");\n' +
  'x.fillStyle=g;x.fillRect(cx2+3,cy2+3,(w2-6)*cur/100,16);\n' +
  "x.fillStyle='#e2e8f0';x.font='bold 13px system-ui';x.textAlign='center';x.fillText(Math.floor(cur)+'%',cx2+w2/2,cy2+15.5);\n" +
  "x.font='12.5px system-ui';x.fillStyle='#94a3b8';x.fillText('Betöltés… (pálya, grafikák, hangok)',cx2+w2/2,cy2+34);\n" +
  'var tips=TIPS[theme];\n' +
  "x.fillStyle='#fbbf24';x.fillText(tips[tipI%tips.length],cx2+w2/2,cy2+50);x.textAlign='left'}\n" +
  'function doneOverlay(){\n' +
  'x.fillStyle="rgba(2,6,23,0.66)";x.fillRect(0,0,640,360);\n' +
  'x.textAlign="center";x.fillStyle="#a3e635";x.font="bold 34px system-ui";x.fillText("KÉSZ!",320,168);\n' +
  "x.fillStyle='#e2e8f0';x.font='15px system-ui';x.fillText('A játék elindulna — kattints az újrakezdéshez',320,196);x.textAlign='left'}\n" +
  'function drawStars(){STARS.forEach(function(s){x.globalAlpha=0.4+0.6*Math.abs(Math.sin(frame/40+s.tw));x.fillStyle="#cdd6ff";x.fillRect(s.x,s.y,s.r,s.r)});x.globalAlpha=1}\n' +
  'function drawRocket(tx,ty,s){\n' +
  "x.fillStyle='#e2e8f0';x.beginPath();x.moveTo(tx,ty-s*0.5);x.quadraticCurveTo(tx+s*0.32,ty-s*0.18,tx+s*0.28,ty+s*0.3);x.lineTo(tx-s*0.28,ty+s*0.3);x.quadraticCurveTo(tx-s*0.32,ty-s*0.18,tx,ty-s*0.5);x.fill();\n" +
  "x.fillStyle='#38bdf8';x.beginPath();x.arc(tx,ty-s*0.12,s*0.11,0,7);x.fill();\n" +
  "x.fillStyle='#ef4444';x.beginPath();x.moveTo(tx-s*0.28,ty+s*0.1);x.lineTo(tx-s*0.5,ty+s*0.42);x.lineTo(tx-s*0.2,ty+s*0.3);x.fill();x.beginPath();x.moveTo(tx+s*0.28,ty+s*0.1);x.lineTo(tx+s*0.5,ty+s*0.42);x.lineTo(tx+s*0.2,ty+s*0.3);x.fill();\n" +
  'var fl=Math.sin(frame/2.6)*s*0.14+s*0.3;\n' +
  "x.fillStyle='#f97316';x.beginPath();x.moveTo(tx-s*0.13,ty+s*0.3);x.lineTo(tx,ty+s*0.3+fl);x.lineTo(tx+s*0.13,ty+s*0.3);x.fill();\n" +
  "x.fillStyle='#fbbf24';x.beginPath();x.moveTo(tx-s*0.07,ty+s*0.3);x.lineTo(tx,ty+s*0.3+fl*0.6);x.lineTo(tx+s*0.07,ty+s*0.3);x.fill()}\n" +
  'function drawAstro(t){\n' +
  "var g=x.createLinearGradient(0,0,0,360);g.addColorStop(0,'#050510');g.addColorStop(1,'#0e1440');x.fillStyle=g;x.fillRect(0,0,640,360);\n" +
  'drawStars();\n' +
  "x.fillStyle='#7c3aed';x.beginPath();x.arc(560,80,54,0,7);x.fill();x.fillStyle='#8b5cf6';x.beginPath();x.arc(540,66,54,0,7);x.fill();\n" +
  'var t2=t*40%760-60;\n' +
  "x.fillStyle='#8a7f70';x.beginPath();x.arc(t2,120,16,0,7);x.fill();x.strokeStyle='#57534e';x.stroke();\n" +
  'drawRocket(150+((t*26)%420),150+Math.sin(t/1.4)*14,36);\n' +
  'bar(120,278,400)}\n' +
  'function drawCarL(cx2,cy2,s,col){\n' +
  "x.fillStyle='rgba(0,0,0,0.4)';x.beginPath();x.ellipse(cx2,cy2+s*0.22,s*0.62,s*0.1,0,0,7);x.fill();\n" +
  "x.fillStyle='#111827';x.fillRect(cx2-s*0.4,cy2+s*0.05,s*0.16,s*0.24);x.fillRect(cx2+s*0.24,cy2+s*0.05,s*0.16,s*0.24);\n" +
  "x.fillStyle=col;x.beginPath();x.moveTo(cx2-s*0.36,cy2-s*0.08);x.lineTo(cx2-s*0.26,cy2-s*0.4);x.lineTo(cx2+s*0.26,cy2-s*0.4);x.lineTo(cx2+s*0.36,cy2-s*0.08);x.lineTo(cx2+s*0.3,cy2+s*0.14);x.lineTo(cx2-s*0.3,cy2+s*0.14);x.closePath();x.fill();\n" +
  "x.fillStyle='rgba(255,255,255,0.55)';x.fillRect(cx2-s*0.2,cy2-s*0.36,s*0.4,s*0.14);\n" +
  "x.fillStyle='#fca5a5';x.fillRect(cx2-s*0.32,cy2-s*0.04,s*0.1,s*0.05);x.fillRect(cx2+s*0.22,cy2-s*0.04,s*0.1,s*0.05)}\n" +
  'function drawAuto(t){\n' +
  "var g=x.createLinearGradient(0,0,0,220);g.addColorStop(0,'#1e3a8a');g.addColorStop(0.7,'#7c3aed');g.addColorStop(1,'#f59e0b');x.fillStyle=g;x.fillRect(0,0,640,220);\n" +
  "x.fillStyle='rgba(255,255,255,0.85)';x.beginPath();x.arc(520,66,24,0,7);x.fill();\n" +
  "x.fillStyle='#14532d';x.fillRect(0,220,640,140);\n" +
  "x.fillStyle='#334155';x.beginPath();x.moveTo(300,220);x.lineTo(330,220);x.lineTo(400,360);x.lineTo(240,360);x.fill();\n" +
  "x.fillStyle='#94a3b8';for(var i=0;i<9;i++){var ph=((t*130)%90)/90;var yy=222+Math.pow((i+ph)/9,2.2)*136;var ww=1.6+((i+ph)/9)*6;var off=Math.sin((i+ph)*0.9)*22*(i/9);\n" +
  'x.fillRect(320+off-ww/2,yy,ww,6+ww*1.6)}\n' +
  'drawCarL(320,318+Math.sin(t*9)*1.6,52,"#22d3ee");\n' +
  'bar(120,296,400)}\n' +
  'function drawPac(t){\n' +
  "x.fillStyle='#05060f';x.fillRect(0,0,640,360);\n" +
  "x.fillStyle='#1a34c4';for(var wx=0;wx<640;wx+=34){x.fillRect(wx,26,22,20);x.fillRect(wx,314,22,20)}\n" +
  "x.fillStyle='#ffd7a8';for(var dx2=0;dx2<640;dx2+=34)x.fillRect(dx2+6,180,5,5);\n" +
  'var px2=(t*95)%760-60;\n' +
  "x.fillStyle='#ffe600';x.beginPath();x.moveTo(px2,185);var mo=0.3+0.22*Math.abs(Math.sin(frame/4));x.arc(px2,185,15,mo,-mo+Math.PI*2);x.closePath();x.fill();\n" +
  'var gx2=px2-52;\n' +
  "x.fillStyle='#ff3b30';x.beginPath();x.arc(gx2,185,13,Math.PI,0);x.lineTo(gx2+13,197);x.lineTo(gx2+8.6,192);x.lineTo(gx2+4.3,197);x.lineTo(gx2,192);x.lineTo(gx2-4.3,197);x.lineTo(gx2-8.6,192);x.lineTo(gx2-13,197);x.closePath();x.fill();\n" +
  "x.fillStyle='#fff';x.beginPath();x.arc(gx2+3.5,180,3,0,7);x.arc(gx2-3.5,180,3,0,7);x.fill();\n" +
  "x.fillStyle='#111827';x.beginPath();x.arc(gx2+4.6,180,1.6,0,7);x.arc(gx2-2.4,180,1.6,0,7);x.fill();\n" +
  'bar(120,252,400)}\n' +
  'function drawChicken(cx2,cy2,s){\n' +
  'var wing=Math.sin(frame/5)*0.4+0.15;\n' +
  "x.fillStyle='#facc15';x.beginPath();x.arc(cx2,cy2,s*0.3,0,7);x.fill();\n" +
  "x.fillStyle='#eab308';x.beginPath();x.ellipse(cx2-s*0.11,cy2+s*0.1+wing*s*0.1,s*0.2,s*0.11,wing,0,7);x.fill();\n" +
  "x.fillStyle='#fff';x.beginPath();x.arc(cx2+s*0.13,cy2-s*0.11,s*0.1,0,7);x.fill();\n" +
  "x.fillStyle='#111827';x.beginPath();x.arc(cx2+s*0.16,cy2-s*0.11,s*0.045,0,7);x.fill();\n" +
  "x.fillStyle='#f97316';x.beginPath();x.moveTo(cx2+s*0.24,cy2-s*0.07);x.lineTo(cx2+s*0.47,cy2+s*0.02);x.lineTo(cx2+s*0.24,cy2+s*0.11);x.closePath();x.fill()}\n" +
  'function drawFlappy(t){\n' +
  "var g=x.createLinearGradient(0,0,0,360);g.addColorStop(0,'#123049');g.addColorStop(1,'#0c1a2e');x.fillStyle=g;x.fillRect(0,0,640,360);\n" +
  "x.fillStyle='rgba(255,255,255,0.75)';for(var cl=0;cl<3;cl++){var cx2=((cl*260-t*22)%760+760)%760-60;var cy2=54+cl*26;\n" +
  'x.beginPath();x.arc(cx2,cy2,17,0,7);x.arc(cx2+19,cy2-9,13,0,7);x.arc(cx2+38,cy2,15,0,7);x.arc(cx2+19,cy2+8,14,0,7);x.fill()}\n' +
  'var off=(t*90)%300;\n' +
  "x.fillStyle='#16a34a';x.fillRect(150-off,0,52,120);x.fillRect(150-off,250,52,110);x.fillRect(430-off,0,52,60);x.fillRect(430-off,190,52,170);\n" +
  "x.fillStyle='#334155';x.fillRect(0,330,640,30);\n" +
  'drawChicken(90,160+Math.sin(t*4.2)*14,46);\n' +
  'bar(120,280,400)}\n' +
  'function drawKigyo(t){\n' +
  "x.fillStyle='#0f172a';x.fillRect(0,0,640,360);\n" +
  "x.strokeStyle='rgba(51,65,85,0.4)';x.lineWidth=1;\n" +
  'for(var gx3=0;gx3<=640;gx3+=32){x.beginPath();x.moveTo(gx3,0);x.lineTo(gx3,360);x.stroke()}\n' +
  'for(var gy3=0;gy3<=360;gy3+=32){x.beginPath();x.moveTo(0,gy3);x.lineTo(640,gy3);x.stroke()}\n' +
  'var segs=[];for(var i=0;i<14;i++){var tt=t-i*0.09;segs.push({x:120+((tt*85)%620)-40,y:180+Math.sin(tt*2.2)*46})}\n' +
  'for(var j=segs.length-1;j>0;j--){x.fillStyle=j%2?"#22c55e":"#16a34a";x.beginPath();x.arc(segs[j].x,segs[j].y,11-j*0.35,0,7);x.fill()}\n' +
  'var hd=segs[0];\n' +
  "x.fillStyle='#4ade80';x.beginPath();x.arc(hd.x,hd.y,13,0,7);x.fill();\n" +
  "x.fillStyle='#fff';x.fillRect(hd.x+3,hd.y-7,4,4);x.fillRect(hd.x+9,hd.y-7,4,4);\n" +
  "x.fillStyle='#111827';x.fillRect(hd.x+4,hd.y-6,2,2);x.fillRect(hd.x+10,hd.y-6,2,2);\n" +
  "x.fillStyle='#ef4444';x.beginPath();x.arc(hd.x+34,hd.y-2,9,0,7);x.fill();x.fillStyle='#16a34a';x.fillRect(hd.x+33,hd.y-13,2,6);\n" +
  'bar(120,290,400)}\n' +
  'var DRAW={asztro:drawAstro,auto:drawAuto,pac:drawPac,flappy:drawFlappy,kigyo:drawKigyo};\n' +
  'function loop(){\n' +
  'frame++;var dt=(performance.now()-t0)/1000;t0=performance.now();\n' +
  'if(!done){\n' +
  'if(cur<tgt)cur=Math.min(tgt,cur+dt*46);\n' +
  'if(Math.random()<0.024)tgt=Math.min(100,tgt+3+Math.random()*14);\n' +
  'tipT+=dt;if(tipT>2.4){tipT=0;tipI++}\n' +
  'if(cur>=100&&tgt>=100){done=true}}\n' +
  'DRAW[theme](performance.now()/1000);\n' +
  'if(done)doneOverlay();\n' +
  "x.fillStyle='#e2e8f0';x.font='bold 17px system-ui';x.textAlign='center';x.fillText(NAMES[theme],320,34);x.textAlign='left';\n" +
  'requestAnimationFrame(loop)}\n' +
  'startLoad();loop();\n' +
  '<\/script>' + TAIL;

/* ————————————————— Sablon-gyűjtemény (5. csomag) ————————————————— */

export const GAME_TEMPLATES_5: GameTemplate[] = [
  { id: 'fomenu', name: 'Főmenü (beállításokkal)', emoji: '🎛️', desc: 'Kész játék-főmenü: animált csillagháttér, indítás, SÚGÓ, névjegy, és teljes beállítási panel — hangerő + hangteszt, némítás, zene, nehézség, grafika-fokozat, képernyőrázás, nyelv, irányítás — localStorage mentéssel, billentyű-navigációval.', kind: 'jatek', lang: 'html', code: FOMENU },
  { id: 'toltokep', name: 'Töltőképek csomag', emoji: '⏳', desc: '5 animált töltőkép a stúdió demóihoz illő rajzolt grafikákkal (aszteroida-rakéta, autós út, pacman-üldözés, flappy csirke, kígyó) — valósághű egyenetlen betöltés, forgó tippek, KÉSZ jelzés.', kind: 'jatek', lang: 'html', code: TOLTOKEP },
];
