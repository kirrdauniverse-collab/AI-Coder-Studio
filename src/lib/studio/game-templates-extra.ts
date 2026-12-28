/* Kódstúdió — kiegészítő játék- és alkalmazássablonok (2. csomag)
 * Minden sablon önálló, azonnal futtatható HTML-fájl: magyar feliratok,
 * sötét téma, billentyűzet ÉS érintésvezérlés, külső könyvtár nélkül.
 * A mozgó figurák mindig a mozgás irányába néznek (canvas-rajzolással). */

import type { LangKey } from './types';
import { GAME_TEMPLATES_3 } from './game-templates-extra2';
import { GAME_TEMPLATES_4 } from './game-templates-extra3';

export interface GameTemplate {
  id: string;
  name: string;
  emoji: string;
  desc: string;
  kind: 'jatek' | 'app';
  lang: LangKey;
  code: string;
}

const HEAD = '<!doctype html>\n<html lang="hu"><head><meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<style>';

const DARK =
  'body{margin:0;background:#0b1020;color:#e2e8f0;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;gap:8px;padding:8px}' +
  'h1{font-size:17px;margin:4px}#hud{font-size:13px;color:#94a3b8}' +
  'button{padding:9px 12px;font-size:15px;background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:8px;cursor:pointer}' +
  'button:active{background:#334155}';

const TAIL = '</body></html>';

/* ————————————————— E1. ÜSD A VAKONDOT ————————————————— */
const VAKOND =
  HEAD + DARK +
  '.holes{display:grid;grid-template-columns:repeat(3,86px);gap:8px}' +
  '.holes button{height:86px;font-size:34px;border-radius:12px}' +
  '#st{font-size:15px;color:#4ade80;min-height:22px}' +
  '</style></head><body>\n<h1>🐹 Üsd a vakondot</h1>\n' +
  '<div id="hud">Pont: <b id="sc">0</b> · Idő: <b id="tm">30</b> s · Kihagyva: <b id="ms">0</b></div>\n' +
  '<div class="holes" id="holes"></div>\n<div id="st"></div>\n' +
  '<div><button onclick="start()">▶ Indítás / ↻ Új játék</button></div>\n' +
  '<script>\n' +
  "var holesEl=document.getElementById('holes'),sc=0,ms=0,tm=30,run=false,show=-1,hit=false,ti=null,mi=null;\n" +
  'for(var i=0;i<9;i++){var b=document.createElement("button");b.textContent="🕳️";b.onclick=(function(i){return function(){tap(i)}})(i);holesEl.appendChild(b)}\n' +
  'var pads=holesEl.querySelectorAll("button");\n' +
  'function start(){sc=0;ms=0;tm=30;run=true;hit=false;document.getElementById("st").textContent="";hud();show2(-1);\n' +
  'if(ti)clearInterval(ti);if(mi)clearInterval(mi);\n' +
  'ti=setInterval(function(){if(!run)return;tm--;hud();if(tm<=0){run=false;show2(-1);document.getElementById("st").textContent="Idő lejárt! Pont: "+sc+", kihagyva: "+ms}},1000);\n' +
  'var moleTick=function(){if(!run)return;if(show>=0&&!hit)ms++;\n' +
  'var n=(Math.random()*9)|0;show=n;hit=false;show2(n);hud();clearInterval(mi);mi=setInterval(moleTick,Math.max(550,1000-sc*8))};\n' +
  'mi=setInterval(moleTick,1000)}\n' +
  'function show2(n){pads.forEach(function(b,i){b.textContent=i===n?"🐹":"🕳️";b.style.borderColor=i===n?"#f59e0b":"#475569"})}\n' +
  'function tap(i){if(!run)return;if(i===show&&!hit){hit=true;sc++;hud()}else{sc=Math.max(0,sc-1);hud()}}\n' +
  'function hud(){document.getElementById("sc").textContent=sc;document.getElementById("tm").textContent=tm;document.getElementById("ms").textContent=ms}\n' +
  'hud();\n' +
  '<\/script>' + TAIL;

/* ————————————————— E2. DINÓ-FUTÓ ————————————————— */
const FUTO =
  HEAD + DARK +
  '#c{background:#1b2a22;border:2px solid #334155;border-radius:8px;max-width:96vw;height:auto}' +
  '#st{font-size:15px;color:#f87171;min-height:22px}' +
  '</style></head><body>\n<h1>🦖 Dinó-futó</h1>\n' +
  '<div id="hud">Pont: <b id="sc">0</b> · Rekord: <b id="hi">0</b></div>\n' +
  '<canvas id="c" width="480" height="280"></canvas>\n<div id="st"></div>\n' +
  '<div><button onclick="reset()">↻ Új játék</button> <small style="color:#64748b">szóköz / kattintás / koppintás = ugrás</small></div>\n' +
  '<script>\n' +
  "var C=document.getElementById('c'),x=C.getContext('2d'),y,vy,obs,frame,score,hi=0,over,spd;\n" +
  'function reset(){y=0;vy=0;obs=[];frame=0;score=0;over=false;spd=4.2;document.getElementById("st").textContent="";hud()}\n' +
  'function hud(){document.getElementById("sc").textContent=score;if(score>hi){hi=score;document.getElementById("hi").textContent=hi}}\n' +
  'function jump(){if(over){reset();return}if(y===0)vy=11.2}\n' +
  'function loop(){\n' +
  'frame++;\n' +
  'if(!over){\n' +
  'vy-=0.55;y=Math.max(0,y+vy);if(y===0&&vy<0)vy=0;\n' +
  'spd=Math.min(9,4.2+frame/900);\n' +
  'var last=obs.length?obs[obs.length-1].x:0;\n' +
  'if(!obs.length||last<C.width-160-Math.random()*160)obs.push({x:C.width+20,w:16+((Math.random()*3)|0)*8,h:34+((Math.random()*2)|0)*10});\n' +
  'obs.forEach(function(o){o.x-=spd});obs=obs.filter(function(o){return o.x>-40});\n' +
  'var ry=210-y;\n' +
  'obs.forEach(function(o){if(o.x<92&&o.x+o.w>48&&ry+34>246-o.h){over=true;document.getElementById("st").textContent="💥 Az akadálynak ütköztél — vége! Pont: "+score}});\n' +
  'if(!over){obs.forEach(function(o){if(!o.p&&o.x+o.w<48){o.p=true;score++;hud()}})}\n' +
  '}\n' +
  "x.fillStyle='#1b2a22';x.fillRect(0,0,C.width,C.height);\n" +
  "x.strokeStyle='#3b4f42';x.beginPath();x.moveTo(0,246);x.lineTo(C.width,246);x.stroke();\n" +
  "x.fillStyle='#4ade80';obs.forEach(function(o){x.fillRect(o.x,246-o.h,o.w,o.h);x.fillRect(o.x+o.w-6,246-o.h-10,6,10)});\n" +
  // futó: JOBBRA néző rajzolt dinó — szem az orr (jobb) oldalon, lábak futó-animációval
  'var ry2=210-y;\n' +
  "x.fillStyle='#e2e8f0';x.fillRect(60,ry2+2,30,26);x.fillRect(84,ry2-2,14,12);\n" +
  "x.fillStyle='#111827';x.fillRect(92,ry2+1,3,3);\n" +
  "x.strokeStyle='#e2e8f0';x.lineWidth=3;\n" +
  'var lp=Math.sin(frame/4)*7;\n' +
  'x.beginPath();x.moveTo(66,ry2+28);x.lineTo(66+lp,246);x.stroke();\n' +
  'x.beginPath();x.moveTo(80,ry2+28);x.lineTo(80-lp,246);x.stroke();\n' +
  'requestAnimationFrame(loop)}\n' +
  "addEventListener('keydown',function(e){if(e.key===' '){e.preventDefault();jump()}});\n" +
  "C.addEventListener('mousedown',jump);C.addEventListener('touchstart',function(e){e.preventDefault();jump()},{passive:false});\n" +
  'reset();requestAnimationFrame(loop);\n' +
  '<\/script>' + TAIL;

/* ————————————————— E3. SZÁM-TALÁLÓ ————————————————— */
const TALALO =
  HEAD + DARK +
  '.box{display:flex;flex-direction:column;gap:10px;max-width:320px;width:100%}' +
  '.box input{padding:10px;font-size:16px;background:#1e293b;border:1px solid #475569;border-radius:8px;color:#e2e8f0;text-align:center}' +
  '#st{font-size:15px;min-height:22px;text-align:center}' +
  '</style></head><body>\n<h1>🎯 Szám-találó</h1>\n' +
  '<div id="hud">Próbálkozások: <b id="tr">0</b></div>\n' +
  "<div class='box'><input id='inp' type='number' min='1' max='100' placeholder='Szám 1 és 100 között…'><button onclick='tip()'>Tipp</button></div>\n" +
  '<div id="st"></div>\n' +
  '<div><button onclick="uj()">↻ Új játék</button></div>\n' +
  '<script>\n' +
  "var num,tries;\n" +
  'function uj(){num=1+((Math.random()*100)|0);tries=0;document.getElementById("tr").textContent=0;document.getElementById("st").textContent="Gondoltam egy számra 1 és 100 között. Találd ki!";document.getElementById("inp").value="";document.getElementById("inp").focus()}\n' +
  'function tip(){var v=parseInt(document.getElementById("inp").value,10);if(isNaN(v)||v<1||v>100){document.getElementById("st").textContent="Írj be egy számot 1 és 100 között!";return}\n' +
  'tries++;document.getElementById("tr").textContent=tries;\n' +
  'var s=document.getElementById("st");\n' +
  'if(v===num){s.textContent="🎉 Eltaláltad! A szám: "+num+", "+tries+" próbálkozásból."}\n' +
  'else if(v<num){s.textContent="⬆️ A gondolt szám NAGYOBB, mint "+v+"."}\n' +
  'else{s.textContent="⬇️ A gondolt szám KISEBB, mint "+v+"."}\n' +
  'document.getElementById("inp").select()}\n' +
  "document.getElementById('inp').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();tip()}});\n" +
  'uj();\n' +
  '<\/script>' + TAIL;

/* ————————————————— E4. BLACKJACK 21 ————————————————— */
const BLACKJACK =
  HEAD + DARK +
  '.cards{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;min-height:44px}' +
  '.card{background:#f8fafc;color:#0f172a;border-radius:6px;padding:6px 10px;font-weight:700;font-size:16px}' +
  '.card.red{color:#dc2626}' +
  '#st{font-size:15px;min-height:22px;text-align:center}' +
  '</style></head><body>\n<h1>🂡 Blackjack 21</h1>\n' +
  '<div id="hud">Győzelem: <b id="sw">0</b> · Vereség: <b id="sl">0</b> · Döntetlen: <b id="sd">0</b></div>\n' +
  '<div>Osztó lapjai: <span id="ov" style="color:#94a3b8"></span><div class="cards" id="oc"></div></div>\n' +
  '<div>Az én lapjaim: <span id="mv" style="color:#94a3b8"></span><div class="cards" id="mc"></div></div>\n' +
  '<div id="st"></div>\n' +
  "<div><button onclick='huz()'>🃏 Húz</button><button onclick='all2()'>✋ Áll</button><button onclick='uj()'>↻ Új kör</button></div>\n" +
  '<script>\n' +
  "var deck,me,op,w=0,l=0,d=0,end;\n" +
  "var SUIT=[{s:'♥',r:true},{s:'♦',r:true},{s:'♣',r:false},{s:'♠',r:false}];\n" +
  "var RANK=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];\n" +
  'function ujdeck(){deck=[];SUIT.forEach(function(su){RANK.forEach(function(r){deck.push({s:su.s,r:r,red:su.r})})})\n' +
  'for(var i=deck.length-1;i>0;i--){var j=(Math.random()*(i+1))|0;var t=deck[i];deck[i]=deck[j];deck[j]=t}}\n' +
  'function val(hand){var v=0,aces=0;hand.forEach(function(c){if(c.r==="A"){v+=11;aces++}else if(c.r==="K"||c.r==="Q"||c.r==="J"){v+=10}else{v+=parseInt(c.r,10)}});\n' +
  'while(v>21&&aces>0){v-=10;aces--}return v}\n' +
  'function draw(hand){if(!deck.length)ujdeck();hand.push(deck.pop())}\n' +
  'function render(){var oc=document.getElementById("oc");oc.innerHTML="";op.forEach(function(c,i){var d=document.createElement("span");d.className="card"+(c.red?" red":"");d.textContent=c.s+c.r;oc.appendChild(d)});\n' +
  'var mc=document.getElementById("mc");mc.innerHTML="";me.forEach(function(c){var d=document.createElement("span");d.className="card"+(c.red?" red":"");d.textContent=c.s+c.r;mc.appendChild(d)});\n' +
  'document.getElementById("ov").textContent=end?val(op)+" pont":"?";document.getElementById("mv").textContent=val(me)+" pont"}\n' +
  'function uj(){ujdeck();me=[];op=[];end=false;document.getElementById("st").textContent="";draw(me);draw(op);draw(me);render()}\n' +
  'function huz(){if(end)return;draw(me);render();var v=val(me);\n' +
  'if(v>21){end=true;finish("lost","💥 Túlhúztál ("+v+") — a kör veszítve")}else if(v===21){end=true;finish("won","🎉 21! Nyertél")}}\n' +
  'function all2(){if(end)return;end=true;\n' +
  'while(val(op)<17)draw(op);render();var mv2=val(me),ov=val(op);\n' +
  'if(ov>21)finish("won","🎉 Az osztó túlhúzott ("+ov+") — nyertél!");\n' +
  'else if(mv2>ov)finish("won","🎉 Nyertél! Te: "+mv2+", osztó: "+ov);\n' +
  'else if(mv2<ov)finish("lost","Az osztó nyert "+ov+"-nal ("+mv2+")");\n' +
  'else finish("push","🤝 Döntetlen ("+mv2+" pont)")}\n' +
  'function finish(kind,msg){document.getElementById("st").textContent=msg;\n' +
  'if(kind==="won")w++;else if(kind==="lost")l++;else d++;\n' +
  'document.getElementById("sw").textContent=w;document.getElementById("sl").textContent=l;document.getElementById("sd").textContent=d}\n' +
  'uj();\n' +
  '<\/script>' + TAIL;

/* ————————————————— E5. NYERŐGÉP ————————————————— */
const NYERO =
  HEAD + DARK +
  '.reels{display:flex;gap:10px}' +
  '.reel{width:86px;height:86px;background:#0f172a;border:2px solid #475569;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:44px}' +
  '#st{font-size:15px;min-height:22px;text-align:center}' +
  '</style></head><body>\n<h1>🎰 Nyerőgép</h1>\n' +
  '<div id="hud">Egyenleg: <b id="co">50</b> 🪙 · Tét: 5</div>\n' +
  '<div class="reels"><div class="reel" id="r0">🍒</div><div class="reel" id="r1">🔔</div><div class="reel" id="r2">🍋</div></div>\n' +
  '<div id="st"></div>\n' +
  "<div><button onclick='spin()'>🎰 Pörgetés (−5)</button><button onclick='tolts()' id='tolt' style='display:none'>💰 Újratöltés (+50)</button></div>\n" +
  '<script>\n' +
  "var SYMS=['🍒','🔔','🍋','⭐','7️⃣'];\n" +
  'var bal=50,spinning=false;\n' +
  'function hud(){document.getElementById("co").textContent=bal;document.getElementById("tolt").style.display=bal<5?"":"none"}\n' +
  'function tolts(){bal+=50;hud();document.getElementById("st").textContent="Egyenleg feltöltve."}\n' +
  'function spin(){\n' +
  'if(spinning)return;if(bal<5){document.getElementById("st").textContent="Nincs elég ér — töltsd újra az egyenleget.";hud();return}\n' +
  'bal-=5;spinning=true;document.getElementById("st").textContent="Pörög…";hud();\n' +
  "var fin=[0,1,2].map(function(){return (Math.random()*SYMS.length)|0});\n" +
  'var steps=0;\n' +
  'var iv=setInterval(function(){\n' +
  'steps++;\n' +
  '[0,1,2].forEach(function(i){if(steps>6+i*4||steps%2===0)document.getElementById("r"+i).textContent=SYMS[(Math.random()*SYMS.length)|0]});\n' +
  '[0,1,2].forEach(function(i){if(steps>12+i*4)document.getElementById("r"+i).textContent=SYMS[fin[i]]});\n' +
  'if(steps>16){\n' +
  'clearInterval(iv);spinning=false;\n' +
  'var a=fin[0],b=fin[1],c=fin[2],s=document.getElementById("st");\n' +
  'if(a===b&&b===c){bal+=50;s.textContent="🎉 HÁROM EGYEZÉS! +"+"50 ér ("+SYMS[a]+SYMS[a]+SYMS[a]+")"}\n' +
  'else if(a===b||b===c||a===c){bal+=10;s.textContent="Két egyezés — +10 ér"}\n' +
  'else{s.textContent="Nincs nyeremény — próbáld újra!"}\n' +
  'hud()}\n' +
  '},80)}\n' +
  'hud();\n' +
  '<\/script>' + TAIL;

/* ————————————————— E6. SZÓKIRAKÓ ————————————————— */
const SZOKIRAKO =
  HEAD + DARK +
  '.word{font-size:24px;letter-spacing:4px;font-family:monospace;min-height:34px}' +
  '.letters{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;max-width:420px}' +
  '.letters button{min-width:44px;font-size:17px}' +
  '.letters button.used{opacity:.25;pointer-events:none}' +
  '#st{font-size:15px;min-height:22px;text-align:center}' +
  '</style></head><body>\n<h1>🔤 Szókirakó</h1>\n' +
  '<div id="hud">Pont: <b id="sc">0</b> · Szó: <b id="wn">1</b>/10</div>\n' +
  '<div class="word" id="cur"></div>\n' +
  '<div class="letters" id="lets"></div>\n' +
  '<div id="st"></div>\n' +
  "<div><button onclick='vissza()'>↩ Visszavonás</button><button onclick='kever()'>🔀 Újra-keverés</button><button onclick='uj()'>↻ Új szó</button></div>\n" +
  '<script>\n' +
  "var WORDS=['programozás','billentyűzet','számítógép','kerékpár','naplemente','villamos','olimpia','matematika','színház','csillagászat','fagylalt','repülőtér','hóember','szülinap','társasjáték','könyvtár'];\n" +
  "var word,built,avail,score,idx;\n" +
  'function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=(Math.random()*(i+1))|0;var t=a[i];a[i]=a[j];a[j]=t}return a}\n' +
  'function uj(){word=WORDS[(Math.random()*WORDS.length)|0];built=[];kever();document.getElementById("st").textContent="Rakd ki a szót a betűkből!"}\n' +
  'function kever(){avail=[];for(var i=0;i<word.length;i++)avail.push(i);avail=shuffle(avail);render()}\n' +
  'function render(){\n' +
  'document.getElementById("cur").textContent=built.map(function(i){return word[i]}).join("");\n' +
  'var box=document.getElementById("lets");box.innerHTML="";\n' +
  'avail.forEach(function(i){var b=document.createElement("button");b.textContent=word[i];b.onclick=function(){built.push(i);avail.splice(avail.indexOf(i),1);render();ellenor()};box.appendChild(b)});\n' +
  'document.getElementById("sc").textContent=score;document.getElementById("wn").textContent=Math.min(10,idx+1)}\n' +
  'function vissza(){if(!built.length)return;avail.push(built.pop());render()}\n' +
  'function ellenor(){\n' +
  'var s=document.getElementById("st");\n' +
  'if(built.length<word.length)return;\n' +
  'var guess=built.map(function(i){return word[i]}).join("");\n' +
  'if(guess===word){score++;s.textContent="🎉 Helyes: "+word+"!";hud();setTimeout(function(){idx++;if(idx>=10){s.textContent="🏆 Kész! Összpontszám: "+score+"/10"}else uj()},900)}\n' +
  'else{s.textContent="❌ Nem ez a szó — próbáld máshogy!";setTimeout(function(){avail=avail.concat(built);built=[];kever()},700)}}\n' +
  'function hud(){document.getElementById("sc").textContent=score;document.getElementById("wn").textContent=Math.min(10,idx+1)}\n' +
  'score=0;idx=0;uj();\n' +
  '<\/script>' + TAIL;

/* ————————————————— E7. IROGÉP (gépelőgyakorlat) ————————————————— */
const IROGEP =
  HEAD + DARK +
  '#txt{font-size:18px;font-family:monospace;letter-spacing:1px;max-width:560px;text-align:center;line-height:1.7}' +
  '#txt .ok{color:#4ade80}#txt .bad{color:#f87171}#txt .cur{color:#e2e8f0;border-bottom:2px solid #4ade80}#txt .rest{color:#64748b}' +
  '#st{font-size:14px;color:#94a3b8;min-height:20px;text-align:center}' +
  '</style></head><body>\n<h1>⌨️ Irogép — gépelőgyakorlat</h1>\n' +
  '<div id="hud">Mondat: <b id="sn">1</b>/6 · Idő: <b id="tm">0.0</b> s · Pontosság: <b id="ac">100</b>%</div>\n' +
  '<div id="txt"></div>\n' +
  '<div id="st">Írd le a mondatot — az első leütéstől mér az óra.</div>\n' +
  '<div><button onclick="reset()">↻ Újra az elejéről</button> <small style="color:#64748b">a hibás betű nem lép tovább</small></div>\n' +
  '<script>\n' +
  "var SENT=['A gyors barna róka átugrik a lusta kutyán.','Aki keres, az találja meg a választ.','Minden nap egy új lehetőség a tanulásra.','A jó kód úgy van megírva, hogy olvasni is kellemes.','Gyakorlat teszi a mestert, ahogy a mondás tartja.','A számítógép gyors, de az ember a találó.'];\n" +
  "var si,pos,errors,t0,running,done;\n" +
  "var txtEl=document.getElementById('txt');\n" +
  'function reset(){si=0;pos=0;errors=0;t0=0;running=false;done=false;document.getElementById("st").textContent="Írd le a mondatot — az első leütéstől mér az óra.";render();hud()}\n' +
  'function render(){var s=SENT[si],out="";\n' +
  'for(var i=0;i<s.length;i++){\n' +
  'if(i<pos)out+=\u0027<span class="ok">\u0027+esc(s[i])+\u0027</span>\u0027;\n' +
  'else if(i===pos)out+=\u0027<span class="cur">\u0027+esc(s[i])+\u0027</span>\u0027;\n' +
  'else out+=\u0027<span class="rest">\u0027+esc(s[i])+\u0027</span>\u0027;}\n' +
  'txtEl.innerHTML=out}\n' +
  'function esc(c){return c===" "?"\u0026nbsp;":c}\n' +
  'function hud(){document.getElementById("sn").textContent=Math.min(6,si+1);\n' +
  'var t=running?((performance.now()-t0)/1000):0;document.getElementById("tm").textContent=t.toFixed(1);\n' +
  'var tot=pos+errors;document.getElementById("ac").textContent=tot?Math.round(pos*100/tot):100}\n' +
  "addEventListener('keydown',function(e){\n" +
  'if(done)return;\n' +
  "if(e.key.length!==1)return;\n" +
  "if(e.key===' ')e.preventDefault();\n" +
  'if(!running){running=true;t0=performance.now()}\n' +
  'var s=SENT[si];\n' +
  'if(e.key===s[pos]){pos++;if(pos>=s.length){si++;pos=0;\n' +
  'if(si>=SENT.length){done=true;var t2=(performance.now()-t0)/1000;var tot=pos+errors;\n' +
  'document.getElementById("st").textContent="🏁 Kész! Idő: "+t2.toFixed(1)+" s, pontosság: "+(tot?Math.round(pos*100/tot):100)+"% — ↻ újra"}}}\n' +
  'else{errors++}\n' +
  'render();hud()});\n' +
  'reset();\n' +
  '<\/script>' + TAIL;

/* ————————————————— E8. REAKCIÓTESZT ————————————————— */
const REAKCIO =
  HEAD + DARK +
  '#area{width:100%;max-width:380px;height:220px;border-radius:14px;border:2px solid #475569;background:#1e293b;color:#e2e8f0;font-size:19px;font-weight:700;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:6px;cursor:pointer}' +
  '#area.go{background:#16a34a;border-color:#15803d}' +
  '#area.wait{background:#7f1d1d;border-color:#b91c1c}' +
  '#st{font-size:14px;color:#94a3b8;text-align:center;min-height:40px;max-width:380px}' +
  '</style></head><body>\n<h1>⚡ Reakcióteszt</h1>\n' +
  '<div id="hud">Kör: <b id="rd">0</b>/5 · Átlag: <b id="av">—</b> ms · Legjobb: <b id="bs">—</b> ms</div>\n' +
  '<div id="area">Kattints / koppints ide az induláshoz</div>\n' +
  '<div id="st">Amint zöldre vált a felület, kattints a leggyorsabban!</div>\n' +
  '<script>\n' +
  "var area=document.getElementById('area'),round=0,times=[],t0,waitT,state='idle';\n" +
  "function setText(m1,m2){area.innerHTML=m1+(m2?'<span style=\u0022font-size:12px;font-weight:400;color:#e2e8f0cc\u0022>'+m2+'</span>':'')}\n" +
  'function start2(){round++;hud();state="wait";setText("Várj…","csak akkor kattints, ha zöld!");area.className="wait";\n' +
  'waitT=setTimeout(function(){state="go";t0=performance.now();area.className="go";setText("MOST!")},1000+Math.random()*2000)}\n' +
  'function tap(){\n' +
  'if(state==="idle"){round=0;times=[];hud();start2();return}\n' +
  'if(state==="wait"){clearTimeout(waitT);document.getElementById("st").textContent="⏱️ Túl korán! Ez a kör újrakezdődik.";start2();return}\n' +
  'if(state==="go"){var dt=Math.round(performance.now()-t0);times.push(dt);state="idle";\n' +
  'document.getElementById("st").textContent=dt+" ms — "+(dt<250?"Nagyon gyors!":dt<350?"Szép reakció":"Még gyakorolni kell");\n' +
  'if(round<5){start2()}else{var avg=Math.round(times.reduce(function(a,b){return a+b},0)/times.length);\n' +
  'document.getElementById("st").textContent="🏁 Kész! Öt kör eredménye: "+times.join(", ")+" ms — átlag: "+avg+" ms. Kattints az újrakezdéshez.";round=0;times=[];hud();area.className="";setText("Kattints az újrakezdéshez")}}}\n' +
  'function hud(){document.getElementById("rd").textContent=round;\n' +
  'document.getElementById("av").textContent=times.length?Math.round(times.reduce(function(a,b){return a+b},0)/times.length):"—";\n' +
  'document.getElementById("bs").textContent=times.length?Math.min.apply(null,times):"—"}\n' +
  "area.addEventListener('mousedown',tap);area.addEventListener('touchstart',function(e){e.preventDefault();tap()},{passive:false});\n" +
  '<\/script>' + TAIL;

/* ————————————————— E9. KŐ-PAPÍR-OLLÓ ————————————————— */
const KNK =
  HEAD + DARK +
  '.opts{display:flex;gap:10px}' +
  '.opts button{width:90px;height:90px;font-size:38px}' +
  '#st{font-size:15px;min-height:44px;text-align:center;max-width:380px}' +
  '</style></head><body>\n<h1>✂️ Kő-papír-olló</h1>\n' +
  '<div id="hud">Te: <b id="s1">0</b> · Gép: <b id="s2">0</b> · Az 5 győzelem nyer</div>\n' +
  '<div class="opts"><button onclick="play(0)" title="Kő">🪨</button><button onclick="play(1)" title="Papír">✋</button><button onclick="play(2)" title="Olló">✌️</button></div>\n' +
  '<div id="st"></div>\n' +
  '<div><button onclick="uj()">↻ Új meccs</button></div>\n' +
  '<script>\n' +
  "var NAMES=['🪨 Kő','✋ Papír','✌️ Olló'],me=0,gp=0;\n" +
  'function play(p){\n' +
  'var g=(Math.random()*3)|0;\n' +
  'var s=document.getElementById("st");\n' +
  'var out="Te: "+NAMES[p]+" · Gép: "+NAMES[g]+" — ";\n' +
  'if(p===g)out+="🤝 döntetlen";\n' +
  'else if((p===0&&g===2)||(p===1&&g===0)||(p===2&&g===1)){me++;out+="🎉 nyertél!"}\n' +
  'else{gp++;out+="🤖 a gép nyerte a kört"}\n' +
  'document.getElementById("s1").textContent=me;document.getElementById("s2").textContent=gp;\n' +
  'if(me>=5){out+="\\n🏆 MECCS KÉSZ: nyertél! Új meccs?";me=0;gp=0}\n' +
  'else if(gp>=5){out+="\\n🤖 A gép nyerte a meccset. Új meccs?";me=0;gp=0}\n' +
  's.textContent=out.replace("\\n"," ")}\n' +
  'function uj(){me=0;gp=0;document.getElementById("s1").textContent=0;document.getElementById("s2").textContent=0;document.getElementById("st").textContent="Új meccs — válassz!"}\n' +
  'uj();\n' +
  '<\/script>' + TAIL;

/* ————————————————— E10. HANOI TORNYAI ————————————————— */
const HANOI =
  HEAD + DARK +
  '.towers{display:flex;gap:14px}' +
  '.tower{width:120px;min-height:190px;background:#0f172a;border:2px solid #475569;border-radius:10px;display:flex;flex-direction:column-reverse;align-items:center;padding:8px 0;cursor:pointer}' +
  '.tower.sel{border-color:#f59e0b}' +
  '.disc{height:20px;border-radius:10px;margin-top:3px}' +
  '.base{width:110px;height:8px;background:#475569;border-radius:4px}' +
  '#st{font-size:15px;min-height:22px;text-align:center}' +
  '</style></head><body>\n<h1>🗼 Hanoi tornyai</h1>\n' +
  '<div id="hud">Lépések: <b id="mv">0</b> · Minimum: 31</div>\n' +
  "<div class='towers' id='tw'></div>\n" +
  '<div id="st">Kattints egy oszlopra — először a felvenni kívánt korong oszlopát, majd a cél oszlopot.</div>\n' +
  '<div><button onclick="reset()">↻ Új játék</button></div>\n' +
  '<script>\n' +
  "var COL=['#f87171','#fbbf24','#4ade80','#22d3ee','#a855f7'];\n" +
  'var tw,sel,steps;\n' +
  'function reset(){tw=[[],[],[]];for(var s=5;s>=1;s--)tw[0].push(s);sel=-1;steps=0;document.getElementById("mv").textContent=0;\n' +
  'document.getElementById("st").textContent="Kattints egy oszlopra — először a felvenni kívánt korong oszlopát, majd a cél oszlopot.";render()}\n' +
  'function render(){var el=document.getElementById("tw");el.innerHTML="";\n' +
  'tw.forEach(function(t,i){var d=document.createElement("div");d.className="tower"+(sel===i?" sel":"");\n' +
  'var base=document.createElement("div");base.className="base";d.appendChild(base);\n' +
  't.forEach(function(sz){var disc=document.createElement("div");disc.className="disc";disc.style.width=(20+sz*17)+"px";disc.style.background=COL[sz-1];d.appendChild(disc)});\n' +
  'd.onclick=function(){pick(i)};el.appendChild(d)})}\n' +
  'function pick(i){\n' +
  'var st=document.getElementById("st");\n' +
  'if(sel<0){if(!tw[i].length){st.textContent="Ez az oszlop üres.";return}sel=i;st.textContent="A korong felvételre kijelölve — kattints a cél oszlopra.";render();return}\n' +
  'if(sel===i){sel=-1;st.textContent="Kijelölés eldobva.";render();return}\n' +
  'var d=tw[sel][tw[sel].length-1];\n' +
  'if(tw[i].length&&tw[i][tw[i].length-1]<d){st.textContent="❌ Nagyobb korong nem mehet kisebbre!";sel=-1;render();return}\n' +
  'tw[i].push(tw[sel].pop());steps++;document.getElementById("mv").textContent=steps;sel=-1;render();\n' +
  'if(tw[2].length===5)st.textContent="🎉 Kész, "+steps+" lépésből! (minimum 31)";\n' +
  'else st.textContent="Áthelyezve. Következő lépés…"}\n' +
  'reset();\n' +
  '<\/script>' + TAIL;

/* ————————————————— E11. LÁMPA-KAPCSOLÓ ————————————————— */
const LAMPA =
  HEAD + DARK +
  '#g{display:grid;grid-template-columns:repeat(5,58px);gap:6px}' +
  '#g button{height:58px;font-size:24px;border-radius:9px}' +
  '#st{font-size:15px;min-height:22px;text-align:center}' +
  '</style></head><body>\n<h1>💡 Lámpa-kapcsoló (Lights out)</h1>\n' +
  '<div id="hud">Lépések: <b id="mv">0</b></div>\n' +
  '<div id="g"></div>\n' +
  '<div id="st">Kattints egy lámpára: ő és a 4 szomszédja állapotot vált. Cél: minden kikapcsolva!</div>\n' +
  '<div><button onclick="reset()">↻ Új játék</button></div>\n' +
  '<script>\n' +
  'var N=5,grid,moves;\n' +
  'function reset(){grid=[];for(var i=0;i<N*N;i++)grid.push(false);moves=0;document.getElementById("mv").textContent=0;\n' +
  // megoldható alaphelyzet: véletlen megnyomásokkal generálva
  'for(var k=0;k<10;k++)press((Math.random()*N*N)|0,true);moves=0;document.getElementById("mv").textContent=0;\n' +
  'document.getElementById("st").textContent="Cél: minden lámpa kikapcsolva!";render()}\n' +
  'function press(i,silent){\n' +
  'var a=(i/N)|0,b=i%N;\n' +
  'grid[i]=!grid[i];\n' +
  'if(a>0)grid[i-N]=!grid[i-N];\n' +
  'if(a<N-1)grid[i+N]=!grid[i+N];\n' +
  'if(b>0)grid[i-1]=!grid[i-1];\n' +
  'if(b<N-1)grid[i+1]=!grid[i+1];\n' +
  'if(!silent){moves++;document.getElementById("mv").textContent=moves;render();\n' +
  'if(grid.every(function(v){return !v}))document.getElementById("st").textContent="🎉 Minden lámpa kikapcsolva, "+moves+" lépésből!"}}\n' +
  'function render(){var el=document.getElementById("g");el.innerHTML="";\n' +
  'grid.forEach(function(on,i){var b=document.createElement("button");b.textContent=on?"💡":"⬛";b.style.background=on?"#4c1d95":"#1e293b";b.onclick=function(){press(i,false)};el.appendChild(b)})}\n' +
  'reset();\n' +
  '<\/script>' + TAIL;

/* ————————————————— E12. LUFIPUKKASZTÓ ————————————————— */
const LUFI =
  HEAD + DARK +
  '#c{background:#0c1a2e;border:2px solid #334155;border-radius:8px;max-width:96vw;height:auto;cursor:crosshair}' +
  '#st{font-size:15px;color:#f87171;min-height:22px}' +
  '</style></head><body>\n<h1>🎈 Lufipukkasztó</h1>\n' +
  '<div id="hud">Pont: <b id="sc">0</b> · Élet: <b id="lv">3</b></div>\n' +
  '<canvas id="c" width="360" height="480"></canvas>\n<div id="st"></div>\n' +
  '<div><button onclick="reset()">↻ Új játék</button> <small style="color:#64748b">kattints/koppints a lufikra, mielőtt kiszöknek!</small></div>\n' +
  '<script>\n' +
  "var C=document.getElementById('c'),x=C.getContext('2d'),bal,score,lives,frame,over,rate;\n" +
  "var COLS=['#f87171','#fbbf24','#4ade80','#22d3ee','#a855f7'];\n" +
  'function reset(){bal=[];score=0;lives=3;frame=0;over=false;rate=55;document.getElementById("st").textContent="";hud()}\n' +
  'function hud(){document.getElementById("sc").textContent=score;document.getElementById("lv").textContent=lives}\n' +
  'function loop(){\n' +
  'frame++;\n' +
  'if(!over){\n' +
  'if(frame%rate===0)bal.push({x:40+Math.random()*(C.width-80),y:C.height+20,r:18+Math.random()*10,c:COLS[(Math.random()*COLS.length)|0],vy:0.8+Math.random()*0.8+frame/2400,ph:Math.random()*7});\n' +
  'bal.forEach(function(b){b.y-=b.vy});\n' +
  'var esc=bal.filter(function(b){return b.y<-30});\n' +
  'if(esc.length&&!over){lives-=esc.length;hud();bal=bal.filter(function(b){return b.y>=-30});\n' +
  'if(lives<=0){lives=0;hud();over=true;document.getElementById("st").textContent="💥 Túl sok lufi szökött ki — vége! Pont: "+score}}\n' +
  '}\n' +
  "x.fillStyle='#0c1a2e';x.fillRect(0,0,C.width,C.height);\n" +
  'bal.forEach(function(b){var sw=Math.sin(frame/20+b.ph)*6;\n' +
  "x.strokeStyle='#94a3b8';x.beginPath();x.moveTo(b.x,b.y+b.r);x.quadraticCurveTo(b.x+sw,b.y+b.r+18,b.x+sw/2,b.y+b.r+34);x.stroke();\n" +
  'x.fillStyle=b.c;x.beginPath();x.ellipse(b.x,b.y,b.r*0.82,b.r,0,0,7);x.fill();\n' +
  "x.fillStyle='rgba(255,255,255,.5)';x.beginPath();x.ellipse(b.x-b.r*0.3,b.y-b.r*0.35,b.r*0.2,b.r*0.3,0,0,7);x.fill()});\n" +
  'requestAnimationFrame(loop)}\n' +
  'function pop(e){\n' +
  'if(over)return;\n' +
  'var r=C.getBoundingClientRect();\n' +
  'var cx=((e.touches?e.touches[0].clientX:e.clientX)-r.left)*(C.width/r.width);\n' +
  'var cy=((e.touches?e.touches[0].clientY:e.clientY)-r.top)*(C.height/r.height);\n' +
  'var hitI=-1;\n' +
  'bal.forEach(function(b,i){if(Math.hypot(cx-b.x,cy-b.y)<b.r+7)hitI=i});\n' +
  'if(hitI>=0){bal.splice(hitI,1);score++;hud()}}\n' +
  "C.addEventListener('mousedown',pop);C.addEventListener('touchstart',function(e){e.preventDefault();pop(e)},{passive:false});\n" +
  'reset();requestAnimationFrame(loop);\n' +
  '<\/script>' + TAIL;

/* ————————————————— E13. CSILLAGFOGÓ ————————————————— */
const CSILLAG =
  HEAD + DARK +
  '#c{background:#0b0f24;border:2px solid #334155;border-radius:8px;max-width:96vw;height:auto}' +
  '#st{font-size:15px;color:#f87171;min-height:22px}' +
  '</style></head><body>\n<h1>🌟 Csillagfogó</h1>\n' +
  '<div id="hud">Pont: <b id="sc">0</b> · Kihullott: <b id="ms">0</b>/3</div>\n' +
  '<canvas id="c" width="420" height="420"></canvas>\n<div id="st"></div>\n' +
  '<div><button onclick="reset()">↻ Új játék</button> <small style="color:#64748b">húzd a kosarat — az arany csillag 5 pontot ér</small></div>\n' +
  '<script>\n' +
  "var C=document.getElementById('c'),x=C.getContext('2d'),bx,stars,score,miss,frame,over;\n" +
  'function reset(){bx=C.width/2;stars=[];score=0;miss=0;frame=0;over=false;document.getElementById("st").textContent="";hud()}\n' +
  'function hud(){document.getElementById("sc").textContent=score;document.getElementById("ms").textContent=miss}\n' +
  'function loop(){\n' +
  'frame++;\n' +
  'if(!over){\n' +
  'if(frame%(Math.max(24,52-frame/60|0))===0)stars.push({x:20+Math.random()*(C.width-40),y:-12,r:8+Math.random()*4,gold:Math.random()<0.15,vy:1.6+Math.random()*1.4+frame/2400});\n' +
  'stars.forEach(function(s){s.y+=s.vy});\n' +
  'stars.forEach(function(s,i){if(s.y>350&&s.y<376&&Math.abs(s.x-bx)<34){stars.splice(i,1);score+=s.gold?5:1;hud()}});\n' +
  'stars=stars.filter(function(s){return s.y<C.height+16});\n' +
  'var lost=0;stars.forEach(function(s){if(s.y>=C.height+14&&s.y-s.vy<C.height+14)lost++});\n' +
  // a kihullottak számát az alját elérő csillagok adják
  'var below=stars.filter(function(s){return s.y>C.height-6}).length;\n' +
  'if(below>0){miss+=below;stars=stars.filter(function(s){return s.y<=C.height-6});hud();\n' +
  'if(miss>=3){miss=3;hud();over=true;document.getElementById("st").textContent="💥 3 csillag is kihullott — vége! Pont: "+score}}\n' +
  '}\n' +
  "x.fillStyle='#0b0f24';x.fillRect(0,0,C.width,C.height);\n" +
  "x.fillStyle='#e2e8f0';for(var i2=0;i2<18;i2++){x.fillRect((i2*173)%C.width,(i2*97)%C.height,2,2)}\n" +
  'stars.forEach(function(s){x.fillStyle=s.gold?"#fbbf24":"#e0e7ff";x.beginPath();x.arc(s.x,s.y,s.r,0,7);x.fill();\n' +
  'if(s.gold){x.strokeStyle="#f59e0b";x.lineWidth=2;x.beginPath();x.arc(s.x,s.y,s.r+3,0,7);x.stroke()}});\n' +
  // kosár: nyitva felfelé — elkapja, ami alá esik
  "x.fillStyle='#22c55e';x.beginPath();x.moveTo(bx-34,350);x.lineTo(bx+34,350);x.lineTo(bx+24,376);x.lineTo(bx-24,376);x.closePath();x.fill();\n" +
  "x.strokeStyle='#166534';x.lineWidth=3;x.beginPath();x.moveTo(bx-34,350);x.lineTo(bx+34,350);x.stroke();\n" +
  'requestAnimationFrame(loop)}\n' +
  'function mv(e){var r=C.getBoundingClientRect();var cx=((e.touches?e.touches[0].clientX:e.clientX)-r.left)*(C.width/r.width);bx=Math.max(36,Math.min(C.width-36,cx))}\n' +
  "addEventListener('keydown',function(e){if(e.key.indexOf('Arrow')===0)e.preventDefault();if(e.key==='ArrowLeft')bx=Math.max(36,bx-24);if(e.key==='ArrowRight')bx=Math.min(C.width-36,bx+24)});\n" +
  "C.addEventListener('mousemove',mv);C.addEventListener('touchmove',function(e){e.preventDefault();mv(e)},{passive:false});\n" +
  'reset();requestAnimationFrame(loop);\n' +
  '<\/script>' + TAIL;

/* ————————————————— E14. NÉGY-NÉGYED (Connect 4) ————————————————— */
const NEGYNE =
  HEAD + DARK +
  '#c{background:#0f172a;border:2px solid #334155;border-radius:8px;max-width:96vw;height:auto;cursor:pointer}' +
  '#st{font-size:15px;min-height:22px;text-align:center}' +
  '</style></head><body>\n<h1>🔴 Négy-négyed (Connect 4)</h1>\n' +
  '<div id="hud">Te vagy a 🔴 — az oszlopra kattintva esik a korong</div>\n' +
  '<canvas id="c" width="400" height="366"></canvas>\n<div id="st"></div>\n' +
  '<div><button onclick="reset()">↻ Új játék</button></div>\n' +
  '<script>\n' +
  "var C=document.getElementById('c'),x=C.getContext('2d'),g,turn,over,OW=7,OH=6,CS=54,OX=7,OY=26;\n" +
  'function reset(){g=[];for(var r=0;r<OH;r++)g.push([0,0,0,0,0,0,0]);turn=1;over=false;document.getElementById("st").textContent="Te jössz (piros).";draw()}\n' +
  'function drop(col,val){for(var r=OH-1;r>=0;r--){if(!g[r][col]){g[r][col]=val;return true}}return false}\n' +
  'function winCheck(v){\n' +
  'for(var r=0;r<OH;r++)for(var c2=0;c2<OW;c2++){\n' +
  'if(c2+3<OW&&g[r][c2]===v&&g[r][c2+1]===v&&g[r][c2+2]===v&&g[r][c2+3]===v)return true;\n' +
  'if(r+3<OH&&g[r][c2]===v&&g[r+1][c2]===v&&g[r+2][c2]===v&&g[r+3][c2]===v)return true;\n' +
  'if(r+3<OH&&c2+3<OW&&g[r][c2]===v&&g[r+1][c2+1]===v&&g[r+2][c2+2]===v&&g[r+3][c2+3]===v)return true;\n' +
  'if(r+3<OH&&c2-3>=0&&g[r][c2]===v&&g[r+1][c2-1]===v&&g[r+2][c2-2]===v&&g[r+3][c2-3]===v)return true}\n' +
  'return false}\n' +
  'function full(){return g[0].every(function(v){return v!==0})}\n' +
  'function aiMove(){\n' +
  // nyerni tud?
  'for(var c2=0;c2<OW;c2++){var t=JSON.parse(JSON.stringify(g));if(canDrop(t,c2)){simDrop(t,c2);if(simWin(t,2)){drop(c2,2);return}}}\n' +
  // blokkol, ha az ember egy lépésre van a győzelmetől
  'for(var c3=0;c3<OW;c3++){var t3=JSON.parse(JSON.stringify(g));if(canDrop(t3,c3)){simDrop(t3,c3);if(simWin(t3,1)){drop(c3,2);return}}}\n' +
  // egyéb: véletlen, nem teli oszlop
  'var free=[0,1,2,3,4,5,6].filter(function(c4){return !g[0][c4]});\n' +
  'if(free.length)drop(free[(Math.random()*free.length)|0],2)}\n' +
  'function canDrop(gr,col){return !gr[0][col]}\n' +
  'function simDrop(gr,col){for(var r=OH-1;r>=0;r--){if(!gr[r][col]){gr[r][col]=9;return}}}\n' +
  'function simWin(gr,v){\n' +
  'for(var r=0;r<OH;r++)for(var c2=0;c2<OW;c2++){\n' +
  'if(c2+3<OW&&gr[r][c2]===v&&gr[r][c2+1]===v&&gr[r][c2+2]===v&&gr[r][c2+3]===v)return true;\n' +
  'if(r+3<OH&&gr[r][c2]===v&&gr[r+1][c2]===v&&gr[r+2][c2]===v&&gr[r+3][c2]===v)return true;\n' +
  'if(r+3<OH&&c2+3<OW&&gr[r][c2]===v&&gr[r+1][c2+1]===v&&gr[r+2][c2+2]===v&&gr[r+3][c2+3]===v)return true;\n' +
  'if(r+3<OH&&c2-3>=0&&gr[r][c2]===v&&gr[r+1][c2-1]===v&&gr[r+2][c2-2]===v&&gr[r+3][c2-3]===v)return true}\n' +
  'return false}\n' +
  'function tap(e){\n' +
  'if(over)return;\n' +
  'var r=C.getBoundingClientRect();\n' +
  'var cx=((e.touches?e.touches[0].clientX:e.clientX)-r.left)*(C.width/r.width);\n' +
  'var col=Math.floor((cx-OX)/CS);\n' +
  'if(col<0||col>=OW)return;\n' +
  'if(!drop(col,1)){document.getElementById("st").textContent="Ez az oszlop már tele van!";return}\n' +
  'draw();\n' +
  'if(winCheck(1)){over=true;document.getElementById("st").textContent="🎉 Nyertél — négy piros egy sorban!";return}\n' +
  'if(full()){over=true;document.getElementById("st").textContent="🤝 Döntetlen — tele a tábla.";return}\n' +
  'document.getElementById("st").textContent="A gép gondolkodik…";\n' +
  'setTimeout(function(){aiMove();draw();\n' +
  'if(winCheck(2)){over=true;document.getElementById("st").textContent="🤖 A gép nyert — négy sárga egy sorban!";return}\n' +
  'if(full()){over=true;document.getElementById("st").textContent="🤝 Döntetlen — tele a tábla.";return}\n' +
  'document.getElementById("st").textContent="Te jössz (piros)."},400)}\n' +
  'function draw(){\n' +
  "x.fillStyle='#1d4ed8';x.fillRect(0,0,C.width,C.height);\n" +
  'for(var r=0;r<OH;r++)for(var c2=0;c2<OW;c2++){\n' +
  'var cx=OX+c2*CS+CS/2,cy=OY+r*CS+CS/2;\n' +
  "x.fillStyle='#0f172a';x.beginPath();x.arc(cx,cy,22,0,7);x.fill();\n" +
  'if(g[r][c2]===1){x.fillStyle="#ef4444";x.beginPath();x.arc(cx,cy,20,0,7);x.fill()}\n' +
  'if(g[r][c2]===2){x.fillStyle="#fbbf24";x.beginPath();x.arc(cx,cy,20,0,7);x.fill()}}}\n' +
  "C.addEventListener('mousedown',tap);C.addEventListener('touchstart',function(e){e.preventDefault();tap(e)},{passive:false});\n" +
  'reset();\n' +
  '<\/script>' + TAIL;

/* ————————————————— E15. JEGYZETFÜZET ————————————————— */
const JEGYZET =
  HEAD + DARK +
  '.box{width:100%;max-width:420px;display:flex;flex-direction:column;gap:8px}' +
  '.box input,.box textarea{background:#1e293b;border:1px solid #475569;border-radius:8px;color:#e2e8f0;padding:10px;font-family:inherit}' +
  '.box textarea{min-height:90px;resize:vertical}' +
  '.note{display:flex;gap:8px;align-items:center;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:8px 10px}' +
  '.note span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
  '</style></head><body>\n<h1>📓 Jegyzetfüzet</h1>\n' +
  '<div id="hud">Jegyzetek: <b id="cn">0</b></div>\n' +
  "<div class='box'><input id='cim' placeholder='Cím…'><textarea id='szoveg' placeholder='Jegyzet szövege…'></textarea>\n" +
  "<div style='display:flex;gap:8px'><button onclick='ment()'>💾 Mentés</button><button onclick='torolMindent()'>🗑 Minden törlése</button></div>\n" +
  '<div id="list"></div></div>\n' +
  '<script>\n' +
  "var LST='ks_jegyzetek',selId=null;\n" +
  'function load(){try{return JSON.parse(localStorage.getItem(LST)||"[]")}catch(e){return []}}\n' +
  'function save(a){try{localStorage.setItem(LST,JSON.stringify(a))}catch(e){}}\n' +
  'function ment(){var cim=document.getElementById("cim").value.trim();var sz=document.getElementById("szoveg").value.trim();\n' +
  'if(!cim&&!sz)return;\n' +
  'var a=load();\n' +
  'if(selId){a=save2(a);a=a.map(function(n){if(n.id===selId){n.cim=cim||n.cim;n.sz=sz||n.sz;n.ts=Date.now()}return n});selId=null}\n' +
  'else{a.push({id:Date.now()+""+((Math.random()*999)|0),cim:cim||"(cím nélkül)",sz:sz,ts:Date.now()})}\n' +
  'save(a);document.getElementById("cim").value="";document.getElementById("szoveg").value="";render();toast2("Mentve")}\n' +
  'function save2(a){return a}\n' +
  'function toast2(m){var s=document.getElementById("hud");var b=s.textContent;s.textContent=m;setTimeout(function(){s.textContent=b},900)}\n' +
  'function render(){var a=load();document.getElementById("cn").textContent=a.length;\n' +
  'var l=document.getElementById("list");l.innerHTML="";\n' +
  'a.forEach(function(n){var d=document.createElement("div");d.className="note";\n' +
  'var s=document.createElement("span");s.textContent=n.cim+" — "+(n.sz||"").slice(0,40);s.onclick=function(){selId=n.id;document.getElementById("cim").value=n.cim;document.getElementById("szoveg").value=n.sz||""};\n' +
  's.style.cursor="pointer";\n' +
  'var b=document.createElement("button");b.textContent="🗑";b.onclick=function(){save(load().filter(function(x){return x.id!==n.id}));render()};\n' +
  'd.appendChild(s);d.appendChild(b);l.appendChild(d)})}\n' +
  'function torolMindent(){if(confirm("Biztosan törlöd az ÖSSZES jegyzetet?")){save([]);render()}}\n' +
  'render();\n' +
  '<\/script>' + TAIL;

/* ————————————————— E16. STOPPER ÉS IDŐZÍTŐ ————————————————— */
const STOPPER =
  HEAD + DARK +
  '.two{display:flex;flex-direction:column;gap:14px;max-width:380px;width:100%}' +
  '.sect{background:#111a2e;border:1px solid #334155;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px;align-items:center}' +
  '.big{font-size:34px;font-family:monospace}' +
  '.row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}' +
  '.laps{font-size:12px;color:#94a3b8;max-height:80px;overflow-y:auto;width:100%}' +
  'input{width:70px;padding:8px;background:#1e293b;border:1px solid #475569;border-radius:8px;color:#e2e8f0;font-size:15px;text-align:center}' +
  '</style></head><body>\n<h1>⏱️ Stopper és időzítő</h1>\n' +
  "<div class='two'>\n" +
  "<div class='sect'><b>Stopper</b><div class='big' id='sw0'>00:00.0</div>\n" +
  "<div class='row'><button onclick='swStart()'>▶ Indítás</button><button onclick='swStop()'>■ Megállít</button><button onclick='swKor()'>🏁 Kör</button><button onclick='swReset()'>↻ Nullázás</button></div>\n" +
  "<div class='laps' id='laps'></div></div>\n" +
  "<div class='sect'><b>Időzítő</b><div class='big' id='cd0'>03:00</div>\n" +
  "<div class='row'><label>Perc: <input id='pm' type='number' min='0' max='99' value='3'></label><label>Mp: <input id='ps' type='number' min='0' max='59' value='0'></label></div>\n" +
  "<div class='row'><button onclick='cdStart()'>▶ Indítás</button><button onclick='cdReset()'>■ Megszakít</button></div></div>\n" +
  '</div>\n' +
  '<div id="st" style="min-height:20px;font-size:13px;color:#94a3b8"></div>\n' +
  '<script>\n' +
  "var swT=null,swAcc=0,swLast=0,laps=[],cdT=null,cdLeft=0;\n" +
  "function fmt(t){var m=(t/60000)|0,s=((t/1000)|0)%60,d=((t/100)|0)%10;return (m<10?\u00220\u0022:\u0022\u0022)+m+\u0022:\u0022+(s<10?\u00220\u0022:\u0022\u0022)+s+\u0022.\u0022+d}\n" +
  "function fmtS(t){var m=(t/60)|0,s=t%60;return (m<10?\u00220\u0022:\u0022\u0022)+m+\u0022:\u0022+(s<10?\u00220\u0022:\u0022\u0022)+s}\n" +
  'function swStart(){if(swT)return;swLast=Date.now();swT=setInterval(function(){var n=Date.now();swAcc+=n-swLast;swLast=n;document.getElementById("sw0").textContent=fmt(swAcc)},31)}\n' +
  'function swStop(){if(swT){clearInterval(swT);swT=null}}\n' +
  'function swKor(){if(!swAcc)return;laps.unshift(fmt(swAcc));document.getElementById("laps").innerHTML=laps.map(function(l2,i){return (laps.length-i)+". kör: "+l2}).join("<br>")}\n' +
  'function swReset(){swStop();swAcc=0;laps=[];document.getElementById("sw0").textContent=fmt(0);document.getElementById("laps").textContent=""}\n' +
  'function beep2(){try{var a=new (window.AudioContext||window.webkitAudioContext)();var o=a.createOscillator(),g=a.createGain();o.type="sine";o.frequency.value=880;g.gain.value=0.12;o.connect(g);g.connect(a.destination);o.start();setTimeout(function(){o.stop();a.close()},700)}catch(e){}}\n' +
  'function cdStart(){if(cdT)return;\n' +
  'var m=parseInt(document.getElementById("pm").value,10)||0,s=parseInt(document.getElementById("ps").value,10)||0;\n' +
  'cdLeft=m*60+s;if(cdLeft<=0){document.getElementById("st").textContent="Adj meg legalább 1 másodpercet!";return}\n' +
  'document.getElementById("st").textContent="Visszaszámlálás fut…";cdT=setInterval(function(){cdLeft--;document.getElementById("cd0").textContent=fmtS(cdLeft);\n' +
  'if(cdLeft<=0){clearInterval(cdT);cdT=null;document.getElementById("cd0").textContent="00:00";beep2();document.getElementById("st").textContent="🔔 LEJÁRT AZ IDŐ!"}},1000)}\n' +
  'function cdReset(){if(cdT){clearInterval(cdT);cdT=null}cdLeft=0;document.getElementById("cd0").textContent=fmtS((parseInt(document.getElementById("pm").value,10)||0)*60+(parseInt(document.getElementById("ps").value,10)||0));document.getElementById("st").textContent=""}\n' +
  "document.getElementById('pm').addEventListener('change',cdReset);document.getElementById('ps').addEventListener('change',cdReset);\n" +
  'cdReset();\n' +
  '<\/script>' + TAIL;

/* ————————————————— E17. RAJZTÁBLA ————————————————— */
const RAJZ =
  HEAD + DARK +
  '#c{background:#fff;border:2px solid #475569;border-radius:10px;max-width:96vw;cursor:crosshair;touch-action:none}' +
  '.cols{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}' +
  '.col{width:30px;height:30px;border-radius:50%;border:2px solid #64748b;cursor:pointer}' +
  '.col.sel{outline:3px solid #22d3ee}' +
  '</style></head><body>\n<h1>🎨 Rajztábla</h1>\n' +
  '<div id="hud">Vonalvastagság: <b id="wv">4</b> px</div>\n' +
  '<canvas id="c" width="480" height="320"></canvas>\n' +
  "<div class='cols' id='cols'></div>\n" +
  "<div class='row' style='display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center'><label>Szélesség: <input id='w' type='range' min='1' max='24' value='4' oninput='document.getElementById(\"wv\").textContent=this.value'></label><button onclick='mod(\"radir\")' id='br'>🧽 Radír</button><button onclick='mod(\"ecset\")' id='ec'>🖌 Ecset</button><button onclick='torol()'>🗑 Törlés</button><button onclick='ment()'>💾 PNG mentés</button></div>\n" +
  '<script>\n' +
  "var C=document.getElementById('c'),x=C.getContext('2d'),col='#0f172a',radir=false,drawing=false,lx,ly;\n" +
  "var COLS=['#0f172a','#ef4444','#f97316','#eab308','#22c55e','#22d3ee','#3b82f6','#a855f7'];\n" +
  'var colsEl=document.getElementById("cols");\n' +
  'COLS.forEach(function(c,i){var b=document.createElement("div");b.className="col"+(i===0?" sel":"");b.style.background=c;b.onclick=function(){col=c;radir=false;sel(c);friss()};colsEl.appendChild(b)});\n' +
  'function sel(c){colsEl.querySelectorAll(".col").forEach(function(el){el.classList.toggle("sel",el.style.background===c||rgbEq(el.style.background,c))})}\n' +
  'function rgbEq(a,b){return a.replace(/\\s/g,"")===b.replace(/\\s/g,"")}\n' +
  'function friss(){document.getElementById("br").style.borderColor=radir?"#f87171":"#475569"}\n' +
  'function mod(m){radir=m==="radir";friss()}\n' +
  'function torol(){x.fillStyle="#fff";x.fillRect(0,0,C.width,C.height)}\n' +
  'function ment(){var a=document.createElement("a");a.download="rajz.png";a.href=C.toDataURL("image/png");a.click()}\n' +
  'function pt(e){var r=C.getBoundingClientRect();return [((e.touches?e.touches[0].clientX:e.clientX)-r.left)*(C.width/r.width),((e.touches?e.touches[0].clientY:e.clientY)-r.top)*(C.height/r.height)]}\n' +
  'function down(e){drawing=true;var p=pt(e);lx=p[0];ly=p[1];draw(e)}\n' +
  'function draw(e){if(!drawing)return;var p=pt(e);\n' +
  "x.strokeStyle=radir?'#ffffff':col;x.lineWidth=radir?24:parseInt(document.getElementById('w').value,10);\n" +
  "x.lineCap='round';x.lineJoin='round';\n" +
  'x.beginPath();x.moveTo(lx,ly);x.lineTo(p[0],p[1]);x.stroke();lx=p[0];ly=p[1]}\n' +
  'function up(){drawing=false}\n' +
  "C.addEventListener('mousedown',down);C.addEventListener('mousemove',draw);addEventListener('mouseup',up);\n" +
  "C.addEventListener('touchstart',function(e){e.preventDefault();down(e)},{passive:false});\n" +
  "C.addEventListener('touchmove',function(e){e.preventDefault();draw(e)},{passive:false});\n" +
  "C.addEventListener('touchend',up);\n" +
  'torol();friss();\n' +
  '<\/script>' + TAIL;

/* ————————————————— E18. MÉRTÉKEGYSÉG-ÁTVÁLTÓ ————————————————— */
const ATVALTO =
  HEAD + DARK +
  '.box{display:flex;flex-direction:column;gap:10px;max-width:360px;width:100%}' +
  'select,input{padding:10px;font-size:15px;background:#1e293b;border:1px solid #475569;border-radius:8px;color:#e2e8f0}' +
  '#out{font-size:26px;font-family:monospace;text-align:center;background:#0f172a;border:1px solid #475569;border-radius:10px;padding:12px;min-height:50px}' +
  '.pair{display:flex;gap:8px}' +
  '</style></head><body>\n<h1>📏 Mértékegység-átváltó</h1>\n' +
  "<div class='box'><select id='kat' onchange='egys()'>\n" +
  "<option value='hossz'>Hosszúság</option><option value='tomeg'>Tömeg</option><option value='homer'>Hőmérséklet</option></select>\n" +
  "<input id='be' type='number' placeholder='Érték…' oninput='szamol()' onchange='szamol()'>\n" +
  "<div class='pair'><select id='u1' onchange='szamol()'></select><select id='u2' onchange='szamol()'></select></div>\n" +
  '<div id="out">—</div></div>\n' +
  '<script>\n' +
  "var U={hossz:{m:1,km:1000,cm:0.01,mm:0.001,mérfold:1609.344},tomeg:{kg:1,g:0.001,t:1000,font:0.453592},homer:{}};\n" +
  "var UName={hossz:{m:\u0022méter\u0022,km:\u0022kilométer\u0022,cm:\u0022centiméter\u0022,mm:\u0022milliméter\u0022,mérfold:\u0022mérföld\u0022},tomeg:{kg:\u0022kilogramm\u0022,g:\u0022gramm\u0022,t:\u0022tonna\u0022,font:\u0022font (lb)\u0022},homer:{C:\u0022°Celsius\u0022,F:\u0022°Fahrenheit\u0022,K:\u0022Kelvin\u0022}};\n" +
  'function egys(){var k=document.getElementById("kat").value;var u1=document.getElementById("u1"),u2=document.getElementById("u2");\n' +
  'var keys=k==="homer"?["C","F","K"]:Object.keys(U[k]);\n' +
  'u1.innerHTML="";u2.innerHTML="";\n' +
  'keys.forEach(function(kk){u1.appendChild(new Option(UName[k][kk]+" ("+kk+")",kk));u2.appendChild(new Option(UName[k][kk]+" ("+kk+")",kk))});\n' +
  'u2.selectedIndex=Math.min(1,keys.length-1);szamol()}\n' +
  'function toC(k,v){if(k==="C")return v;if(k==="F")return (v-32)*5/9;return v-273.15}\n' +
  'function fromC(k,c){if(k==="C")return c;if(k==="F")return c*9/5+32;return c+273.15}\n' +
  'function szamol(){var k=document.getElementById("kat").value;\n' +
  'var v=parseFloat(document.getElementById("be").value);var a=document.getElementById("u1").value,b=document.getElementById("u2").value;\n' +
  'if(isNaN(v)){document.getElementById("out").textContent="—";return}\n' +
  'var r;\n' +
  'if(k==="homer"){r=fromC(b,toC(a,v))}\n' +
  'else{r=v*U[k][a]/U[k][b]}\n' +
  'r=Math.round(r*1e6)/1e6;\n' +
  'document.getElementById("out").textContent=v+" "+a+" = "+r+" "+b}\n' +
  'egys();\n' +
  '<\/script>' + TAIL;

/* ————————————————— E19. POMODORO-ÓRA ————————————————— */
const POMODORO =
  HEAD + DARK +
  '.big{font-size:52px;font-family:monospace}' +
  '#faz{font-size:18px;font-weight:700}' +
  '#faz.munka{color:#f87171}#faz.szunet{color:#4ade80}' +
  '</style></head><body>\n<h1>🍅 Pomodoro-óra</h1>\n' +
  '<div id="faz" class="munka">Munka (25:00)</div>\n' +
  '<div class="big" id="dis">25:00</div>\n' +
  '<div id="hud">Befejezett munkaszakaszok: <b id="sc">0</b></div>\n' +
  "<div><button onclick='start2()' id='go'>▶ Indítás</button><button onclick='pause2()'>⏸ Szünet</button><button onclick='reset()'>↻ Visszaállítás</button></div>\n" +
  '<div id="st" style="font-size:12px;color:#64748b;min-height:18px"></div>\n' +
  '<script>\n' +
  "var WORK=25*60,BREAK=5*60,left=WORK,phase=\u0022munka\u0022,run=false,iv=null,doneN=0;\n" +
  'function fmtS(t){var m=(t/60)|0,s=t%60;return (m<10?"0":"")+m+":"+(s<10?"0":"")+s}\n' +
  'function dis(){document.getElementById("dis").textContent=fmtS(left);\n' +
  'var f=document.getElementById("faz");f.textContent=(phase==="munka"?"Munka":"Szünet")+" ("+fmtS(phase==="munka"?WORK:BREAK)+")";\n' +
  'f.className=phase;document.getElementById("sc").textContent=doneN}\n' +
  'function beep3(){try{var a=new (window.AudioContext||window.webkitAudioContext)();var o=a.createOscillator(),g=a.createGain();o.type="sine";o.frequency.value=660;g.gain.value=0.12;o.connect(g);g.connect(a.destination);o.start();setTimeout(function(){o.stop();a.close()},800)}catch(e){}}\n' +
  'function start2(){if(run)return;run=true;document.getElementById("st").textContent="Fut… (hagyja nyitva az oldalt)";\n' +
  'iv=setInterval(function(){left--;dis();if(left<=0){beep3();\n' +
  'if(phase==="munka"){doneN++;phase="szunet";left=BREAK;document.getElementById("st").textContent="🔔 Munkaszakasz kész — 5 perc szünet!"}\n' +
  'else{phase="munka";left=WORK;document.getElementById("st").textContent="🔔 A szünet vége — új munkaszakasz!"}\n' +
  'dis()}},1000)}\n' +
  'function pause2(){run=false;if(iv)clearInterval(iv);document.getElementById("st").textContent="Szüneteltetve."}\n' +
  'function reset(){pause2();phase="munka";left=WORK;doneN=0;dis();document.getElementById("st").textContent=""}\n' +
  'dis();\n' +
  '<\/script>' + TAIL;

/* ————————————————— E20. METRONÓM ————————————————— */
const METRONOM =
  HEAD + DARK +
  '.big{font-size:44px;font-family:monospace}' +
  '#dot{width:36px;height:36px;border-radius:50%;background:#1e293b;border:2px solid #475569;transition:background .08s}' +
  '#dot.on{background:#22d3ee}' +
  'input[type=range]{width:220px}' +
  '</style></head><body>\n<h1>🥁 Metronóm</h1>\n' +
  '<div id="hud">BPM: <b id="bv">120</b></div>\n' +
  '<div id="dot"></div>\n' +
  '<div class="big" id="beat">1</div>\n' +
  "<input type='range' min='40' max='240' value='120' id='bpm' oninput='bpmChg()'>\n" +
  "<div><button onclick='tapBpm()'>👋 Tap tempo</button><button onclick='start2()' id='go'>▶ Indítás</button><button onclick='stop2()'>■ Megállít</button></div>\n" +
  '<div id="st" style="font-size:12px;color:#64748b;min-height:18px">Minden 4. ütem kiemelve hangzik.</div>\n' +
  '<script>\n' +
  "var bpm=120,iv=null,cnt=0,taps=[];\n" +
  'function bpmChg(){bpm=parseInt(document.getElementById("bpm").value,10);document.getElementById("bv").textContent=bpm;if(iv){stop2();start2()}}\n' +
  'function beep3(f){try{var a=beep3._ctx||(beep3._ctx=new (window.AudioContext||window.webkitAudioContext)());if(a.state==="suspended")a.resume();\n' +
  'var o=a.createOscillator(),g=a.createGain();o.type="square";o.frequency.value=f;g.gain.value=0.1;o.connect(g);g.connect(a.destination);o.start();setTimeout(function(){o.stop()},120)}catch(e){}}\n' +
  'function start2(){if(iv)return;cnt=0;\n' +
  'iv=setInterval(function(){cnt++;document.getElementById("beat").textContent=cnt%4===0?4:(cnt%4);\n' +
  'var d=document.getElementById("dot");d.classList.add("on");setTimeout(function(){d.classList.remove("on")},90);\n' +
  'if(cnt%4===1)beep3(880);else beep3(440)},60000/bpm);\n' +
  'document.getElementById("st").textContent="Fut — "+bpm+" BPM"}\n' +
  'function stop2(){if(iv)clearInterval(iv);iv=null;document.getElementById("beat").textContent="1";document.getElementById("st").textContent="Megállítva."}\n' +
  'function tapBpm(){var n=Date.now();taps.push(n);if(taps.length>4)taps.shift();\n' +
  'if(taps.length>=2){var sum=0;for(var i=1;i<taps.length;i++)sum+=taps[i]-taps[i-1];\n' +
  'bpm=Math.round(60000/(sum/(taps.length-1)));bpm=Math.max(40,Math.min(240,bpm));\n' +
  'document.getElementById("bpm").value=bpm;bpmChg();document.getElementById("st").textContent="Tap tempo: "+bpm+" BPM"}}\n' +
  '<\/script>' + TAIL;

/* ————————————————— E21. NÉVJEGYZÉK ————————————————— */
const KONTAKT =
  HEAD + DARK +
  '.box{width:100%;max-width:420px;display:flex;flex-direction:column;gap:8px}' +
  '.box input{background:#1e293b;border:1px solid #475569;border-radius:8px;color:#e2e8f0;padding:10px;font-size:14px}' +
  '.k{display:flex;gap:8px;align-items:center;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:8px 10px}' +
  '.k .info{flex:1;min-width:0}.k .info b{display:block}.k .info span{font-size:12px;color:#94a3b8}' +
  '</style></head><body>\n<h1>📇 Névjegyzék</h1>\n' +
  '<div id="hud">Bejegyzések: <b id="cn">0</b></div>\n' +
  "<div class='box'><input id='nv' placeholder='Név…'><input id='te' placeholder='Telefonszám…'><input id='em' placeholder='E-mail…'>\n" +
  "<button onclick='hozza()'>+ Hozzáadás</button><input id='ke' placeholder='🔎 Keresés…' oninput='render()'><div id='list'></div></div>\n" +
  '<script>\n' +
  "var LST='ks_kontaktok';\n" +
  'function load(){try{return JSON.parse(localStorage.getItem(LST)||"[]")}catch(e){return []}}\n' +
  'function save(a){try{localStorage.setItem(LST,JSON.stringify(a))}catch(e){}}\n' +
  'function hozza(){var nv=document.getElementById("nv").value.trim(),te=document.getElementById("te").value.trim(),em=document.getElementById("em").value.trim();\n' +
  'if(!nv){return}\n' +
  'var a=load();a.push({id:Date.now()+""+((Math.random()*999)|0),n:nv,t:te,e:em});a.sort(function(x,y){return x.n.localeCompare(y.n,"hu")});save(a);\n' +
  'document.getElementById("nv").value="";document.getElementById("te").value="";document.getElementById("em").value="";render()}\n' +
  'function render(){var a=load();document.getElementById("cn").textContent=a.length;\n' +
  'var q=document.getElementById("ke").value.toLowerCase();\n' +
  'var l=document.getElementById("list");l.innerHTML="";\n' +
  'a.filter(function(k){return (k.n+" "+(k.t||"")+" "+(k.e||"")).toLowerCase().indexOf(q)>=0})\n' +
  '.forEach(function(k,i2){var d=document.createElement("div");d.className="k";\n' +
  'var inf=document.createElement("div");inf.className="info";\n' +
  'var b=document.createElement("b");b.textContent=k.n;\n' +
  'var s=document.createElement("span");s.textContent=[k.t,k.e].filter(Boolean).join(" · ")||"—";\n' +
  'inf.appendChild(b);inf.appendChild(s);\n' +
  'var bt=document.createElement("button");bt.textContent="🗑";bt.onclick=function(){save(load().filter(function(x){return x.id!==k.id}));render()};\n' +
  'd.appendChild(inf);d.appendChild(bt);l.appendChild(d)})}\n' +
  'render();\n' +
  '<\/script>' + TAIL;

/* ————————————————— E22. NAPTÁR ————————————————— */
const NAPTAR =
  HEAD + DARK +
  '.box{width:100%;max-width:400px}' +
  '.grid{display:grid;grid-template-columns:repeat(7,1fr);gap:3px}' +
  '.grid button{padding:0;height:44px;font-size:13px}' +
  '.grid .fej{background:transparent;border:0;color:#64748b;font-size:11px;height:auto;cursor:default}' +
  '.grid button.ma{outline:2px solid #22d3ee}.grid button.jegyz{background:#4c1d95}.grid button.kival{outline:2px solid #f59e0b}' +
  '#napinfo{font-size:13px;color:#94a3b8;min-height:18px}' +
  '#jegyz{width:100%;min-height:60px;background:#1e293b;border:1px solid #475569;border-radius:8px;color:#e2e8f0;padding:8px;font-family:inherit;display:none}' +
  '</style></head><body>\n<h1>📅 Naptár</h1>\n' +
  "<div class='box'><div style='display:flex;gap:8px;align-items:center'><button onclick='lept(-1)'>◀</button><b id='honap'></b><button onclick='lept(1)'>▶</button><div style='flex:1'></div><button onclick='maHo()'>Ma</button></div>\n" +
  "<div class='grid' id='g'></div>\n" +
  '<div id="napinfo"></div>\n' +
  "<textarea id='jegyz' placeholder='Jegyzet erre a napra… (Mentés gombbal rögzül)'></textarea>\n" +
  "<button onclick='jegyzMent()' id='jm' style='display:none'>💾 Napjegyzet mentése</button></div>\n" +
  '<script>\n' +
  "var LST=\u0022ks_naptar\u0022,ev=\u0022\u0022,selD=null;\n" +
  'function load(){try{return JSON.parse(localStorage.getItem(LST)||"{}")}catch(e){return {}}}\n' +
  'function save(o){try{localStorage.setItem(LST,JSON.stringify(o))}catch(e){}}\n' +
  'function key(y,m,d){return y+"-"+(m<10?"0":"")+m+"-"+(d<10?"0":"")+d}\n' +
  "var NAPFEJ=[\u0022H\u0022,\u0022K\u0022,\u0022Sz\u0022,\u0022Cs\u0022,\u0022P\u0022,\u0022Sz\u0022,\u0022V\u0022];\n" +
  "var HONAP=[\u0022január\u0022,\u0022február\u0022,\u0022március\u0022,\u0022április\u0022,\u0022május\u0022,\u0022június\u0022,\u0022július\u0022,\u0022augusztus\u0022,\u0022szeptember\u0022,\u0022október\u0022,\u0022november\u0022,\u0022december\u0022];\n" +
  'function maHo(){var n=new Date();ev=n.getFullYear()+"-"+n.getMonth();render()}\n' +
  'function lept(d){var p=ev.split("-");var y=parseInt(p[0],10),m=parseInt(p[1],10)+d;\n' +
  'if(m<0){m=11;y--}if(m>11){m=0;y++}ev=y+"-"+m;selD=null;render()}\n' +
  'function render(){var p=ev.split("-"),y=parseInt(p[0],10),m=parseInt(p[1],10);\n' +
  'document.getElementById("honap").textContent=y+" · "+HONAP[m];\n' +
  'var g=document.getElementById("g");g.innerHTML="";\n' +
  'NAPFEJ.forEach(function(nf){var d=document.createElement("button");d.className="fej";d.textContent=nf;d.disabled=true;g.appendChild(d)});\n' +
  'var first=(new Date(y,m,1).getDay()+6)%7,days=new Date(y,m+1,0).getDate();\n' +
  'for(var i=0;i<first;i++)g.appendChild(document.createElement("button"));\n' +
  'var n2=new Date(),tk=key(n2.getFullYear(),n2.getMonth(),n2.getDate());\n' +
  'var notes=load();\n' +
  'for(var dd=1;dd<=days;dd++){var b=document.createElement("button");b.textContent=dd;\n' +
  'var kk=key(y,m,dd);if(kk===tk)b.classList.add("ma");if(notes[kk])b.classList.add("jegyz");if(selD===kk)b.classList.add("kival");\n' +
  '(function(kk2,dd2){b.onclick=function(){selD=kk2;document.getElementById("napinfo").textContent="Kiválasztva: "+ev.split("-")[0]+"."+ev.split("-")[1]+"."+dd2+". — jegyzet írható alább";\n' +
  'var jg=document.getElementById("jegyz");jg.style.display="";document.getElementById("jm").style.display="";jg.value=load()[kk2]||"";render()}})(kk,dd);\n' +
  'g.appendChild(b)}}\n' +
  'function jegyzMent(){if(!selD)return;var o=load();var v=document.getElementById("jegyz").value.trim();\n' +
  'if(v)o[selD]=v;else delete o[selD];save(o);render()}\n' +
  'maHo();\n' +
  '<\/script>' + TAIL;

/* ————————————————— E23. SZÖVEGSTATISZTIKA ————————————————— */
const SZOSTAT =
  HEAD + DARK +
  '.box{width:100%;max-width:480px;display:flex;flex-direction:column;gap:10px}' +
  'textarea{min-height:150px;background:#1e293b;border:1px solid #475569;border-radius:8px;color:#e2e8f0;padding:10px;font-family:inherit;resize:vertical}' +
  '.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}' +
  '.stat{background:#111a2e;border:1px solid #334155;border-radius:8px;padding:8px;text-align:center}' +
  '.stat b{display:block;font-size:18px}.stat span{font-size:10.5px;color:#94a3b8}' +
  '</style></head><body>\n<h1>📊 Szövegstatisztika</h1>\n' +
  "<div class='box'><textarea id='t' placeholder='Illeszd be vagy írd ide a szöveget…' oninput='szamol()'></textarea>\n" +
  "<div class='stats'><div class='stat'><b id='k1'>0</b><span>karakter</span></div><div class='stat'><b id='k2'>0</b><span>szó</span></div><div class='stat'><b id='k3'>0</b><span>mondat</span></div>\n" +
  "<div class='stat'><b id='k4'>0</b><span>bekezdés</span></div><div class='stat'><b id='k5'>0</b><span>olv. idő (perc)</span></div><div class='stat'><b id='k6'>0</b><span>átl. szóhossz</span></div></div>\n" +
  '<div id="top" style="font-size:12px;color:#94a3b8;min-height:20px"></div></div>\n' +
  '<script>\n' +
  'function szamol(){var t=document.getElementById("t").value;\n' +
  'var kchar=t.length,nspace=t.replace(/\\s/g,"").length;\n' +
  'var words=t.trim()?t.trim().split(/\\s+/):[];\n' +
  'var mon=(t.match(/[^.!?]+[.!?]/g)||[]).length;\n' +
  'var bek=t.trim()?t.trim().split(/\\n{2,}|\\n/).filter(function(p){return p.trim()}).length:0;\n' +
  'var atlag=words.length?(words.join("").length/words.length):0;\n' +
  'document.getElementById("k1").textContent=kchar+" ("+nspace+")";\n' +
  'document.getElementById("k2").textContent=words.length;\n' +
  'document.getElementById("k3").textContent=mon;\n' +
  'document.getElementById("k4").textContent=bek;\n' +
  'document.getElementById("k5").textContent=(words.length/200).toFixed(1);\n' +
  'document.getElementById("k6").textContent=atlag.toFixed(1);\n' +
  // top 5 leggyakoribb szó (4+ betű)
  'var cnt={};words.map(function(w){return w.toLowerCase().replace(/[^a-záéíóöőúüű]/g,"")}).filter(function(w){return w.length>=4})\n' +
  '.forEach(function(w){cnt[w]=(cnt[w]||0)+1});\n' +
  'var top=Object.keys(cnt).sort(function(a,b){return cnt[b]-cnt[a]}).slice(0,5);\n' +
  'document.getElementById("top").textContent=top.length?"Leggyakoribb szavak: "+top.map(function(w){return w+" ("+cnt[w]+"×)"}).join(", "):""}\n' +
  'szamol();\n' +
  '<\/script>' + TAIL;

/* ————————————————— E24. KANBAN-MINI ————————————————— */
const KANBAN =
  HEAD + DARK +
  '.cols{display:flex;gap:8px;width:100%;max-width:560px}' +
  '.col{flex:1;background:#111a2e;border:1px solid #334155;border-radius:10px;padding:8px;display:flex;flex-direction:column;gap:6px;min-height:200px}' +
  '.col h3{margin:0;font-size:13px;color:#94a3b8;text-align:center}' +
  '.card{background:#1e293b;border:1px solid #475569;border-radius:8px;padding:6px 8px;font-size:12px;display:flex;gap:6px;align-items:center}' +
  '.card span{flex:1;word-break:break-word}' +
  '.card button{padding:2px 7px;font-size:12px}' +
  'input{background:#1e293b;border:1px solid #475569;border-radius:8px;color:#e2e8f0;padding:9px;font-size:13px;width:100%}' +
  '</style></head><body>\n<h1>🗂️ Kanban-mini</h1>\n' +
  '<div id="hud">Kártyák: <b id="cn">0</b></div>\n' +
  "<div style='width:100%;max-width:560px'><input id='inp' placeholder='Új kártya… (Enter)' onkeydown='if(event.key===\u0022Enter\u0022){event.preventDefault();hozza()}'><div style='height:8px'></div><button onclick='hozza()'>+ Hozzáadás a Teendő oszlopra</button></div>\n" +
  "<div class='cols' id='cols'></div>\n" +
  '<script>\n' +
  "var LST=\u0022ks_kanban\u0022,NEVEK=[\u0022Teendő\u0022,\u0022Folyamatban\u0022,\u0022Kész\u0022];\n" +
  'function load(){try{return JSON.parse(localStorage.getItem(LST)||"[]")}catch(e){return []}}\n' +
  'function save(a){try{localStorage.setItem(LST,JSON.stringify(a))}catch(e){}}\n' +
  'function hozza(){var v=document.getElementById("inp").value.trim();if(!v)return;\n' +
  'var a=load();a.push({t:v,c:0});save(a);document.getElementById("inp").value="";render()}\n' +
  'function mozgat(i,d){var a=load();var uj=a[i].c+d;if(uj<0||uj>2)return;a[i].c=uj;save(a);render()}\n' +
  'function torol(i){var a=load();a.splice(i,1);save(a);render()}\n' +
  'function render(){var a=load();document.getElementById("cn").textContent=a.length;\n' +
  'var el=document.getElementById("cols");el.innerHTML="";\n' +
  'for(var c=0;c<3;c++){var d=document.createElement("div");d.className="col";\n' +
  'var h=document.createElement("h3");h.textContent=NEVEK[c]+" ("+a.filter(function(k){return k.c===c}).length+")";d.appendChild(h);\n' +
  'a.forEach(function(k,i){if(k.c!==c)return;\n' +
  'var cd=document.createElement("div");cd.className="card";\n' +
  'var s=document.createElement("span");s.textContent=k.t;\n' +
  'var bl=document.createElement("button");bl.textContent="◀";bl.disabled=c===0;bl.title="Visszahelyezés";bl.onclick=function(){mozgat(i,-1)};\n' +
  'var br=document.createElement("button");br.textContent="▶";br.disabled=c===2;br.title="Tovább léptetés";br.onclick=function(){mozgat(i,1)};\n' +
  'var bx=document.createElement("button");bx.textContent="✕";bx.onclick=function(){torol(i)};\n' +
  'cd.appendChild(bl);cd.appendChild(s);cd.appendChild(br);cd.appendChild(bx);d.appendChild(cd)});\n' +
  'el.appendChild(d)}}\n' +
  'render();\n' +
  '<\/script>' + TAIL;

/* ————————————————— E25. VISSZASZÁMLÁLÓ ————————————————— */
const VISSZASZAM =
  HEAD + DARK +
  '.big{font-size:30px;font-family:monospace;line-height:1.6;text-align:center}' +
  '.big b{color:#22d3ee}' +
  'input{padding:10px;font-size:15px;background:#1e293b;border:1px solid #475569;border-radius:8px;color:#e2e8f0}' +
  '</style></head><body>\n<h1>⏳ Visszaszámláló</h1>\n' +
  "<input type='datetime-local' id='dt'>\n" +
  '<div class="big" id="dis">— nap — óra — perc — mp</div>\n' +
  "<div><button onclick='indit()'>▶ Indítás</button><button onclick='megall()'>■ Megállít</button></div>\n" +
  '<div id="st" style="font-size:13px;color:#94a3b8;min-height:20px"></div>\n' +
  '<script>\n' +
  "var iv=null;\n" +
  'function beep2(){try{var a=new (window.AudioContext||window.webkitAudioContext)();var o=a.createOscillator(),g=a.createGain();o.type="sine";o.frequency.value=880;g.gain.value=0.12;o.connect(g);g.connect(a.destination);o.start();setTimeout(function(){o.stop();a.close()},900)}catch(e){}}\n' +
  'function indit(){var v=document.getElementById("dt").value;\n' +
  'if(!v){document.getElementById("st").textContent="Előbb válassz dátumot és időpontot!";return}\n' +
  'var target=new Date(v).getTime();\n' +
  'if(isNaN(target)){document.getElementById("st").textContent="Érvénytelen dátum!";return}\n' +
  'if(iv)clearInterval(iv);\n' +
  'document.getElementById("st").textContent="Visszaszámlálás: "+v.replace("T"," ");\n' +
  'function tick(){var diff=target-Date.now();\n' +
  'if(diff<=0){clearInterval(iv);iv=null;document.getElementById("dis").innerHTML="🎉 ELÉRTED A CÉLDÁTUMOT!";beep2();document.getElementById("st").textContent="Kész!";return}\n' +
  'var d=(diff/86400000)|0,h=((diff/3600000)|0)%24,m=((diff/60000)|0)%60,s=((diff/1000)|0)%60;\n' +
  'document.getElementById("dis").innerHTML="<b>"+d+"</b> nap <b>"+h+"</b> óra <b>"+m+"</b> perc <b>"+s+"</b> mp"}\n' +
  'tick();iv=setInterval(tick,1000)}\n' +
  'function megall(){if(iv)clearInterval(iv);iv=null;document.getElementById("dis").textContent="— nap — óra — perc — mp";document.getElementById("st").textContent="Megállítva."}\n' +
  '<\/script>' + TAIL;

/* ————————————————— E26. SORSOLÓ GÉP ————————————————— */
const SORSOLO =
  HEAD + DARK +
  '#ered{font-size:30px;font-weight:800;min-height:44px;text-align:center;word-break:break-word}' +
  'textarea{width:100%;max-width:380px;min-height:110px;background:#1e293b;border:1px solid #475569;border-radius:8px;color:#e2e8f0;padding:10px;font-family:inherit;resize:vertical}' +
  '#hist{font-size:12px;color:#94a3b8;max-height:90px;overflow-y:auto;max-width:380px;width:100%}' +
  '</style></head><body>\n<h1>🎪 Sorsoló gép</h1>\n' +
  "<textarea id='nevek' placeholder='Soronként egy név…\nPéldaNév1\nPéldaNév2\nPéldaNév3'>Anna\nBéla\nCili\nDani\nElemér</textarea>\n" +
  '<div id="ered">?</div>\n' +
  "<div><button onclick='sorsol()' id='sbtn'>🎲 Sorsolás</button><button onclick='reset2()'>↻ Új kör</button></div>\n" +
  '<div id="hist"></div>\n' +
  '<script>\n' +
  "var bag=[],hist=[];\n" +
  'function nevek(){return document.getElementById("nevek").value.split("\\n").map(function(s){return s.trim()}).filter(Boolean).filter(function(v,i,a){return a.indexOf(v)===i})}\n' +
  'function reset2(){bag=nevek().slice();hist=[];document.getElementById("ered").textContent="?";document.getElementById("hist").textContent="Új kör: minden név visszaállt ("+bag.length+" fő).";document.getElementById("sbtn").disabled=false}\n' +
  'function sorsol(){\n' +
  'if(!bag.length)bag=nevek().slice();\n' +
  'var pool=nevek();if(pool.length<2){document.getElementById("ered").textContent="Írj legalább 2 nevet!";return}\n' +
  'if(!bag.length){document.getElementById("ered").textContent="Mindenki kijött — új kör indul!";bag=pool.slice()}\n' +
  'document.getElementById("sbtn").disabled=true;\n' +
  'var steps=0,el=document.getElementById("ered");\n' +
  'var iv=setInterval(function(){\n' +
  'steps++;el.textContent=pool[(Math.random()*pool.length)|0];\n' +
  'if(steps>=20){clearInterval(iv);\n' +
  'if(!bag.length)bag=pool.slice();\n' +
  'var nyert=bag.splice((Math.random()*bag.length)|0,1)[0];\n' +
  'el.textContent="🎉 "+nyert;\n' +
  'hist.unshift(nyert+" ("+new Date().toLocaleTimeString("hu-HU")+")");\n' +
  'document.getElementById("hist").innerHTML="Kihúzva még: "+bag.length+" · Előzmények:<br>"+hist.map(function(h){return "• "+h}).join("<br>");\n' +
  'document.getElementById("sbtn").disabled=false}},70)}\n' +
  'reset2();\n' +
  '<\/script>' + TAIL;

/* ————————————————— Sablon-gyűjtemény (2. csomag) ————————————————— */

import { GAME_TEMPLATES_5 } from './game-templates-extra4';
import { GAME_TEMPLATES_6 } from './game-templates-extra5';

export const EXTRA_TEMPLATES: GameTemplate[] = [
  { id: 'vakond', name: 'Üsd a vakondot', emoji: '🐹', desc: '30 másodperces reflexjáték: pukkanasd meg a felbukkanó vakondot, mielőtt elbújik.', kind: 'jatek', lang: 'html', code: VAKOND },
  { id: 'futo', name: 'Dinó-futó', emoji: '🦖', desc: 'Futós ugrálós játék: ugorj a kaktuszok fölött, gyorsulva — rajzolt futóval, rekordkövetéssel.', kind: 'jatek', lang: 'html', code: FUTO },
  { id: 'talalo', name: 'Szám-találó', emoji: '🎯', desc: 'Gondoltam egy számra 1 és 100 között: nagyobb/kisebb tippekkel, próbálkozás-számlálóval.', kind: 'jatek', lang: 'html', code: TALALO },
  { id: 'blackjack', name: 'Blackjack 21', emoji: '🂡', desc: 'Kártyajáték az osztó ellen: húzás/állás, ászkezelés, 17-ig húzó osztó, eredmény-számláló.', kind: 'jatek', lang: 'html', code: BLACKJACK },
  { id: 'nyero', name: 'Nyerőgép', emoji: '🎰', desc: 'Háromtárcsás nyerőgép egyenleggel, pörgő animációval és kifizetési szabályokkal.', kind: 'jatek', lang: 'html', code: NYERO },
  { id: 'szokirako', name: 'Szókirakó', emoji: '🔤', desc: 'Keverd vissza a kevert betűkből az ékezetes magyar szavakat — 10 szó, pontozással.', kind: 'jatek', lang: 'html', code: SZOKIRAKO },
  { id: 'irogep', name: 'Irogép', emoji: '⌨️', desc: 'Gépelőgyakorlat magyar mondatokkal: élő idő- és pontosságmérés, karakterenkénti színezés.', kind: 'jatek', lang: 'html', code: IROGEP },
  { id: 'reakcio', name: 'Reakcióteszt', emoji: '⚡', desc: 'Öt körös reakcióidő-mérés: zöld jelre kattints — átlag és legjobb eredmény kiértékeléssel.', kind: 'jatek', lang: 'html', code: REAKCIO },
  { id: 'knk', name: 'Kő-papír-olló', emoji: '✂️', desc: 'Klasszikus kő-papír-olló a gép ellen, 5 győzelemig tartó meccs-számlálóval.', kind: 'jatek', lang: 'html', code: KNK },
  { id: 'hanoi', name: 'Hanoi tornyai', emoji: '🗼', desc: 'Logikai fejtörő: költözteld az 5 korongot — érvénytelen lépés-védelem, lépésszámláló, minimum 31.', kind: 'jatek', lang: 'html', code: HANOI },
  { id: 'lampa', name: 'Lámpa-kapcsoló', emoji: '💡', desc: 'Lights out: minden kattintás a szomszédokat is váltja — oltsd ki az összes lámpát, mindig megoldhatóval.', kind: 'jatek', lang: 'html', code: LAMPA },
  { id: 'lufi', name: 'Lufipukkasztó', emoji: '🎈', desc: 'Pukkanasd a felfelé úszó lufikat, mielőtt kiszöknek — 3 életed van, egyre gyorsul.', kind: 'jatek', lang: 'html', code: LUFI },
  { id: 'csillag', name: 'Csillagfogó', emoji: '🌟', desc: 'Fogd fel a hulló csillagokat a kosárral — az arany csillag 5 pontot ér, 3 kihullás a vég.', kind: 'jatek', lang: 'html', code: CSILLAG },
  { id: 'negyne', name: 'Négy-négyed', emoji: '🔴', desc: 'Connect 4 a gép ellen: okos a gép (blokkol és nyerő lépést keres), vízszintes/függő/átlós győzelemmel.', kind: 'jatek', lang: 'html', code: NEGYNE },
  { id: 'jegyzet', name: 'Jegyzetfüzet', emoji: '📓', desc: 'App-sablon: cím + szöveg jegyzetek mentése, betöltése, törlése — localStorage tárolással.', kind: 'app', lang: 'html', code: JEGYZET },
  { id: 'stopper', name: 'Stopper és időzítő', emoji: '⏱️', desc: 'App-sablon: milliszekundumos stopper körökkel + visszaszámláló csengővel.', kind: 'app', lang: 'html', code: STOPPER },
  { id: 'rajz', name: 'Rajztábla', emoji: '🎨', desc: 'App-sablon: rajzolás egérrel és érintéssel, 8 szín, vastagság, radír, PNG-letöltés.', kind: 'app', lang: 'html', code: RAJZ },
  { id: 'atvalto', name: 'Mértékegység-átváltó', emoji: '📏', desc: 'App-sablon: hosszúság/tömeg/hőmérséklet átváltás élő számítással, kétirányúan.', kind: 'app', lang: 'html', code: ATVALTO },
  { id: 'pomodoro', name: 'Pomodoro-óra', emoji: '🍅', desc: 'App-sablon: 25/5 perces munka-szünet ciklusok csengővel és szakasz-számlálóval.', kind: 'app', lang: 'html', code: POMODORO },
  { id: 'metronom', name: 'Metronóm', emoji: '🥁', desc: 'App-sablon: 40–240 BPM kattogás WebAudióval, tap tempo és kiemelt ütemekkel.', kind: 'app', lang: 'html', code: METRONOM },
  { id: 'kontakt', name: 'Névjegyzék', emoji: '📇', desc: 'App-sablon: nevek/telefon/e-mail gyűjtése élő keresővel, név szerint rendezve, localStorage-ben.', kind: 'app', lang: 'html', code: KONTAKT },
  { id: 'naptar', name: 'Naptár', emoji: '📅', desc: 'App-sablon: havi naptár hónapváltással, naponkénti jegyzetekkel (localStorage).', kind: 'app', lang: 'html', code: NAPTAR },
  { id: 'szostat', name: 'Szövegstatisztika', emoji: '📊', desc: 'App-sablon: karakter-, szó-, mondat-, bekezdésszám, olvasási idő és leggyakoribb szavak élőben.', kind: 'app', lang: 'html', code: SZOSTAT },
  { id: 'kanban', name: 'Kanban-mini', emoji: '🗂️', desc: 'App-sablon: három oszlopos teendő-tábla kártya-mozgatással és localStorage-mentéssel.', kind: 'app', lang: 'html', code: KANBAN },
  { id: 'visszaszam', name: 'Visszaszámláló', emoji: '⏳', desc: 'App-sablon: dátum/időpontig számol nap-órán-perc-mp bontásban, lejáratkor csengővel.', kind: 'app', lang: 'html', code: VISSZASZAM },
  { id: 'sorsolo', name: 'Sorsoló gép', emoji: '🎪', desc: 'App-sablon: névsorból sorsol animációval, kihúzott nevekkel, körönkénti újrakeveréssel.', kind: 'app', lang: 'html', code: SORSOLO },
  // 3. csomag: fejlett játék-demók (3D FPS, verseny, 2 játékos, multiplayer, osztott képernyő)
  ...GAME_TEMPLATES_3,
  // 4. csomag: médiás és fájlkezelő appok (Android PWA, zeneszerkesztő, videó, kép, TC-klón)
  ...GAME_TEMPLATES_4,
  // 5. csomag: játék-környezet (főmenü beállításokkal, töltőképek csomagja)
  ...GAME_TEMPLATES_5,
  ...GAME_TEMPLATES_6,
];



