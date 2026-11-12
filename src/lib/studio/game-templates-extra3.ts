/* Kódstúdió — alkalmazás-sablonok (4. csomag)
 * Android-installálható (PWA) mobil app, WebAudió zeneszerkesztő,
 * videó lejátszó, képnézegető és kétablakos fájlkezelő (Total Commander klón).
 * Mind önálló, futtatható HTML — magyar feliratok, sötét téma. */

import type { GameTemplate } from './game-templates-extra';

const HEAD = '<!doctype html>\n<html lang="hu"><head><meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<style>';

const DARK =
  'body{margin:0;background:#0b1020;color:#e2e8f0;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;gap:8px;padding:8px}' +
  'h1{font-size:17px;margin:4px}#hud{font-size:13px;color:#94a3b8}' +
  'button{padding:9px 12px;font-size:15px;background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:8px;cursor:pointer}' +
  'button:active{background:#334155}';

const TAIL = '</body></html>';

/* ————————————————— A1. ANDROID-APP (PWA) —————————————————
 * Mobil-first bevásárlólista: installálható a kezdőképernyőre
 * (manifest + telepítési útmutató), localStorage-tárolás. */
const ANDROID =
  '<!doctype html>\n<html lang="hu"><head><meta charset="utf-8">\n' +
  '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n' +
  '<meta name="theme-color" content="#16a34a">\n' +
  '<meta name="mobile-web-app-capable" content="yes">\n' +
  '<meta name="apple-mobile-web-app-capable" content="yes">\n' +
  "<link rel='manifest' href='data:application/manifest+json,{%22name%22:%22Bev%C3%A1s%C3%A1rlista%22,%22short_name%22:%22Lista%22,%22start_url%22:%22.%22,%22display%22:%22standalone%22,%22background_color%22:%220b1020%22,%22theme_color%22:%2216a34a%22}'>\n" +
  '<style>body{margin:0;background:#0b1020;color:#e2e8f0;font-family:system-ui,sans-serif;max-width:430px;margin:0 auto;padding:12px;padding-bottom:90px}' +
  'h1{font-size:19px;margin:8px 0 2px}.sub{font-size:12px;color:#94a3b8;margin-bottom:10px}' +
  '.add{display:flex;gap:8px}.add input{flex:1;padding:13px;font-size:16px;background:#1e293b;border:1px solid #475569;border-radius:10px;color:#e2e8f0}' +
  '.add button{padding:13px 16px;font-size:16px;background:#16a34a;color:#052e16;border:0;border-radius:10px;font-weight:700}' +
  '.item{display:flex;align-items:center;gap:10px;background:#1e293b;border:1px solid #334155;border-radius:10px;padding:12px;margin-top:8px;font-size:15px}' +
  '.item.done{opacity:0.5;text-decoration:line-through}' +
  '.item button{padding:8px 10px;background:#7f1d1d;border-color:#b91c1c;color:#fecaca;border-radius:8px;margin-left:auto}' +
  '.chk{width:24px;height:24px;accent-color:#16a34a}' +
  '.hint{margin-top:14px;background:#14532d33;border:1px solid #166534;border-radius:10px;padding:10px;font-size:12.5px;color:#bbf7d0;line-height:1.5}' +
  '#bar{position:fixed;bottom:0;left:0;right:0;max-width:430px;margin:0 auto;background:#111827ee;border-top:1px solid #334155;padding:10px 12px;display:flex;justify-content:space-between;font-size:13px}' +
  '</style></head><body>\n' +
  '<h1>🛒 Bevásárlólista</h1>\n<div class="sub">Telepíthető Android-app példa — az adatok a telefonon maradnak</div>\n' +
  '<div class="add"><input id="inp" placeholder="Mit kell venni?" onkeydown="enterAdd(event)">' +
  "<button onclick='addItem()'>+ Felvesz</button></div>\n" +
  '<div id="list"></div>\n' +
  '<div class="hint"><b>📲 Telepítés Androidra:</b> nyisd meg Chrome-ban → menü (⋮) → „Hozzáadás a kezdőképernyőhöz". Az app ikonként indul, teljes képernyőn — ez a PWA (Progressive Web App) technika, és az így készült app iOS-re is hasonlóan telepíthető.</div>\n' +
  "<div id='bar'><span id='cnt'></span><button onclick='clearDone()' style='font-size:12px;padding:7px 10px'>✓-k é törlése</button></div>\n" +
  '<script>\n' +
  "var items=[];try{items=JSON.parse(localStorage.getItem('pwa-lista')||'[]')}catch(e){items=[]}\n" +
  'function save(){localStorage.setItem("pwa-lista",JSON.stringify(items))}\n' +
  'function addItem(){var inp=document.getElementById("inp");var v=inp.value.trim();if(!v)return;items.push({t:v,done:false});inp.value="";save();render()}\n' +
  'function enterAdd(e){if(e.key==="Enter")addItem()}\n' +
  'function toggle(i){items[i].done=!items[i].done;save();render()}\n' +
  'function del(i){items.splice(i,1);save();render()}\n' +
  'function clearDone(){items=items.filter(function(it){return !it.done});save();render()}\n' +
  'function render(){var el=document.getElementById("list");el.innerHTML="";\n' +
  'items.forEach(function(it,i){var d=document.createElement("div");d.className="item"+(it.done?" done":"");\n' +
  'var c=document.createElement("input");c.type="checkbox";c.className="chk";c.checked=it.done;c.onclick=function(){toggle(i)};\n' +
  'var s=document.createElement("span");s.textContent=it.t;\n' +
  'var b=document.createElement("button");b.textContent="✕";b.onclick=function(){del(i)};\n' +
  'd.appendChild(c);d.appendChild(s);d.appendChild(b);el.appendChild(d)});\n' +
  'document.getElementById("cnt").textContent=items.filter(function(it){return !it.done}).length+" elintézetlen"}\n' +
  'render();\n' +
  '<\/script></body></html>';

/* ————————————————— A2. ZENESZERKESZTŐ —————————————————
 * 16-lépéses szekvenszer 6 sávval (dob + dallam), WebAudió hangok,
 * BPM, véletlen dallam, törlés — minden böngészőben fut. */
const ZENE =
  HEAD + DARK +
  '.grid{display:grid;grid-template-columns:86px repeat(16,26px);gap:3px;font-size:11px}' +
  '.lbl{text-align:right;padding-right:4px;color:#94a3b8}' +
  '.cell{width:24px;height:22px;border-radius:5px;background:#1e293b;border:1px solid #334155;cursor:pointer;padding:0}' +
  '.cell.on{border-color:#a3e635}' +
  '.cell.ph{outline:2px solid #fbbf24}' +
  '#bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center}' +
  '#bar input[type=range]{width:150px}' +
  '</style></head><body>\n<h1>🎹 Zeneszerkesztő</h1>\n' +
  '<div id="hud">Kattints a cellákra — lejátszás: ▶ (szóköz is működik)</div>\n' +
  '<div id="grid" class="grid"></div>\n' +
  "<div id='bar'><button onclick='play()'>▶ Lejátszás</button><button onclick='stopP()'>■ Stop</button>" +
  "<button onclick='rand()'>🎲 Véletlen dallam</button><button onclick='clearAll()'>🗑 Törlés</button>" +
  "<label>BPM <input id='bpm' type='range' min='70' max='200' value='120' oninput='bpmv=+this.value;this.nextElementSibling.textContent=bpmv'> <b>120</b></label>" +
  "<label>Hangerő <input id='vol' type='range' min='0' max='100' value='60' oninput='setVol(+this.value/100)'></label></div>\n" +
  '<script>\n' +
  'var STEPS=16,TRACKS=[["🥁 Láb","kick"],["👏 Kab","snare"],["🎩 Kalap","hat"],["🎸 Basszus","bass"],["🎹 Dallam","lead"],["✨ Csiling","pluck"]];\n' +
  'var pat={},ph=-1,timer=null,bpmv=120,vol=0.6,actx=null;\n' +
  'TRACKS.forEach(function(t){pat[t[1]]=[];for(var i=0;i<STEPS;i++)pat[t[1]][i]=false});\n' +
  'pat.kick[0]=true;pat.kick[4]=true;pat.kick[8]=true;pat.kick[12]=true;\n' +
  'pat.snare[4]=true;pat.snare[12]=true;\n' +
  'pat.hat[2]=true;pat.hat[6]=true;pat.hat[10]=true;pat.hat[14]=true;\n' +
  'pat.bass[0]=true;pat.bass[3]=true;pat.bass[6]=true;pat.bass[8]=true;pat.bass[11]=true;pat.bass[14]=true;\n' +
  'var SCALE=[220,246.9,293.7,329.6,392,440,493.9,587.3];\n' +
  'function ac(){if(!actx)actx=new (window.AudioContext||window.webkitAudioContext)();if(actx.state==="suspended")actx.resume();return actx}\n' +
  'function tone(f,dur,type,g){var a=ac(),o=a.createOscillator(),gn=a.createGain();o.type=type||"square";o.frequency.value=f;\n' +
  'gn.gain.setValueAtTime((g||0.18)*vol,a.currentTime);gn.gain.exponentialRampToValueAtTime(0.001,a.currentTime+dur);\n' +
  'o.connect(gn).connect(a.destination);o.start();o.stop(a.currentTime+dur)}\n' +
  'function noise(dur,g){var a=ac(),len=a.sampleRate*dur,buf=a.createBuffer(1,len,a.sampleRate),d=buf.getChannelData(0);\n' +
  'for(var i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);\n' +
  'var s=a.createBufferSource();s.buffer=buf;var gn=a.createGain();gn.gain.value=g*vol;\n' +
  's.connect(gn).connect(a.destination);s.start()}\n' +
  'function hit(tr,i){if(tr==="kick")tone(110,0.14,"sine",0.5);\n' +
  'else if(tr==="snare")noise(0.12,0.5);\n' +
  'else if(tr==="hat")noise(0.03,0.25);\n' +
  'else if(tr==="bass")tone(SCALE[i%3]/2,0.16,"sawtooth",0.3);\n' +
  'else if(tr==="lead")tone(SCALE[i%SCALE.length],0.14,"square",0.22);\n' +
  'else if(tr==="pluck")tone(SCALE[(i*2)%SCALE.length]*2,0.08,"triangle",0.18)}\n' +
  'function buildGrid(){var g=document.getElementById("grid");g.innerHTML="";\n' +
  'var corner=document.createElement("div");g.appendChild(corner);\n' +
  'for(var i=0;i<STEPS;i++){var hd=document.createElement("div");hd.className="lbl";hd.textContent=(i%4===0?i/4+1:"·");g.appendChild(hd)}\n' +
  'TRACKS.forEach(function(t){var lb=document.createElement("div");lb.className="lbl";lb.textContent=t[0];g.appendChild(lb);\n' +
  'for(var i=0;i<STEPS;i++)(function(tr,idx){var c=document.createElement("button");c.className="cell"+(pat[tr][idx]?" on":"");\n' +
  'c.style.background=pat[tr][idx]?trColor(tr):"#1e293b";\n' +
  'c.onclick=function(){pat[tr][idx]=!pat[tr][idx];c.classList.toggle("on");c.style.background=pat[tr][idx]?trColor(tr):"#1e293b";if(pat[tr][idx])hit(tr,idx)};\n' +
  'c.dataset.tr=tr;c.dataset.i=idx;g.appendChild(c)})(t[1],i)})}\n' +
  'function trColor(tr){return {kick:"#ef4444",snare:"#f59e0b",hat:"#94a3b8",bass:"#38bdf8",lead:"#a3e635",pluck:"#c084fc"}[tr]}\n' +
  'function play(){stopP();ac();var stepMs=60000/bpmv/4;var i=0;\n' +
  'timer=setInterval(function(){\n' +
  'document.querySelectorAll(".cell.ph").forEach(function(el){el.classList.remove("ph")});\n' +
  'TRACKS.forEach(function(t){if(pat[t[1]][i]){hit(t[1],i);\n' +
  'var cell=document.querySelector(\'.cell[data-tr="\'+t[1]+\'"][data-i="\'+i+\'"]\');if(cell)cell.classList.add("ph")}});\n' +
  'i=(i+1)%STEPS},stepMs)}\n' +
  'function stopP(){if(timer){clearInterval(timer);timer=null}document.querySelectorAll(".cell.ph").forEach(function(el){el.classList.remove("ph")})}\n' +
  'function rand(){TRACKS.forEach(function(t){for(var i=0;i<STEPS;i++)pat[t[1]][i]=(t[1]==="kick"||t[1]==="snare")?(Math.random()<(t[1]==="kick"?0.28:0.18)&&i%2===0):(Math.random()<(t[1]==="hat"?0.4:0.22));\n' +
  'pat.kick[0]=true;pat.snare[4]=true;pat.snare[12]=true});buildGrid()}\n' +
  'function clearAll(){TRACKS.forEach(function(t){for(var i=0;i<STEPS;i++)pat[t[1]][i]=false});buildGrid()}\n' +
  'function setVol(v){vol=v}\n' +
  "addEventListener('keydown',function(e){if(e.key===' '){e.preventDefault();timer?stopP():play()}});\n" +
  'buildGrid();\n' +
  '<\/script>' + TAIL;

/* ————————————————— A3. VIDEÓ LEJÁTSZÓ —————————————————
 * Saját videófájlok lejátszása: lejátszólista, egyedi vezérlők,
 * sebesség, hangerő, teljes képernyő, gyorsbillentyűk. */
const VIDEO =
  HEAD + DARK +
  'video{max-width:94vw;max-height:56vh;background:#000;border-radius:10px;border:1px solid #334155}' +
  '#ctr{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center}' +
  'input[type=range]{width:170px}' +
  '#list{max-height:110px;overflow-y:auto;font-size:12.5px;width:320px}' +
  '.vi{padding:7px 10px;border-radius:7px;background:#1e293b;border:1px solid #334155;margin-top:5px;cursor:pointer;display:flex;justify-content:space-between;gap:8px}' +
  '.vi.on{border-color:#a3e635;color:#a3e635}' +
  '.vi span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
  'input[type=file]{display:none}' +
  '</style></head><body>\n<h1>🎬 Videó lejátszó</h1>\n' +
  '<div id="hud">Válassz videófájlt a gépedről — semmi nem kerül fel az internetre</div>\n' +
  '<video id="v" controls></video>\n' +
  "<div id='ctr'><button onclick='pick()'>📂 Videók megnyitása</button><input id='fp' type='file' accept='video/*' multiple onchange='chosen(this.files)'>" +
  "<button onclick='tp()'>⏯ Lejátszás/állj</button>" +
  "<label>Hangerő <input id='vo' type='range' min='0' max='100' value='80' oninput='setVol()'></label>" +
  "<label>Sebesség <select id='sp' onchange='setSp()'><option value='0.5'>0.5×</option><option value='1' selected>1×</option><option value='1.5'>1.5×</option><option value='2'>2×</option></select></label>" +
  "<button onclick='fs()'>⛶ Teljes képernyő</button></div>\n" +
  '<div id="list"></div>\n' +
  '<script>\n' +
  'var v=document.getElementById("v"),items=[],cur=-1;\n' +
  'function pick(){document.getElementById("fp").click()}\n' +
  'function chosen(fs2){items=Array.prototype.slice.call(fs2).map(function(f){return {f:f,url:URL.createObjectURL(f),name:f.name}});cur=-1;renderList();if(items.length)playAt(0)}\n' +
  'function playAt(i){cur=i;v.src=items[i].url;v.play();renderList();document.getElementById("hud").textContent="Lejátszás: "+items[i].name}\n' +
  'function tp(){if(v.paused)v.play();else v.pause()}\n' +
  'function setVol(){v.volume=+document.getElementById("vo").value/100}\n' +
  'function setSp(){v.playbackRate=+document.getElementById("sp").value}\n' +
  'function fs(){if(v.requestFullscreen)v.requestFullscreen()}\n' +
  'function renderList(){var el=document.getElementById("list");el.innerHTML="";\n' +
  'items.forEach(function(it,i){var d=document.createElement("div");d.className="vi"+(i===cur?" on":"");\n' +
  'var s=document.createElement("span");s.textContent=it.name;\n' +
  'var t=document.createElement("small");t.textContent=(it.f.size/1048576).toFixed(1)+" MB";\n' +
  'd.appendChild(s);d.appendChild(t);d.onclick=function(){playAt(i)};el.appendChild(d)})}\n' +
  "v.addEventListener('ended',function(){if(cur<items.length-1)playAt(cur+1)});\n" +
  "v.addEventListener('timeupdate',function(){var m2=Math.floor(v.currentTime/60),s2=Math.floor(v.currentTime%60);document.title='🎬 '+m2+':'+(s2<10?'0':'')+s2});\n" +
  "addEventListener('keydown',function(e){if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return;\n" +
  "if(e.key===' '){e.preventDefault();tp()}\n" +
  "if(e.key==='ArrowRight')v.currentTime+=5;\n" +
  "if(e.key==='ArrowLeft')v.currentTime-=5;\n" +
  "if(e.key==='ArrowUp'){e.preventDefault();v.volume=Math.min(1,v.volume+0.1);document.getElementById('vo').value=v.volume*100}\n" +
  "if(e.key==='ArrowDown'){e.preventDefault();v.volume=Math.max(0,v.volume-0.1);document.getElementById('vo').value=v.volume*100}});\n" +
  '<\/script>' + TAIL;

/* ————————————————— A4. KÉPNÉZETŐ —————————————————
 * Képek megnyitása, nagy nézet, miniatűrök, diavetítés, nagyítás,
 * letöltés, teljes képernyő, nyilakkal lapozás. */
const KEP =
  HEAD + DARK +
  'img{max-width:92vw;max-height:54vh;border-radius:10px;border:1px solid #334155;background:#000}' +
  '#bigwrap{min-height:200px;display:flex;align-items:center;justify-content:center;overflow:hidden}' +
  '#thumbs{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;max-height:100px;overflow-y:auto}' +
  '#thumbs img{width:72px;height:56px;object-fit:cover;cursor:pointer;opacity:0.65}' +
  '#thumbs img.on{outline:2px solid #a3e635;opacity:1}' +
  '#ctr{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center}' +
  'input[type=file]{display:none}' +
  '</style></head><body>\n<h1>🖼️ Képnézegető</h1>\n' +
  '<div id="hud">Válassz képeket — diavetítés, nagyítás és lapozás is van</div>\n' +
  "<div id='bigwrap'><img id='big' alt='nagy kép' style='display:none'></div>\n" +
  "<div id='ctr'><button onclick='pick()'>📂 Képek megnyitása</button><input id='fp' type='file' accept='image/*' multiple onchange='chosen(this.files)'>" +
  "<button onclick='prev()'>◀</button><button onclick='next()'>▶</button>" +
  "<button onclick='slide()'>🎞️ Diavetítés</button>" +
  "<button onclick='zoom(1)'>🔍+</button><button onclick='zoom(-1)'>🔍−</button>" +
  "<button onclick='dl()'>💾 Letöltés</button></div>\n" +
  '<div id="thumbs"></div>\n' +
  '<script>\n' +
  'var imgs=[],cur=-1,zi=1,slT=null;\n' +
  'function pick(){document.getElementById("fp").click()}\n' +
  'function chosen(fs2){imgs=Array.prototype.slice.call(fs2).map(function(f){return {url:URL.createObjectURL(f),name:f.name}});cur=-1;zi=1;renderThumbs();if(imgs.length)show(0)}\n' +
  'function show(i){cur=(i+imgs.length)%imgs.length;var el=document.getElementById("big");\n' +
  'el.src=imgs[cur].url;el.style.display="block";el.style.transform="scale(1)";zi=1;\n' +
  'document.getElementById("hud").textContent=(cur+1)+"/"+imgs.length+" — "+imgs[cur].name;renderThumbs()}\n' +
  'function next(){if(imgs.length)show(cur+1)}\n' +
  'function prev(){if(imgs.length)show(cur-1)}\n' +
  'function slide(){if(slT){clearInterval(slT);slT=null;document.getElementById("hud").textContent="Diavetítés leállítva"}\n' +
  'else{slT=setInterval(next,2000);document.getElementById("hud").textContent="Diavetítés fut (2 mp)"}}\n' +
  'function zoom(d){zi=Math.max(0.2,Math.min(4,zi+d*0.25));document.getElementById("big").style.transform="scale("+zi+")"}\n' +
  'function dl(){if(cur<0)return;var a=document.createElement("a");a.href=imgs[cur].url;a.download=imgs[cur].name;a.click()}\n' +
  'function renderThumbs(){var el=document.getElementById("thumbs");el.innerHTML="";\n' +
  'imgs.forEach(function(im,i){var t=document.createElement("img");t.src=im.url;t.alt=im.name;if(i===cur)t.className="on";\n' +
  't.onclick=function(){show(i)};el.appendChild(t)})}\n' +
  "addEventListener('keydown',function(e){\n" +
  "if(e.key==='ArrowRight')next();if(e.key==='ArrowLeft')prev();\n" +
  "if(e.key==='+')zoom(1);if(e.key==='-')zoom(-1)});\n" +
  '<\/script>' + TAIL;

/* ————————————————— A5. FÁJLKEZELŐ (TOTAL COMMANDER KLÓN) v2 —————————————————
 * Kétablakos fájlkezelő. Két mód:
 *  - Demó: beépített, memóriabeli fájlrendszer — azonnal böngészhető (mappákkal!),
 *    minden művelet (új mappa, átnevezés, törlés, másolás/mozgatás) működik benne.
 *  - Valódi: File System Access API (Chrome/Edge/Opera) — a hibák látható üzenetként
 *    jelennek meg, mert az előnézet sandboxja tiltja az API-t; exportálva működik. */
const FAJL =
  HEAD + DARK +
  '.panes{display:flex;gap:10px;width:96vw;max-width:980px}' +
  '.pane{flex:1;background:#111827;border:1px solid #334155;border-radius:10px;padding:8px;min-width:0}' +
  '.pane h3{font-size:12.5px;margin:2px 0 6px;color:#a3e635;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
  '.pane .btns{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px}' +
  '.pane .btns button{font-size:11.5px;padding:5px 7px;border-radius:6px}' +
  '.files{max-height:320px;overflow-y:auto;font-size:12.5px}' +
  '.row2{display:flex;gap:8px;padding:5px 6px;border-radius:6px;cursor:pointer;align-items:center}' +
  '.row2:hover{background:#1f2937}.row2.sel{background:#14532d66;outline:1px solid #16a34a}' +
  '.row2 .nm{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
  '.row2 .sz{color:#94a3b8;font-size:11px;white-space:nowrap}' +
  '#mid{display:flex;flex-direction:column;gap:6px;justify-content:center}' +
  '#mid button{font-size:12px;padding:7px 9px}' +
  '#info{font-size:12px;color:#94a3b8;max-width:960px;text-align:center;min-height:32px;line-height:1.4}' +
  '#info.warn{color:#fbbf24}' +
  '.demoTag{font-size:10px;background:#14532d;color:#bbf7d0;border-radius:4px;padding:1px 6px;margin-left:6px}' +
  '#viewer{position:fixed;inset:0;background:#000000dd;display:none;align-items:center;justify-content:center;flex-direction:column;gap:10px;z-index:9}' +
  '#viewer img{max-width:90vw;max-height:70vh}' +
  '#viewer pre{max-width:90vw;max-height:70vh;overflow:auto;background:#111827;color:#e2e8f0;padding:14px;border-radius:10px;font-size:12.5px}' +
  '#viewer .vbox{background:#111827;border:1px solid #475569;border-radius:10px;padding:16px;font-size:13px;max-width:80vw}' +
  '</style></head><body>\n<h1>📁 Kétablakos fájlkezelő</h1>\n' +
  '<div id="info">Beépített <b>demó fájlrendszerrel</b> indul — a mappák azonnal böngészhetők. Valódi mappához: „Mappa választás" (Chrome, Edge vagy Opera; az előnézetben a böngésző ezt tiltja — exportálva működik).</div>\n' +
  '<div class="panes">' +
  "<div class='pane' id='pA'><h3 id='hA'>A-panel</h3><div class='btns'><button onclick=\"pickDir('A')\" title='Valódi mappa megnyitása'>📂 Mappa választás</button><button onclick=\"useDemo('A')\">🧪 Demó</button><button onclick=\"upD('A')\">⬆ Fel</button><button onclick=\"mkdirD('A')\">＋ Új mappa</button><button onclick=\"renD('A')\">✎ Átnevezés</button><button onclick=\"delD('A')\">🗑 Törlés</button></div><div class='files' id='listA'></div></div>" +
  "<div id='mid'><button onclick=\"copySel('A','B')\">⇒ másolás B-be</button><button onclick=\"copySel('B','A')\">⇐ másolás A-ba</button><button onclick=\"moveSel('A','B')\">⇒ mozgatás B-be</button><button onclick=\"moveSel('B','A')\">⇐ mozgatás A-ba</button></div>" +
  "<div class='pane' id='pB'><h3 id='hB'>B-panel</h3><div class='btns'><button onclick=\"pickDir('B')\" title='Valódi mappa megnyitása'>📂 Mappa választás</button><button onclick=\"useDemo('B')\">🧪 Demó</button><button onclick=\"upD('B')\">⬆ Fel</button><button onclick=\"mkdirD('B')\">＋ Új mappa</button><button onclick=\"renD('B')\">✎ Átnevezés</button><button onclick=\"delD('B')\">🗑 Törlés</button></div><div class='files' id='listB'></div></div>" +
  '</div>\n' +
  "<div id='viewer' onclick='this.style.display=\"none\"'><div id='vbody'></div><small style='color:#94a3b8'>kattints a bezáráshoz</small></div>\n" +
  '<script>\n' +
  '/* Fájlkezelő-klón v2 — demó fájlrendszer + valódi FS-Access */\n' +
  'function svgUrl(s){return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(s)}\n' +
  'function fTxt(n,c){return {d:0,name:n,txt:c,size:c.length}}\n' +
  'function fImg(n,w,h,body){var s=\'<svg xmlns="http://www.w3.org/2000/svg" width="\'+w+\'" height="\'+h+\'">\'+body+\'</svg>\';return {d:0,name:n,url:svgUrl(s),size:s.length}}\n' +
  'function fBin(n,mb){return {d:0,name:n,size:Math.round(mb*1048576),bin:1}}\n' +
  'function fDir(n,ch){return {d:1,name:n,ch:ch||[]}}\n' +
  'var DEMO=fDir("Gép",[\n' +
  ' fDir("Dokumentumok",[\n' +
  '  fTxt("Jegyzet.txt","Kedves Naplóm!\\nMa megtanultam, hogyan működik a kétablakos fájlkezelő.\\nBal panel: forrás, jobb panel: cél.\\n\\nEz csak demó tartalom — nyugodtan átnevezhetem, törölhetem." ),\n' +
  '  fTxt("Bevásárlólista.txt","kenyér\\ntej\\ntojás (10)\\nkávé\\nalma (1 kg)"),\n' +
  '  fDir("Munka",[\n' +
  '   fTxt("Értekezés.md","# Terv\\n\\n1. Bevezető\\n2. Anyag és módszer\\n3. Eredmények\\n4. Következtetés"),\n' +
  '   fTxt("Statisztika.csv","nap,óra,eladott csésze\\nhétfő,8,42\\nkedd,8,51\\nszerda,8,39\\ncsütörtök,8,63")\n' +
  '  ])\n' +
  ' ]),\n' +
  ' fDir("Képek",[\n' +
  '  fImg("Naplemente.svg",320,200,\'<rect width="320" height="200" fill="rgb(251,146,60)"/><circle cx="160" cy="120" r="46" fill="rgb(250,204,21)"/><rect y="130" width="320" height="70" fill="rgb(120,53,15)"/>\'),\n' +
  '  fImg("Hegyek.svg",320,200,\'<rect width="320" height="200" fill="rgb(14,165,233)"/><polygon points="0,200 90,80 180,200" fill="rgb(71,85,105)"/><polygon points="120,200 230,50 320,200" fill="rgb(30,41,59)"/><circle cx="270" cy="40" r="18" fill="rgb(254,240,138)"/>\'),\n' +
  '  fImg("Geometria.svg",320,200,\'<rect width="320" height="200" fill="rgb(17,24,39)"/><circle cx="80" cy="100" r="50" fill="rgb(239,68,68)"/><rect x="140" y="50" width="100" height="100" fill="rgb(59,130,246)"/><polygon points="260,160 300,90 320,160" fill="rgb(163,230,53)"/>\')\n' +
  ' ]),\n' +
  ' fDir("Zenék",[ fBin("Sláger.mp3",4.2), fBin("Kalimba.mp3",3.1) ]),\n' +
  ' fDir("Videók",[ fBin("Klip.mp4",18.7) ]),\n' +
  ' fTxt("Olvass el.txt","Ez a beépített DEMÓ fájlrendszer.\\nBöngéssz, másolj, mozgass, nevezz át, törölj — semmi nem törik el, mert csak a memóriában él.\\nValódi fájljaidhoz a „Mappa választás” gomb kell (Chrome, Edge vagy Opera).")\n' +
  ']);\n' +
  'function mkSide(){return {mode:"demo",node:DEMO,dir:null,path:["Gép"],items:[],sel:-1}}\n' +
  'var P={A:mkSide(),B:mkSide()};\n' +
  'var msgT=null;\n' +
  'function msg(t,warn){var el=document.getElementById("info");el.textContent=t;el.className=warn?"warn":"";\n' +
  'if(msgT)clearTimeout(msgT);msgT=setTimeout(function(){el.className="";msgT=null},8000)}\n' +
  'function fmtSize(n){if(n==null)return "";if(n<1024)return n+" B";if(n<1048576)return (n/1024).toFixed(1)+" KB";return (n/1048576).toFixed(1)+" MB"}\n' +
  'function sortE(a){a.sort(function(x,y){if(x.dir!==y.dir)return x.dir?-1:1;return x.name.localeCompare(y.name)})}\n' +
  'function demoEntries(side){var ch=P[side].node.ch;var es=ch.map(function(n){return {name:n.name,dir:!!n.d,node:n,size:n.d?null:n.size}});sortE(es);return es}\n' +
  'async function realEntries(side){var p=P[side];var es=[];\n' +
  'for await(var kv of p.dir.entries()){var nm=kv[0],h=kv[1];if(nm.indexOf(".")===0)continue;\n' +
  'es.push({name:nm,dir:h.kind==="directory",handle:h,size:null})}\n' +
  'sortE(es);return es}\n' +
  'function headTxt(side){var p=P[side];var path=p.path.join("/");\n' +
  'return side+"-panel: "+path+(p.mode==="demo"?\'<span class="demoTag">DEMÓ</span>\':"")}\n' +
  'async function list(side){var p=P[side];var el=document.getElementById("list"+side);el.innerHTML="";\n' +
  'document.getElementById("h"+side).innerHTML=headTxt(side);\n' +
  'var es=p.mode==="demo"?demoEntries(side):await realEntries(side);\n' +
  'p.items=es;p.sel=-1;\n' +
  'es.forEach(function(e2,i2){var r=document.createElement("div");r.className="row2";\n' +
  'var ic=document.createElement("span");ic.textContent=e2.dir?"📁":(/\\.(svg|png|jpe?g|gif|webp)$/i.test(e2.name)?"🖼️":"📄");\n' +
  'var nm=document.createElement("span");nm.className="nm";nm.textContent=e2.name;\n' +
  'var sz=document.createElement("span");sz.className="sz";sz.textContent=e2.dir?"mappa":fmtSize(e2.size);\n' +
  'r.appendChild(ic);r.appendChild(nm);r.appendChild(sz);\n' +
  'r.onclick=function(){p.sel=i2;document.querySelectorAll("#list"+side+" .row2").forEach(function(x2){x2.classList.remove("sel")});r.classList.add("sel")};\n' +
  'r.ondblclick=function(){if(e2.dir){enter(side,e2)}else openEntry(side,e2)};\n' +
  'el.appendChild(r)});\n' +
  'if(!es.length)el.innerHTML=\'<div style="color:#64748b;padding:8px">(üres mappa)</div>\'}\n' +
  'function enter(side,e2){var p=P[side];\n' +
  'if(p.mode==="demo"){p.node=e2.node;p.path.push(e2.name);list(side)}\n' +
  'else{p.dir=e2.handle;p.path.push(e2.name);list(side)}}\n' +
  'function useDemo(side){P[side]=mkSide();msg(side+"-panel: demó fájlrendszer");list(side)}\n' +
  'async function pickDir(side){\n' +
  'try{\n' +
  'if(!window.showDirectoryPicker)throw new Error("A böngésző nem támogatja a File System Access API-t (Chrome, Edge vagy Opera kell).");\n' +
  'var d=await window.showDirectoryPicker();\n' +
  'P[side]={mode:"real",node:null,dir:d,path:[d.name],items:[],sel:-1};\n' +
  'await list(side);msg(side+"-panel: valódi mappa — "+d.name)}\n' +
  'catch(e){if(e&&e.name==="AbortError")return;\n' +
  'msg("⚠ "+(e&&e.message?e.message:e)+" — TIPP: az előnézet sandboxja tiltja a mappa-elérést; exportáld ZIP-ben és nyisd meg a HTML-t közvetlenül Chrome-ban/Edge-ben. A 🧪 Demó gomb mindig működik.",true)}}\n' +
  'async function upD(side){var p=P[side];\n' +
  'if(p.mode==="demo"){if(p.path.length<=1){msg("A demó gyökérénél vagy",true);return}\n' +
  'p.path.pop();var n=DEMO;for(var i=1;i<p.path.length;i++){n=n.ch.filter(function(c){return c.d&&c.name===p.path[i]})[0];if(!n){P[side]=mkSide();break}}p.node=n||DEMO;list(side)}\n' +
  'else{if(!p.dir)return;try{p.dir=await p.dir.getParent();p.path.pop();await list(side)}catch(e){msg("A szülőmappa nem elérhető — válassz mappát újból",true)}}}\n' +
  'function demoParent(side){var p=P[side];var n=DEMO;for(var i=1;i<p.path.length;i++){n=n.ch.filter(function(c){return c.d&&c.name===p.path[i]})[0]}return n}\n' +
  'function uniqName(parent,name){var nm=name,ix=2;function taken(t){return parent.ch.some(function(c){return c.name===t})}\n' +
  'while(taken(nm)){var dot=name.lastIndexOf(".");nm=dot>0?name.slice(0,dot)+" ("+ix+")"+name.slice(dot):name+" ("+ix+")";ix++}return nm}\n' +
  'async function mkdirD(side){var p=P[side];var nm=prompt("Új mappa neve:");if(!nm)return;\n' +
  'if(p.mode==="demo"){var par=demoParent(side);if(par.ch.some(function(c){return c.name===nm})){msg("Már van ilyen nevű elem itt: "+nm,true);return}\n' +
  'par.ch.push(fDir(nm,[]));list(side);msg("Mappa létrehozva: "+nm)}\n' +
  'else{if(!p.dir){msg("Előbb válassz mappát (📂 Mappa választás)",true);return}\n' +
  'try{await p.dir.getDirectoryHandle(nm,{create:true});await list(side)}catch(e){msg("Nem sikerült: "+e.message,true)}}}\n' +
  'async function renD(side){var p=P[side];if(p.sel<0){msg("Előbb jelölj ki egy elemet",true);return}\n' +
  'var it=p.items[p.sel];var nm=prompt("Új név:",it.name);if(!nm||nm===it.name)return;\n' +
  'if(p.mode==="demo"){var par=demoParent(side);if(par.ch.some(function(c){return c.name===nm&&c!==it.node})){msg("Már van ilyen nevű elem: "+nm,true);return}\n' +
  'it.node.name=nm;list(side);msg("Átnevezve: "+nm)}\n' +
  'else{if(!p.dir){msg("Nincs valódi mappa megnyitva",true);return}\n' +
  'try{await p.dir.move(it.handle,nm);await list(side)}catch(e){msg("Átnevezés nem sikerült (a böngésző korlátozhatja): "+e.message,true)}}}\n' +
  'async function delD(side){var p=P[side];if(p.sel<0){msg("Előbb jelölj ki egy elemet",true);return}\n' +
  'var it=p.items[p.sel];if(!confirm("Törlöd: "+it.name+(it.dir?" (tartalmával együtt)":"")+"?"))return;\n' +
  'if(p.mode==="demo"){var par=demoParent(side);var ix=par.ch.indexOf(it.node);if(ix>=0)par.ch.splice(ix,1);list(side);msg("Törölve: "+it.name)}\n' +
  'else{if(!p.dir){msg("Nincs valódi mappa megnyitva",true);return}\n' +
  'try{await p.dir.removeEntry(it.name,{recursive:it.dir});await list(side)}catch(e){msg("Törlés nem sikerült: "+e.message,true)}}}\n' +
  'function cloneNode(n){return JSON.parse(JSON.stringify(n))}\n' +
  'function isInside(node,target){if(node===target)return true;if(!node.d)return false;return node.ch.some(function(c){return isInside(c,target)})}\n' +
  'function demoCopyInto(srcNode,dstParent,del){var nm=uniqName(dstParent,srcNode.name);\n' +
  'if(srcNode.d&&del){/* mozgatás: az eredeti ág költöztetése */srcNode.name=nm;dstParent.ch.push(srcNode)}\n' +
  'else{var cp=cloneNode(srcNode);cp.name=nm;dstParent.ch.push(cp)}\n' +
  'return nm}\n' +
  'async function realCopyInto(src,dst,del){\n' +
  'if(src.dir){var nd=await dst.getDirectoryHandle(src.name,{create:true});\n' +
  'for await(var kv of src.handle.entries()){var nm=kv[0],h=kv[1];\n' +
  'if(h.kind==="directory")await realCopyInto({dir:true,handle:h},nd,del);\n' +
  'else{var fh=await nd.getFileHandle(nm,{create:true});var f=await h.getFile();var w=await fh.createWritable();await w.write(await f.arrayBuffer());await w.close()}}\n' +
  'if(del)await P._from.dir.removeEntry(src.name,{recursive:true})}\n' +
  'else{var fh2=await dst.getFileHandle(src.name,{create:true});var f2=await src.handle.getFile();var w2=await fh2.createWritable();await w2.write(await f2.arrayBuffer());await w2.close();\n' +
  'if(del)await P._from.dir.removeEntry(src.name)}}\n' +
  'async function copyMove(from,to,del){var p=P[from];if(p.sel<0){msg("Előbb jelölj ki egy elemet a forrás-panelen",true);return}\n' +
  'var src=p.items[p.sel];var dst=P[to];\n' +
  'if(dst.mode==="demo"&&p.mode==="demo"){var par=demoParent(to);\n' +
  'if(src.dir&&del&&isInside(src.node,par)){msg("Mappa nem mozgatható saját almappájába",true);return}\n' +
  'var nm=demoCopyInto(src.node,par,del);\n' +
  'if(del){var ix2=p.node.ch.indexOf(src.node);if(ix2>=0)p.node.ch.splice(ix2,1)}\n' +
  'await list(from);await list(to);msg((del?"Áthelyezve: ":"Másolva: ")+src.name+" → "+nm+(dst.mode==="demo"?" (demó B-panel)":""))}\n' +
  'else if(p.mode==="real"&&dst.mode==="real"){P._from=p;\n' +
  'try{await realCopyInto(src,dst.dir,del);await list(from);await list(to);msg((del?"Áthelyezve: ":"Másolva: ")+src.name)}catch(e){msg("Nem sikerült: "+e.message,true)}}\n' +
  'else{msg("Demó és valódi mappa között nem lehet másolni — mindkét panelt azonos módba kell állítani",true);return}}\n' +
  'function copySel(a,b){copyMove(a,b,false)}\n' +
  'function moveSel(a,b){copyMove(a,b,true)}\n' +
  'function openEntry(side,e2){\n' +
  'var vb=document.getElementById("vbody");var vw=document.getElementById("viewer");\n' +
  'if(e2.node){\n' +
  'if(e2.node.txt!=null){var pr=document.createElement("pre");pr.textContent=e2.node.txt;vb.innerHTML="";vb.appendChild(pr);vw.style.display="flex";return}\n' +
  'if(e2.node.url){var im=document.createElement("img");im.src=e2.node.url;im.alt=e2.name;vb.innerHTML="";vb.appendChild(im);vw.style.display="flex";return}\n' +
  'var bx=document.createElement("div");bx.className="vbox";bx.innerHTML="<b>"+e2.name+"</b><br>Médiafájl (demó) — "+fmtSize(e2.node.size)+".<br><small>A demó fájlrendszerben a hang/videó tartalom nincs benne; valódi fájlokkal a 📂 Mappa választás után játszhatók.</small>";vb.innerHTML="";vb.appendChild(bx);vw.style.display="flex";return}\n' +
  'e2.handle.getFile().then(function(fl){\n' +
  'if(fl.type.indexOf("image/")===0){var im2=document.createElement("img");im2.src=URL.createObjectURL(fl);vb.innerHTML="";vb.appendChild(im2);vw.style.display="flex"}\n' +
  'else if(fl.type.indexOf("text/")===0||/\\.(txt|md|js|ts|json|css|html|csv)$/i.test(e2.name)){fl.text().then(function(tx){var pr2=document.createElement("pre");pr2.textContent=tx.slice(0,20000);vb.innerHTML="";vb.appendChild(pr2);vw.style.display="flex"})}\n' +
  'else{var bx2=document.createElement("div");bx2.className="vbox";bx2.innerHTML="<b>"+e2.name+"</b><br>"+fmtSize(fl.size)+" — típus: "+(fl.type||"ismeretlen")+".<br><small>Nem megnyitható típus.</small>";vb.innerHTML="";vb.appendChild(bx2);vw.style.display="flex"}\n' +
  '}).catch(function(e){msg("Nem nyitható meg: "+e.message,true)})}\n' +
  'list("A");list("B");\n' +
  '<\/script>' + TAIL;

export const GAME_TEMPLATES_4: GameTemplate[] = [
  { id: 'android', name: 'Android-app (PWA)', emoji: '📱', desc: 'Telepíthető Android-app példa: bevásárlólista PWA-ként — „Hozzáadás a kezdőképernyőhöz" után ikonról indul, offline is működik.', kind: 'app', lang: 'html', code: ANDROID },
  { id: 'zene', name: 'Zeneszerkesztő', emoji: '🎹', desc: '16-lépéses szekvenszer 6 sávval: dob, basszus, dallam — WebAudió hangok, BPM, véletlen dallam, lejátszófej animációval.', kind: 'app', lang: 'html', code: ZENE },
  { id: 'video', name: 'Videó lejátszó', emoji: '🎬', desc: 'App-sablon: saját videófájlok lejátszása lejátszólistával, sebesség, hangerő, teljes képernyő, gyorsbillentyűk.', kind: 'app', lang: 'html', code: VIDEO },
  { id: 'kep', name: 'Képnézegető', emoji: '🖼️', desc: 'App-sablon: képek megnyitása miniatűr-rácsal, diavetítés, nagyítás, lapozás, letöltés és teljes képernyő.', kind: 'app', lang: 'html', code: KEP },
  { id: 'fajlkezelo', name: 'Fájlkezelő (TC klón)', emoji: '📁', desc: 'Kétablakos fájlkezelő beépített DEMÓ fájlrendszerrel: mappaböngészés, másolás/mozgatás panelek közt, átnevezés, törlés, szöveg-képnézegető; valódi mappákhoz File System Access.', kind: 'app', lang: 'html', code: FAJL },
];
